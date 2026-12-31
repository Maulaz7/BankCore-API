package br.com.bankcore.sessao;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.bankcore.conta.ContaService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.InternalAuthenticationServiceException;

class SessaoControllerTest {

    @Test
    void falhaInternaNaoViraSenhaIncorreta() {
        SessaoController controller = new SessaoController(pedido -> {
            throw new InternalAuthenticationServiceException("banco fora do ar");
        }, null, Mockito.mock(ContaService.class));

        assertThatThrownBy(() -> controller.entrar(new SessaoController.LoginRequest(1, "senha"),
                new MockHttpServletRequest(), new MockHttpServletResponse()))
                .isInstanceOf(InternalAuthenticationServiceException.class);
    }
}
