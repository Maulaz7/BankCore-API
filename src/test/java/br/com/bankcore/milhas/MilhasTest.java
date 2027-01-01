package br.com.bankcore.milhas;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.bankcore.cartao.CartaoService;
import br.com.bankcore.conta.ContaService;
import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MilhasTest {

    private static final Duration MES = Duration.ofDays(30);

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ContaService contas;

    @Autowired
    private CartaoService cartoes;

    @Autowired
    private MilhasService milhas;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private Flyway flyway;

    private int ana;
    private String url;
    private MockHttpSession sessao;

    @BeforeEach
    void entrarComoAna() throws Exception {
        ana = contas.abrir("Ana", "senha-de-teste").getNumero();
        url = "/api/contas/" + ana + "/milhas";
        sessao = (MockHttpSession) mvc.perform(post("/api/sessao").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"numero\":" + ana + ",\"senha\":\"senha-de-teste\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    @Test
    void contaNovaGanhaOBonus() throws Exception {
        mvc.perform(get(url).session(sessao)).andExpect(status().isOk())
                .andExpect(jsonPath("$.saldo").value(75000))
                .andExpect(jsonPath("$.acumuladas").value(75000))
                .andExpect(jsonPath("$.utilizadas").value(0));
        mvc.perform(get(url + "/movimentacoes").session(sessao))
                .andExpect(jsonPath("$.itens", hasSize(1)))
                .andExpect(jsonPath("$.itens[0].tipo").value("BONUS"))
                .andExpect(jsonPath("$.itens[0].descricao").value("Bônus de boas-vindas"))
                .andExpect(jsonPath("$.itens[0].pacote").value(nullValue()));
    }

    @Test
    void listaOsPrecosDosPacotes() throws Exception {
        mvc.perform(get("/api/viagens")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/viagens").session(sessao)).andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(8)))
                .andExpect(jsonPath("$[2].codigo").value("nova-york"))
                .andExpect(jsonPath("$[2].milhas").value(64000));
    }

    @Test
    void compraNoCartaoAcumulaUmaVez() throws Exception {
        cartoes.pedir(ana);
        for (int i = 0; i < 2; i++) {
            mvc.perform(post("/api/contas/" + ana + "/cartao/compras").session(sessao).with(csrf())
                            .header("Idempotency-Key", "c1").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"estabelecimento\":\"Padaria\",\"valor\":\"27.95\"}"))
                    .andExpect(status().isCreated()).andExpect(jsonPath("$.milhas").value(279));
        }
        assertThat(saldo()).isEqualTo(75_279);
        assertThat(milhas.listar(ana, null, 0, 1).getContent()).singleElement()
                .satisfies(m -> assertThat(m.getDescricao()).isEqualTo("Compra: Padaria"));

        // Recusada, não rende; pagar a fatura também não
        assertThatThrownBy(() -> cartoes.comprar(ana, "Loja", new BigDecimal("3000.00"), "c2"))
                .isInstanceOf(ErroDeNegocio.class);
        contas.depositar(ana, new BigDecimal("100.00"), "d1");
        cartoes.pagarFatura(ana, new BigDecimal("27.95"), "p1");
        // Menos de uma milha
        cartoes.comprar(ana, "Loja", new BigDecimal("0.09"), "c3");
        assertThat(saldo()).isEqualTo(75_279);
    }

    @ParameterizedTest
    @CsvSource({"0.01, 0", "0.10, 1", "27.95, 279", "3000.00, 30000"})
    void rendeDezMilhasPorReal(BigDecimal valor, int esperado) {
        assertThat(MilhasService.rendimento(valor)).isEqualTo(esperado);
    }

    @Test
    void resgataSemMexerNoSaldoEmReais() throws Exception {
        contas.depositar(ana, new BigDecimal("100.00"), "d1");
        String resgate = resgatar("roma", "r1").andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("RESGATE"))
                .andExpect(jsonPath("$.descricao").value("Resgate: Roma, Itália"))
                .andExpect(jsonPath("$.milhas").value(70000))
                .andExpect(jsonPath("$.pacote").value("roma"))
                .andExpect(jsonPath("$.codigo").value(matchesPattern("DEMO-[0-9A-F]{6}")))
                .andReturn().getResponse().getContentAsString();
        assertThat(saldo()).isEqualTo(5_000);
        assertThat(contas.buscar(ana).getSaldo()).isEqualByComparingTo("100");
        assertThat(milhas.resumir(ana, MES).utilizadas()).isEqualTo(70_000);

        // Repetir confirma o resultado, mesmo sem milhas para outro
        assertThat(resgatar("roma", "r1").andReturn().getResponse().getContentAsString()).isEqualTo(resgate);
        resgatar("paris", "r1").andExpect(jsonPath("$.codigo").value("CHAVE_REUTILIZADA"));
        mvc.perform(get(url + "/resgates").session(sessao))
                .andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.itens[0].pacote").value("roma"));
        mvc.perform(get(url + "/movimentacoes?tamanho=1").session(sessao))
                .andExpect(jsonPath("$.total").value(2)).andExpect(jsonPath("$.itens", hasSize(1)));
    }

    @Test
    void recusaSemMilhasOuPedidoInvalido() throws Exception {
        resgatar("paris", "r1").andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.codigo").value("MILHAS_INSUFICIENTES"));
        resgatar("marte", "r2").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("PACOTE_NAO_ENCONTRADO"));
        resgatar("roma", "chave inválida").andExpect(status().isBadRequest());
        for (String dias : List.of("0", "366", "x")) {
            mvc.perform(get(url + "?dias=" + dias).session(sessao)).andExpect(status().isBadRequest());
        }
        mvc.perform(get(url + "/movimentacoes?tamanho=101").session(sessao)).andExpect(status().isBadRequest());
        assertThat(saldo()).isEqualTo(75_000);
    }

    @Test
    void oPeriodoNaoMudaOSaldo() {
        jdbc.update("update movimentacao_milhas set data = data - interval '40' day where conta_numero = ?", ana);
        assertThat(milhas.resumir(ana, MES)).isEqualTo(new MilhasService.Resumo(75_000, 0, 0));
        assertThat(milhas.resumir(ana, Duration.ofDays(90)).acumuladas()).isEqualTo(75_000);
    }

    @Test
    void naoDaAcessoAsMilhasDeOutroCliente() throws Exception {
        int bia = contas.abrir("Bia", "senha-de-teste").getNumero();
        String alheio = "/api/contas/" + bia + "/milhas";
        for (String rota : List.of("", "/movimentacoes", "/resgates")) {
            mvc.perform(get(alheio + rota).session(sessao)).andExpect(status().isForbidden());
        }
        enviar(alheio, "roma", "r1").andExpect(status().isForbidden());
        assertThat(milhas.resumir(bia, MES).saldo()).isEqualTo(75_000);
    }

    @Test
    void resgatesSimultaneosNaoPassamDoSaldo() throws Exception {
        List<Object> diferentes = aoMesmoTempo(i -> milhas.resgatar(ana, Pacote.NOVA_YORK, "r" + i));
        assertThat(diferentes).filteredOn(MovimentacaoDeMilhas.class::isInstance).hasSize(1);
        assertThat(diferentes).filteredOn(ErroDeNegocio.class::isInstance).hasSize(19)
                .allSatisfy(erro -> assertThat(((ErroDeNegocio) erro).getCodigo())
                        .isEqualTo(CodigoErro.MILHAS_INSUFICIENTES));
        assertThat(saldo()).isEqualTo(11_000);
    }

    @Test
    void aMesmaChaveAoMesmoTempoResgataUmaVez() throws Exception {
        List<Object> iguais = aoMesmoTempo(i -> milhas.resgatar(ana, Pacote.NOVA_YORK, "r").getId());
        assertThat(iguais).hasSize(20).allSatisfy(id -> assertThat(id).isEqualTo(iguais.getFirst()));
        assertThat(saldo()).isEqualTo(11_000);
    }

    /** As contas anteriores ao programa ganham o bônus pela própria migração. */
    @Test
    void aMigracaoPremiaAsContasExistentes() {
        String esquema = "antes_das_milhas";
        var configuracao = Flyway.configure().configuration(flyway.getConfiguration())
                .schemas(esquema).defaultSchema(esquema).createSchemas(true);
        configuracao.target("4").load().migrate();
        jdbc.update("insert into " + esquema + ".conta (numero, titular, saldo, senha_hash) values (7, 'Ana', 0, 'x')");
        configuracao.target("latest").load().migrate();

        assertThat(jdbc.queryForObject("select sum(milhas) from " + esquema + ".movimentacao_milhas"
                + " where conta_numero = 7 and tipo = 'BONUS'", Integer.class))
                .isEqualTo(MilhasService.BONUS_DE_BOAS_VINDAS);
    }

    private interface Tarefa {
        Object executar(int i);
    }

    /** Vinte de uma vez. Cada resultado é o retorno ou a exceção. */
    private static List<Object> aoMesmoTempo(Tarefa tarefa) throws Exception {
        try (ExecutorService executor = Executors.newFixedThreadPool(20)) {
            List<Callable<Object>> acoes = IntStream.range(0, 20).<Callable<Object>>mapToObj(i -> () -> {
                try {
                    return tarefa.executar(i);
                } catch (RuntimeException erro) {
                    return erro;
                }
            }).toList();
            return executor.invokeAll(acoes).stream().map(Future::resultNow).toList();
        }
    }

    private long saldo() {
        return milhas.resumir(ana, MES).saldo();
    }

    private ResultActions resgatar(String pacote, String chave) throws Exception {
        return enviar(url, pacote, chave);
    }

    private ResultActions enviar(String base, String pacote, String chave) throws Exception {
        return mvc.perform(post(base + "/resgates").session(sessao).with(csrf()).header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON).content("{\"pacote\":\"" + pacote + "\"}"));
    }
}
