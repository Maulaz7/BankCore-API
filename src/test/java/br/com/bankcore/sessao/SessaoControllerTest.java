package br.com.bankcore.sessao;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.InternalAuthenticationServiceException;

class SessaoControllerTest {

    @Test
    void falhaInternaNaoViraSenhaIncorreta() {
        SessaoController controller = new SessaoController(pedido -> {
            throw new InternalAuthenticationServiceException("banco fora do ar");
        }, null, null);

        assertThatThrownBy(() -> controller.entrar(new SessaoController.LoginRequest(1, "senha"),
                new MockHttpServletRequest(), new MockHttpServletResponse()))
                .isInstanceOf(InternalAuthenticationServiceException.class);
    }
}
