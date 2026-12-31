package br.com.bankcore.sessao;

import br.com.bankcore.conta.ContaService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Encerra sessões abertas antes da última troca de senha. A versão fica no banco,
 * então vale para todos os servidores.
 */
public class SenhaAtualFilter extends OncePerRequestFilter {

    private final ContaService contas;

    public SenhaAtualFilter(ContaService contas) {
        this.contas = contas;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filtros)
            throws ServletException, IOException {
        Authentication conectada = SecurityContextHolder.getContext().getAuthentication();
        if (conectada != null && !usaASenhaAtual(conectada)) {
            HttpSession sessao = request.getSession(false);
            if (sessao != null) {
                sessao.invalidate();
            }
            SecurityContextHolder.clearContext();
        }
        filtros.doFilter(request, response);
    }

    /** O login guarda o número da conta e a versão da senha (ver SessaoController). */
    private boolean usaASenhaAtual(Authentication conectada) {
        return conectada.getPrincipal() instanceof Integer numero
                && contas.versaoDaSenha(numero).filter(versao -> versao.equals(conectada.getDetails())).isPresent();
    }
}
