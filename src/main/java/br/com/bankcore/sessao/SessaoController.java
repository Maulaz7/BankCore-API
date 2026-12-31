package br.com.bankcore.sessao;

import br.com.bankcore.conta.ContaService;
import br.com.bankcore.conta.TitularResponse;
import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import br.com.bankcore.limite.LimitadorDeTentativas;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sessao")
class SessaoController {

    /** O BCrypt ignora o que passa deste limite: sem a checagem, aceitaria texto a mais no fim da senha. */
    private static final int SENHA_MAXIMA_EM_BYTES = 72;

    private final AuthenticationManager autenticador;
    private final SecurityContextRepository contextos;
    private final ContaService contas;
    private final LimitadorDeTentativas tentativas = new LimitadorDeTentativas(5, Duration.ofMinutes(15));

    SessaoController(AuthenticationManager autenticador, SecurityContextRepository contextos, ContaService contas) {
        this.autenticador = autenticador;
        this.contextos = contextos;
        this.contas = contas;
    }

    @GetMapping
    TitularResponse atual(@AuthenticationPrincipal Integer conectada) {
        return TitularResponse.de(contas.buscar(conectada));
    }

    @PostMapping
    TitularResponse entrar(
            @RequestBody LoginRequest login, HttpServletRequest request, HttpServletResponse response) {
        if (login.numero() == null || login.senha() == null || excedeOLimite(login.senha())) {
            throw new ErroDeNegocio(CodigoErro.CREDENCIAIS_INVALIDAS);
        }

        // Inclui o endereço para que terceiros não bloqueiem o login do cliente
        String chave = request.getRemoteAddr() + " " + login.numero();
        if (!tentativas.permitir(chave)) {
            throw new ErroDeNegocio(CodigoErro.MUITAS_TENTATIVAS);
        }
        try {
            autenticador.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(login.numero().toString(), login.senha()));
        } catch (AuthenticationException erro) {
            throw new ErroDeNegocio(CodigoErro.CREDENCIAIS_INVALIDAS);
        }
        tentativas.limpar(chave);

        // Um identificador de sessão conhecido antes do login não vale depois dele
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(login.numero(), null, List.of()));
        SecurityContextHolder.setContext(contexto);
        contextos.saveContext(contexto, request, response);

        return TitularResponse.de(contas.buscar(login.numero()));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void sair(HttpServletRequest request) {
        HttpSession sessao = request.getSession(false);
        if (sessao != null) {
            sessao.invalidate();
        }
        SecurityContextHolder.clearContext();
    }

    private static boolean excedeOLimite(String senha) {
        return senha.getBytes(StandardCharsets.UTF_8).length > SENHA_MAXIMA_EM_BYTES;
    }

    record LoginRequest(Integer numero, String senha) {

        /** Evita que a senha apareça em logs. */
        @Override
        public String toString() {
            return "LoginRequest[numero=" + numero + "]";
        }
    }
}
