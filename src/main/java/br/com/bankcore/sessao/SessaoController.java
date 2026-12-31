package br.com.bankcore.sessao;

import br.com.bankcore.conta.ContaService;
import br.com.bankcore.conta.PoliticaDeSenha;
import br.com.bankcore.conta.TitularResponse;
import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import br.com.bankcore.limite.EnderecoDeOrigem;
import br.com.bankcore.limite.LimitadorDeTentativas;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sessao")
class SessaoController {

    private final AuthenticationManager autenticador;
    private final SecurityContextRepository contextos;
    private final ContaService contas;
    private final LimitadorDeTentativas tentativasNaConta =
            new LimitadorDeTentativas(5, Duration.ofMinutes(15));

    /** Impede testar uma senha comum em muitas contas. Maior, porque clientes podem dividir o endereço. */
    private final LimitadorDeTentativas falhasDoEndereco =
            new LimitadorDeTentativas(30, Duration.ofMinutes(15));

    /** Quem encontrar uma sessão aberta não pode descobrir a senha por tentativas. */
    private final LimitadorDeTentativas tentativasDeTroca =
            new LimitadorDeTentativas(5, Duration.ofMinutes(15));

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
        if (login.numero() == null || login.senha() == null || PoliticaDeSenha.excedeOLimite(login.senha())) {
            throw new ErroDeNegocio(CodigoErro.CREDENCIAIS_INVALIDAS);
        }

        // Inclui o endereço para que terceiros não bloqueiem o login do cliente
        String endereco = EnderecoDeOrigem.de(request.getRemoteAddr());
        String chave = endereco + " " + login.numero();
        if (!tentativasNaConta.permitir(chave) || !falhasDoEndereco.permitir(endereco)) {
            throw new ErroDeNegocio(CodigoErro.MUITAS_TENTATIVAS);
        }
        // Lida antes da senha: se ela for trocada durante o login, esta sessão já nasce inválida
        Integer versaoDaSenha = contas.versaoDaSenha(login.numero()).orElse(null);
        try {
            autenticador.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(login.numero().toString(), login.senha()));
        } catch (BadCredentialsException erro) {
            // Outras falhas, como o banco fora do ar, não são culpa da senha: seguem como erro interno
            throw new ErroDeNegocio(CodigoErro.CREDENCIAIS_INVALIDAS);
        }
        tentativasNaConta.limpar(chave);
        falhasDoEndereco.devolver(endereco);

        conectar(login.numero(), versaoDaSenha, request, response);
        return TitularResponse.de(contas.buscar(login.numero()));
    }

    /** Encerra as outras sessões da conta; esta continua. */
    @PutMapping("/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void trocarSenha(@RequestBody TrocaDeSenhaRequest pedido, @AuthenticationPrincipal Integer conectada,
            HttpServletRequest request, HttpServletResponse response) {
        String chave = conectada.toString();
        if (!tentativasDeTroca.permitir(chave)) {
            throw new ErroDeNegocio(CodigoErro.MUITAS_TENTATIVAS);
        }
        int versaoDaSenha;
        try {
            versaoDaSenha = contas.trocarSenha(conectada, pedido.senhaAtual(), pedido.novaSenha());
        } catch (ErroDeNegocio erro) {
            if (erro.getCodigo() != CodigoErro.SENHA_ATUAL_INCORRETA) {
                tentativasDeTroca.devolver(chave);
            }
            throw erro;
        }
        tentativasDeTroca.limpar(chave);
        conectar(conectada, versaoDaSenha, request, response);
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

    /** A versão da senha é conferida a cada requisição por {@link SenhaAtualFilter}. */
    private void conectar(
            Integer numero, Integer versaoDaSenha, HttpServletRequest request, HttpServletResponse response) {
        // Um identificador de sessão conhecido antes não vale depois
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        UsernamePasswordAuthenticationToken conectada =
                UsernamePasswordAuthenticationToken.authenticated(numero, null, List.of());
        conectada.setDetails(versaoDaSenha);
        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(conectada);
        SecurityContextHolder.setContext(contexto);
        contextos.saveContext(contexto, request, response);
    }

    record TrocaDeSenhaRequest(String senhaAtual, String novaSenha) {

        /** Evita que as senhas apareçam em logs. */
        @Override
        public String toString() {
            return "TrocaDeSenhaRequest[]";
        }
    }

    record LoginRequest(Integer numero, String senha) {

        /** Evita que a senha apareça em logs. */
        @Override
        public String toString() {
            return "LoginRequest[numero=" + numero + "]";
        }
    }
}
