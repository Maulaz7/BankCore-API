package br.com.bankcore.cartao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.bankcore.conta.ContaBancaria;
import br.com.bankcore.conta.ContaRepository;
import br.com.bankcore.conta.ContaService;
import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CartaoTest {

    private static int proximaConta = 8001;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ContaRepository contas;

    @Autowired
    private ContaService service;

    @Autowired
    private CartaoService cartoes;

    @Autowired
    private PasswordEncoder senhas;

    private int ana;
    private String url;
    private MockHttpSession sessao;

    @BeforeEach
    void entrarComoAna() throws Exception {
        ana = proximaConta++;
        url = "/api/contas/" + ana + "/cartao";
        contas.save(new ContaBancaria("Ana", ana, senhas.encode("senha-de-teste")));
        service.depositar(ana, new BigDecimal("1000.00"), "inicial");
        sessao = (MockHttpSession) mvc.perform(post("/api/sessao").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"numero\":" + ana + ",\"senha\":\"senha-de-teste\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    @Test
    void pedeUmUnicoCartaoESoMostraONumeroInteiroSobPedido() throws Exception {
        mvc.perform(get(url).session(sessao)).andExpect(status().isNoContent());
        mvc.perform(get(url + "/numero").session(sessao)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("CARTAO_NAO_ENCONTRADO"));

        pedir().andExpect(status().isCreated())
                .andExpect(jsonPath("$.numero").doesNotExist())
                .andExpect(jsonPath("$.ultimosDigitos").value(matchesPattern("[0-9]{4}")))
                .andExpect(jsonPath("$.validade").value(matchesPattern("[0-9]{2}/[0-9]{2}")))
                .andExpect(jsonPath("$.limite").value("3000.00"))
                .andExpect(jsonPath("$.fatura").value("0.00"))
                .andExpect(jsonPath("$.disponivel").value("3000.00"))
                .andExpect(jsonPath("$.bloqueado").value(false));

        String numero = cartoes.exigir(ana).getNumero();
        pedir().andExpect(status().isCreated());
        mvc.perform(get(url + "/numero").session(sessao))
                .andExpect(jsonPath("$.numero").value(numero))
                .andExpect(jsonPath("$.numero").value(matchesPattern("9000[0-9]{12}")));
    }

    @Test
    void compraEPagaAFaturaComOSaldo() throws Exception {
        pedir();
        comprar("  Padaria   São João ", "80.50", "c1").andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("COMPRA"))
                .andExpect(jsonPath("$.descricao").value("Padaria São João"))
                .andExpect(jsonPath("$.valor").value("80.50"));
        assertThat(saldo()).isEqualByComparingTo("1000");

        pagar("30.50", "p1").andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("PAGAMENTO_FATURA"));
        assertThat(saldo()).isEqualByComparingTo("969.50");
        mvc.perform(get(url).session(sessao))
                .andExpect(jsonPath("$.fatura").value("50.00"))
                .andExpect(jsonPath("$.disponivel").value("2950.00"));
        mvc.perform(get(url + "/lancamentos?tamanho=1").session(sessao))
                .andExpect(jsonPath("$.itens", hasSize(1)))
                .andExpect(jsonPath("$.itens[0].tipo").value("PAGAMENTO"))
                .andExpect(jsonPath("$.total").value(2));
    }

    @Test
    void operacaoRecusadaNaoMudaNada() throws Exception {
        comprar("Loja", "1.00", "k0").andExpect(jsonPath("$.codigo").value("CARTAO_NAO_ENCONTRADO"));
        pagar("1.00", "k0").andExpect(jsonPath("$.codigo").value("CARTAO_NAO_ENCONTRADO"));
        pedir();
        comprar("Loja", "3000.01", "k1").andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.codigo").value("LIMITE_INSUFICIENTE"));
        comprar("Loja", "1500.00", "k2").andExpect(status().isCreated());
        pagar("1500.01", "k3").andExpect(jsonPath("$.codigo").value("PAGAMENTO_ACIMA_DA_FATURA"));
        // Cabe na fatura, mas não no saldo
        pagar("1000.01", "k4").andExpect(jsonPath("$.codigo").value("SALDO_INSUFICIENTE"));

        assertThat(cartoes.exigir(ana).getFatura()).isEqualByComparingTo("1500");
        assertThat(saldo()).isEqualByComparingTo("1000");
        assertThat(cartoes.listarLancamentos(ana, 0, 10).getTotalElements()).isEqualTo(1);
    }

    @Test
    void bloqueadoRecusaComprasMasAceitaPagamento() throws Exception {
        pedir();
        comprar("Loja", "10.00", "c1").andExpect(status().isCreated());
        bloquear("true").andExpect(jsonPath("$.bloqueado").value(true));
        comprar("Loja", "10.00", "c2").andExpect(jsonPath("$.codigo").value("CARTAO_BLOQUEADO"));
        // Repetir uma compra já feita ainda confirma o resultado
        comprar("Loja", "10.00", "c1").andExpect(status().isCreated());
        pagar("10.00", "p1").andExpect(status().isCreated());

        bloquear("false").andExpect(jsonPath("$.bloqueado").value(false));
        comprar("Loja", "10.00", "c2").andExpect(status().isCreated());
        bloquear("null").andExpect(status().isBadRequest());
    }

    @Test
    void repetirAChaveNaoRepeteAOperacao() throws Exception {
        pedir();
        String compra = comprar("Loja", "10.00", "k").andReturn().getResponse().getContentAsString();
        assertThat(comprar("Loja", "10.00", "k").andReturn().getResponse().getContentAsString()).isEqualTo(compra);
        comprar("Outra", "10.00", "k").andExpect(jsonPath("$.codigo").value("CHAVE_REUTILIZADA"));
        pagar("5.00", "k").andExpect(jsonPath("$.codigo").value("CHAVE_REUTILIZADA"));

        String pagamento = pagar("10.00", "p").andReturn().getResponse().getContentAsString();
        assertThat(pagar("10.00", "p").andReturn().getResponse().getContentAsString()).isEqualTo(pagamento);
        comprar("Loja", "10.00", "p").andExpect(jsonPath("$.codigo").value("CHAVE_REUTILIZADA"));
        assertThat(cartoes.exigir(ana).getFatura()).isEqualByComparingTo("0");
        assertThat(saldo()).isEqualByComparingTo("990");
    }

    @Test
    void operacoesSimultaneasRespeitamLimiteEFatura() throws Exception {
        List<Object> pedidos = aoMesmoTempo(i -> cartoes.pedir(ana));
        assertThat(pedidos).allSatisfy(r -> assertThat(r).isInstanceOf(Cartao.class));

        List<Object> compras = aoMesmoTempo(
                i -> cartoes.comprar(ana, "Loja", new BigDecimal("300.00"), "c" + i));
        assertThat(compras).filteredOn(Lancamento.class::isInstance).hasSize(10);
        assertThat(cartoes.exigir(ana).getDisponivel()).isEqualByComparingTo("0");

        // O saldo de 1000 paga só dez
        aoMesmoTempo(i -> cartoes.pagarFatura(ana, new BigDecimal("100.00"), "p" + i));
        assertThat(saldo()).isEqualByComparingTo("0");
        assertThat(cartoes.exigir(ana).getFatura()).isEqualByComparingTo("2000");
    }

    @Test
    void naoDaAcessoAoCartaoDeOutroCliente() throws Exception {
        String alheio = "/api/contas/1/cartao";
        for (String rota : new String[] {"", "/numero", "/lancamentos"}) {
            mvc.perform(get(alheio + rota).session(sessao)).andExpect(status().isForbidden());
        }
        mvc.perform(post(alheio).session(sessao).with(csrf())).andExpect(status().isForbidden());
        for (String rota : new String[] {"/compras", "/pagamentos"}) {
            enviar(alheio + rota, "{\"estabelecimento\":\"Loja\",\"valor\":\"1.00\"}", "k")
                    .andExpect(status().isForbidden());
        }
        mvc.perform(put(alheio + "/bloqueio").session(sessao).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"bloqueado\":true}"))
                .andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "A", "\\u202eLoja", "<b>Loja</b>",
        "uma loja com um nome que passa muito do limite de sessenta letras"})
    void recusaEstabelecimentoInvalido(String nome) throws Exception {
        pedir();
        comprar(nome, "1.00", "k").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("ESTABELECIMENTO_INVALIDO"));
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

    private BigDecimal saldo() {
        return service.buscar(ana).getSaldo();
    }

    private ResultActions pedir() throws Exception {
        return mvc.perform(post(url).session(sessao).with(csrf()));
    }

    private ResultActions bloquear(String valor) throws Exception {
        return mvc.perform(put(url + "/bloqueio").session(sessao).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"bloqueado\":" + valor + "}"));
    }

    private ResultActions comprar(String loja, String valor, String chave) throws Exception {
        return enviar(url + "/compras",
                "{\"estabelecimento\":\"" + loja + "\",\"valor\":\"" + valor + "\"}", chave);
    }

    private ResultActions pagar(String valor, String chave) throws Exception {
        return enviar(url + "/pagamentos", "{\"valor\":\"" + valor + "\"}", chave);
    }

    private ResultActions enviar(String rota, String corpo, String chave) throws Exception {
        return mvc.perform(post(rota).session(sessao).with(csrf()).header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON).content(corpo));
    }
}
