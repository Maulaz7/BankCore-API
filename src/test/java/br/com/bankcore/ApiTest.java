package br.com.bankcore;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.bankcore.conta.ContaBancaria;
import br.com.bankcore.conta.ContaRepository;
import br.com.bankcore.conta.ContaService;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.ZoneId;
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

/** Verifica o contrato usado pelo frontend, da sessão ao banco de dados. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiTest {

    private static final String SENHA = "senha-de-teste";
    private static int proximaConta = 1001;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ContaRepository contas;

    @Autowired
    private ContaService service;

    @Autowired
    private PasswordEncoder senhas;

    private int ana;
    private int bia;
    private MockHttpSession sessao;

    @BeforeEach
    void entrarComoAna() throws Exception {
        ana = proximaConta++;
        bia = proximaConta++;
        contas.save(new ContaBancaria("Ana", ana, senhas.encode(SENHA)));
        contas.save(new ContaBancaria("Bia", bia, senhas.encode(SENHA)));
        service.depositar(ana, new BigDecimal("1500.00"), "inicial");
        sessao = (MockHttpSession) entrar(ana, SENHA).andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    @Test
    void exigeSessao() throws Exception {
        mvc.perform(get("/api/sessao"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("SESSAO_EXPIRADA"));
        mvc.perform(get("/api/contas/" + ana)).andExpect(status().isUnauthorized());
    }

    @Test
    void informaQuemEstaConectadoEEncerraASessao() throws Exception {
        mvc.perform(get("/api/sessao").session(sessao))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"numero\":" + ana + ",\"titular\":\"Ana\"}"));

        mvc.perform(delete("/api/sessao").session(sessao).with(csrf())).andExpect(status().isNoContent());
        assertThat(sessao.isInvalid()).isTrue();
    }

    @Test
    void trocaOIdentificadorDaSessaoNoLogin() throws Exception {
        MockHttpSession anterior = new MockHttpSession();
        String idAnterior = anterior.getId();
        mvc.perform(post("/api/sessao").session(anterior).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(login(ana, SENHA))).andExpect(status().isOk());
        assertThat(anterior.getId()).isNotEqualTo(idAnterior);
    }

    @Test
    void naoDistingueSenhaErradaDeContaInexistente() throws Exception {
        String senhaErrada = entrar(bia, "errada").andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();
        String contaInexistente = entrar(999_999, "errada").andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();
        assertThat(senhaErrada).isEqualTo(contaInexistente).contains("CREDENCIAIS_INVALIDAS");
    }

    @Test
    void bloqueiaDepoisDeCincoSenhasErradas() throws Exception {
        for (int i = 0; i < 5; i++) {
            entrar(bia, "errada").andExpect(status().isUnauthorized());
        }
        entrar(bia, SENHA).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.codigo").value("MUITAS_TENTATIVAS"));
    }

    @Test
    void bloqueiaOEnderecoQueErraEmMuitasContas() throws Exception {
        String atacante = "203.0.113.7";
        for (int i = 0; i < 29; i++) {
            entrarDe(atacante, 500_000 + i, "errada").andExpect(status().isUnauthorized());
        }
        // Acertar não gasta nem renova o limite
        entrarDe(atacante, ana, SENHA).andExpect(status().isOk());
        entrarDe(atacante, 600_000, "errada").andExpect(status().isUnauthorized());

        entrarDe(atacante, bia, SENHA).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.codigo").value("MUITAS_TENTATIVAS"));
        entrarDe("203.0.113.8", bia, SENHA).andExpect(status().isOk());
    }

    /** O BCrypt lê no máximo 72 bytes, e "é" ocupa dois. */
    @Test
    void recusaSenhaAcimaDoLimiteDoBCrypt() throws Exception {
        String noLimite = "é".repeat(36);
        contas.save(new ContaBancaria("Caio", proximaConta, senhas.encode(noLimite)));
        int caio = proximaConta++;

        entrar(caio, noLimite).andExpect(status().isOk());
        entrar(caio, noLimite + "x").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("CREDENCIAIS_INVALIDAS"));
    }

    @Test
    void recusaEnvioSemTokenCsrf() throws Exception {
        mvc.perform(post("/api/contas/" + ana + "/depositos").session(sessao).header("Idempotency-Key", "k")
                .contentType(MediaType.APPLICATION_JSON).content("{\"valor\":\"1.00\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("ACESSO_NEGADO"));
    }

    @Test
    void enviaValoresComoTexto() throws Exception {
        mvc.perform(get("/api/contas/" + ana).session(sessao))
                .andExpect(content().json(
                        "{\"numero\":" + ana + ",\"titular\":\"Ana\",\"saldo\":\"1500.00\"}"));
    }

    @Test
    void naoDaAcessoAContaDeOutroCliente() throws Exception {
        mvc.perform(get("/api/contas/" + bia).session(sessao)).andExpect(status().isForbidden());
        mvc.perform(get("/api/contas/" + bia + "/movimentacoes").session(sessao)).andExpect(status().isForbidden());
        enviar("/api/contas/" + bia + "/saques", "{\"valor\":\"1.00\"}", "k").andExpect(status().isForbidden());
        enviar("/api/transferencias", transferencia(bia, ana, "1.00"), "k").andExpect(status().isForbidden());

        mvc.perform(get("/api/contas/" + bia + "/titular").session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titular").value("Bia"))
                .andExpect(jsonPath("$.saldo").doesNotExist());
    }

    @Test
    void transfereEListaDosMaisRecentesParaOsMaisAntigos() throws Exception {
        enviar("/api/transferencias", transferencia(ana, bia, "300.00"), "k")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isString())
                .andExpect(jsonPath("$.tipo").value("TRANSFERENCIA_ENVIADA"))
                .andExpect(jsonPath("$.descricao").value("Transferência enviada"))
                .andExpect(jsonPath("$.valor").value("300.00"))
                .andExpect(jsonPath("$.data").isString());

        assertThat(service.buscar(ana).getSaldo()).isEqualByComparingTo("1200");
        assertThat(service.buscar(bia).getSaldo()).isEqualByComparingTo("300");

        mvc.perform(get("/api/contas/" + ana + "/movimentacoes?tamanho=1").session(sessao))
                .andExpect(jsonPath("$.itens", hasSize(1)))
                .andExpect(jsonPath("$.itens[0].tipo").value("TRANSFERENCIA_ENVIADA"))
                .andExpect(jsonPath("$.total").value(2));
        mvc.perform(get("/api/contas/" + ana + "/movimentacoes?tipo=DEPOSITO").session(sessao))
                .andExpect(jsonPath("$.total").value(1));
    }

    @Test
    void resumeOsUltimosDozeMeses() throws Exception {
        enviar("/api/contas/" + ana + "/saques", "{\"valor\":\"100.50\"}", "k").andExpect(status().isCreated());
        String mesAtual = YearMonth.now(ZoneId.of("America/Sao_Paulo")).toString();

        mvc.perform(get("/api/contas/" + ana + "/resumo").session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.meses", hasSize(12)))
                .andExpect(jsonPath("$.meses[0].entradas").value("0.00"))
                .andExpect(jsonPath("$.meses[11].mes").value(mesAtual))
                .andExpect(jsonPath("$.meses[11].entradas").value("1500.00"))
                .andExpect(jsonPath("$.meses[11].saidas").value("100.50"));
        mvc.perform(get("/api/contas/" + bia + "/resumo").session(sessao)).andExpect(status().isForbidden());
    }

    @Test
    void repetirAChaveDevolveAMesmaMovimentacao() throws Exception {
        String url = "/api/contas/" + ana + "/depositos";
        String primeira = enviar(url, "{\"valor\":\"10.00\"}", "k").andReturn().getResponse().getContentAsString();
        String segunda = enviar(url, "{\"valor\":\"10.00\"}", "k").andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        assertThat(segunda).isEqualTo(primeira);
        assertThat(service.buscar(ana).getSaldo()).isEqualByComparingTo("1510");
        enviar(url, "{\"valor\":\"20.00\"}", "k").andExpect(jsonPath("$.codigo").value("CHAVE_REUTILIZADA"));
    }

    @Test
    void operacaoRecusadaNaoMudaOSaldo() throws Exception {
        enviar("/api/contas/" + ana + "/saques", "{\"valor\":\"1500.01\"}", "k1")
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.codigo").value("SALDO_INSUFICIENTE"));
        enviar("/api/transferencias", transferencia(ana, ana, "1.00"), "k2")
                .andExpect(jsonPath("$.codigo").value("MESMA_CONTA"));
        enviar("/api/transferencias", transferencia(ana, 999_999, "1.00"), "k3")
                .andExpect(status().isNotFound());
        assertThat(service.buscar(ana).getSaldo()).isEqualByComparingTo("1500");
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-1", "0.001", "1e3", "1e999999999", "abc", "", "1,50"})
    void recusaValorInvalido(String valor) throws Exception {
        enviar("/api/contas/" + ana + "/depositos", "{\"valor\":\"" + valor + "\"}", "k")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("VALOR_INVALIDO"));
    }

    @Test
    void respondeNoFormatoDeErroQuandoARequisicaoEInvalida() throws Exception {
        String url = "/api/contas/" + ana + "/depositos";
        enviar(url, "{", "k").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
        mvc.perform(post(url).session(sessao).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"valor\":\"1.00\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
        enviar(url, "{\"valor\":\"1.00\"}", "chave inválida").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
        for (String filtro : new String[] {"tipo=X", "pagina=-1", "tamanho=101", "pagina=x"}) {
            mvc.perform(get("/api/contas/" + ana + "/movimentacoes?" + filtro).session(sessao))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
        }
        mvc.perform(get("/api/nao-existe").session(sessao)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensagem").exists());
    }

    private ResultActions entrar(int numero, String senha) throws Exception {
        return mvc.perform(post("/api/sessao").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(login(numero, senha)));
    }

    private ResultActions entrarDe(String endereco, int numero, String senha) throws Exception {
        return mvc.perform(post("/api/sessao").with(csrf()).with(request -> {
            request.setRemoteAddr(endereco);
            return request;
        }).contentType(MediaType.APPLICATION_JSON).content(login(numero, senha)));
    }

    private ResultActions enviar(String url, String corpo, String chave) throws Exception {
        return mvc.perform(post(url).session(sessao).with(csrf()).header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON).content(corpo));
    }

    private static String login(int numero, String senha) {
        return "{\"numero\":" + numero + ",\"senha\":\"" + senha + "\"}";
    }

    private static String transferencia(int origem, int destino, String valor) {
        return "{\"contaOrigem\":" + origem + ",\"contaDestino\":" + destino + ",\"valor\":\"" + valor + "\"}";
    }
}
