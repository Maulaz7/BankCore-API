package br.com.bankcore.bolsa;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.bankcore.bolsa.BolsaService.Cotacao;
import br.com.bankcore.bolsa.BolsaService.Ponto;
import br.com.bankcore.conta.ContaBancaria;
import br.com.bankcore.conta.ContaRepository;
import java.time.Instant;
import java.util.List;
import org.assertj.core.data.Offset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BolsaTest {

    private static int proximaConta = 9001;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ContaRepository contas;

    @Autowired
    private BolsaService service;

    @Autowired
    private PasswordEncoder senhas;

    private int ana;
    private int bia;
    private MockHttpSession sessao;

    @BeforeEach
    void entrarComoAna() throws Exception {
        ana = proximaConta++;
        bia = proximaConta++;
        contas.save(new ContaBancaria("Ana", ana, senhas.encode("senha-de-teste")));
        contas.save(new ContaBancaria("Bia", bia, senhas.encode("senha-de-teste")));
        sessao = (MockHttpSession) mvc.perform(post("/api/sessao").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"numero\":" + ana + ",\"senha\":\"senha-de-teste\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    @Test
    void listaAsCotacoes() throws Exception {
        mvc.perform(get("/api/bolsa/acoes")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/bolsa/acoes").session(sessao)).andExpect(status().isOk())
                .andExpect(jsonPath("$.atualizadoEm").isString())
                .andExpect(jsonPath("$.acoes", hasSize(Acao.values().length)))
                .andExpect(jsonPath("$.acoes[0].codigo").value("CDRO"))
                .andExpect(jsonPath("$.acoes[0].nome").value("Cedro Construções"))
                .andExpect(jsonPath("$.acoes[0].preco").value(matchesPattern("[0-9]+\\.[0-9]{2}")))
                .andExpect(jsonPath("$.acoes[0].variacao").value(matchesPattern("-?[0-9]+\\.[0-9]{2}")))
                .andExpect(jsonPath("$.acoes[0].favorita").value(false));
    }

    @Test
    void oGraficoTerminaNoPrecoDaLista() {
        Instant momento = Instant.parse("2026-06-15T17:30:00Z");
        Cotacao cotacao = service.cotar(ana, momento).getLast();

        for (Periodo periodo : Periodo.values()) {
            List<Ponto> pontos = service.historico(cotacao.acao(), periodo, momento);
            assertThat(pontos).hasSize(61).isSortedAccordingTo((a, b) -> a.data().compareTo(b.data()));
            assertThat(pontos.getLast()).isEqualTo(new Ponto(momento, cotacao.preco()));
        }
        // O dia começa à meia-noite de Brasília
        List<Ponto> dia = service.historico(cotacao.acao(), Periodo.DIA, momento);
        assertThat(dia.getFirst().data()).isEqualTo(Instant.parse("2026-06-15T03:00:00Z"));
        double inicial = dia.getFirst().preco().doubleValue();
        assertThat(cotacao.variacao().doubleValue()).isCloseTo(
                (cotacao.preco().doubleValue() / inicial - 1) * 100, Offset.offset(0.006));
    }

    @Test
    void guardaAsFavoritasDeCadaConta() throws Exception {
        for (int i = 0; i < 2; i++) {
            mvc.perform(put("/api/bolsa/favoritas/NUVM").session(sessao).with(csrf()))
                    .andExpect(status().isNoContent());
        }
        assertThat(favoritas(ana)).containsExactly(Acao.NUVM);
        assertThat(favoritas(bia)).isEmpty();

        for (int i = 0; i < 2; i++) {
            mvc.perform(delete("/api/bolsa/favoritas/NUVM").session(sessao).with(csrf()))
                    .andExpect(status().isNoContent());
        }
        assertThat(favoritas(ana)).isEmpty();
    }

    @Test
    void recusaAcaoOuPeriodoDesconhecido() throws Exception {
        mvc.perform(get("/api/bolsa/acoes/CDRO/historico?periodo=MES").session(sessao))
                .andExpect(status().isOk()).andExpect(jsonPath("$.pontos", hasSize(61)));
        mvc.perform(get("/api/bolsa/acoes/CDRO/historico?periodo=X").session(sessao))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
        mvc.perform(get("/api/bolsa/acoes/XXXX/historico").session(sessao)).andExpect(status().isBadRequest());
        mvc.perform(put("/api/bolsa/favoritas/XXXX").session(sessao).with(csrf()))
                .andExpect(status().isBadRequest());
    }

    private List<Acao> favoritas(int conta) {
        return service.cotar(conta, Instant.now()).stream()
                .filter(Cotacao::favorita).map(Cotacao::acao).toList();
    }
}
