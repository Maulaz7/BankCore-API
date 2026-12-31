package br.com.bankcore;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.bankcore.conta.ContaBancaria;
import br.com.bankcore.conta.ContaRepository;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

/** Percorre a sessão como um navegador, com os cookies reais. O MockMvc substitui o CSRF e o servidor. */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class SessaoHttpTest {

    private final HttpClient http = HttpClient.newHttpClient();

    @Value("${local.server.port}")
    private int porta;

    @Autowired
    private ContaRepository contas;

    @Autowired
    private PasswordEncoder senhas;

    @Test
    void entraConsultaESai() throws Exception {
        contas.save(new ContaBancaria("Ana", 1, senhas.encode("segredo")));
        String login = "{\"numero\":1,\"senha\":\"segredo\"}";

        HttpResponse<String> visita = enviar("GET", null, "", "");
        assertThat(visita.statusCode()).isEqualTo(401);
        String token = cookie(visita, "XSRF-TOKEN").split("[=;]")[1];
        String csrf = "XSRF-TOKEN=" + token;

        assertThat(enviar("POST", login, "", "").statusCode()).isEqualTo(403);

        HttpResponse<String> entrada = enviar("POST", login, csrf, token);
        assertThat(entrada.statusCode()).isEqualTo(200);
        String cookieDaSessao = cookie(entrada, "JSESSIONID");
        assertThat(cookieDaSessao).contains("HttpOnly", "Secure", "SameSite=Strict");
        String cookies = csrf + "; " + cookieDaSessao.split(";")[0];

        HttpResponse<String> conectada = enviar("GET", null, cookies, "");
        assertThat(conectada.statusCode()).isEqualTo(200);
        assertThat(conectada.body()).contains("\"titular\":\"Ana\"");

        assertThat(enviar("DELETE", null, cookies, token).statusCode()).isEqualTo(204);
        assertThat(enviar("GET", null, cookies, "").statusCode()).isEqualTo(401);
    }

    private HttpResponse<String> enviar(String metodo, String corpo, String cookies, String token)
            throws IOException, InterruptedException {
        HttpRequest.Builder pedido = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/api/sessao"))
                .header("Content-Type", "application/json")
                .method(metodo, corpo == null ? BodyPublishers.noBody() : BodyPublishers.ofString(corpo));
        if (!cookies.isEmpty()) {
            pedido.header("Cookie", cookies);
        }
        if (!token.isEmpty()) {
            pedido.header("X-XSRF-TOKEN", token);
        }
        return http.send(pedido.build(), BodyHandlers.ofString());
    }

    private static String cookie(HttpResponse<?> resposta, String nome) {
        return resposta.headers().allValues("Set-Cookie").stream()
                .filter(cookie -> cookie.startsWith(nome + "="))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Sem o cookie " + nome));
    }
}
