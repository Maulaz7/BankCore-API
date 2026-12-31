package br.com.bankcore;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.bankcore.conta.ContaBancaria;
import br.com.bankcore.conta.ContaService;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CadastroESenhaTest {

    private static final String SENHA = "um-segredo-bom";
    private static final String NOVA = "outro-segredo-bom";
    private static int proximoEndereco = 1;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ContaService service;

    @Autowired
    private JsonMapper json;

    /** Um por teste, para que os limites de um não afetem o outro. */
    private String endereco;

    @BeforeEach
    void trocarDeEndereco() {
        endereco = "198.51.100." + proximoEndereco++;
    }

    @Test
    void abreContaSemSaldoEPermiteEntrar() throws Exception {
        String resposta = abrir("  Maria   d'Ávila ", SENHA).andExpect(status().isCreated())
                .andExpect(jsonPath("$.titular").value("Maria d'Ávila"))
                .andExpect(jsonPath("$.senha").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        int numero = json.readTree(resposta).get("numero").asInt();

        ContaBancaria conta = service.buscar(numero);
        assertThat(numero).isBetween(10_000_000, 99_999_999);
        assertThat(conta.getSaldo()).isEqualByComparingTo("0");
        assertThat(conta.getSenhaHash()).doesNotContain(SENHA);
        entrar(numero, SENHA);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "  ", "A", "123", "Ana\u202Eairam", "Ana\nBia", "<b>Ana</b>"})
    void recusaNomeInvalido(String nome) throws Exception {
        abrir(nome, SENHA).andExpect(status().isBadRequest()).andExpect(jsonPath("$.codigo").value("NOME_INVALIDO"));
    }

    @ParameterizedTest
    @CsvSource({"1234567,SENHA_CURTA", "12345678,SENHA_COMUM", "Senha123,SENHA_COMUM", "zzzzzzzzz,SENHA_COMUM"})
    void recusaSenhaFraca(String senha, String codigo) throws Exception {
        abrir("Ana Lima", senha).andExpect(status().isBadRequest()).andExpect(jsonPath("$.codigo").value(codigo));
    }

    @Test
    void recusaSenhaQueOBCryptCortaria() throws Exception {
        abrir("Ana Lima", "é".repeat(36) + "x").andExpect(jsonPath("$.codigo").value("SENHA_LONGA"));
    }

    @Test
    void limitaAberturasPorEnderecoSemContarErros() throws Exception {
        for (int i = 0; i < 11; i++) {
            abrir("Ana Lima", "curta").andExpect(status().isBadRequest());
        }
        for (int i = 0; i < 10; i++) {
            abrir("Ana Lima", SENHA).andExpect(status().isCreated());
        }
        abrir("Ana Lima", SENHA).andExpect(status().isTooManyRequests());
    }

    @Test
    void trocaASenhaEEncerraAsOutrasSessoes() throws Exception {
        int numero = service.abrir("Ana Lima", SENHA).getNumero();
        MockHttpSession esta = entrar(numero, SENHA);
        MockHttpSession outra = entrar(numero, SENHA);

        trocar(esta, SENHA, NOVA).andExpect(status().isNoContent());

        mvc.perform(get("/api/sessao").session(esta)).andExpect(status().isOk());
        mvc.perform(get("/api/contas/" + numero).session(outra)).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("SESSAO_EXPIRADA"));
        assertThat(outra.isInvalid()).isTrue();

        tentarEntrar(numero, SENHA).andExpect(status().isUnauthorized());
        entrar(numero, NOVA);
    }

    @Test
    void sessaoEncerradaPelaTrocaPodeEntrarDeNovo() throws Exception {
        int numero = service.abrir("Ana Lima", SENHA).getNumero();
        MockHttpSession antiga = entrar(numero, SENHA);
        service.trocarSenha(numero, SENHA, NOVA);

        enviar(post("/api/sessao").session(antiga), Map.of("numero", numero, "senha", NOVA))
                .andExpect(status().isOk());
    }

    @Test
    void recusaTrocaInvalidaEMantemASenha() throws Exception {
        int numero = service.abrir("Ana Lima", SENHA).getNumero();
        MockHttpSession sessao = entrar(numero, SENHA);

        for (int i = 0; i < 6; i++) {
            trocar(sessao, SENHA, "12345678").andExpect(jsonPath("$.codigo").value("SENHA_COMUM"));
        }
        for (int i = 0; i < 5; i++) {
            trocar(sessao, "errada", NOVA).andExpect(status().isUnprocessableContent())
                    .andExpect(jsonPath("$.codigo").value("SENHA_ATUAL_INCORRETA"));
        }
        trocar(sessao, SENHA, NOVA).andExpect(status().isTooManyRequests());
        entrar(numero, SENHA);
    }

    @Test
    void trocaExigeSessao() throws Exception {
        enviar(put("/api/sessao/senha"), Map.of("senhaAtual", SENHA, "novaSenha", NOVA))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions abrir(String titular, String senha) throws Exception {
        return enviar(post("/api/contas"), Map.of("titular", titular, "senha", senha));
    }

    private ResultActions trocar(MockHttpSession sessao, String atual, String nova) throws Exception {
        return enviar(put("/api/sessao/senha").session(sessao), Map.of("senhaAtual", atual, "novaSenha", nova));
    }

    private MockHttpSession entrar(int numero, String senha) throws Exception {
        return (MockHttpSession) tentarEntrar(numero, senha).andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    private ResultActions tentarEntrar(int numero, String senha) throws Exception {
        return enviar(post("/api/sessao"), Map.of("numero", numero, "senha", senha));
    }

    private ResultActions enviar(MockHttpServletRequestBuilder pedido, Map<String, ?> corpo) throws Exception {
        return mvc.perform(pedido.with(csrf()).with(request -> {
            request.setRemoteAddr(endereco);
            return request;
        }).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(corpo)));
    }
}
