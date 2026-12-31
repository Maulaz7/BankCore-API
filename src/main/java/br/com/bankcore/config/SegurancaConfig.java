package br.com.bankcore.config;

import br.com.bankcore.conta.ContaRepository;
import br.com.bankcore.conta.ContaService;
import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroResponse;
import br.com.bankcore.sessao.SenhaAtualFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import tools.jackson.databind.json.JsonMapper;

@Configuration
class SegurancaConfig {

    @Bean
    SecurityFilterChain filtros(
            HttpSecurity http, SecurityContextRepository contextos, JsonMapper json, ContaService contas) {
        return http
                .authorizeHttpRequests(rotas -> rotas
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/sessao", "/api/contas").permitAll()
                        .anyRequest().authenticated())
                // Cookie XSRF-TOKEN, que o Axios devolve no cabeçalho X-XSRF-TOKEN
                .csrf(CsrfConfigurer::spa)
                .securityContext(contexto -> contexto.securityContextRepository(contextos))
                .addFilterBefore(new SenhaAtualFilter(contas), AnonymousAuthenticationFilter.class)
                // Sem isto, cada visita anônima criaria uma sessão
                .requestCache(AbstractHttpConfigurer::disable)
                // Entrar e sair são rotas de SessaoController
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .exceptionHandling(erros -> erros
                        .authenticationEntryPoint((request, response, erro) ->
                                responder(response, json, CodigoErro.SESSAO_EXPIRADA))
                        .accessDeniedHandler((request, response, erro) ->
                                responder(response, json, CodigoErro.ACESSO_NEGADO)))
                .build();
    }

    @Bean
    SecurityContextRepository contextos() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    PasswordEncoder codificadorDeSenha() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager autenticador(AuthenticationConfiguration configuracao) {
        return configuracao.getAuthenticationManager();
    }

    /** O usuário é o número da conta. */
    @Bean
    UserDetailsService usuarios(ContaRepository contas) {
        return numero -> contas.findById(Integer.valueOf(numero))
                .map(conta -> User.withUsername(numero).password(conta.getSenhaHash()).build())
                .orElseThrow(() -> new UsernameNotFoundException("Conta não encontrada."));
    }

    private static void responder(HttpServletResponse response, JsonMapper json, CodigoErro codigo)
            throws IOException {
        response.setStatus(codigo.getStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getOutputStream().write(json.writeValueAsBytes(ErroResponse.de(codigo)));
    }
}
