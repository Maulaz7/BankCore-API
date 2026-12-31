package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import br.com.bankcore.limite.EnderecoDeOrigem;
import br.com.bankcore.limite.LimitadorDeTentativas;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Abertura de conta. Única operação, além do login, que não exige sessão. */
@RestController
@RequestMapping("/api/contas")
class CadastroController {

    private final ContaService service;

    /** Dificulta a criação de contas em massa. */
    private final LimitadorDeTentativas aberturasDoEndereco =
            new LimitadorDeTentativas(10, Duration.ofHours(1));

    CadastroController(ContaService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    TitularResponse abrir(@RequestBody CadastroRequest pedido, HttpServletRequest request) {
        String endereco = EnderecoDeOrigem.de(request.getRemoteAddr());
        if (!aberturasDoEndereco.permitir(endereco)) {
            throw new ErroDeNegocio(CodigoErro.MUITAS_TENTATIVAS);
        }
        try {
            return TitularResponse.de(service.abrir(pedido.titular(), pedido.senha()));
        } catch (ErroDeNegocio erro) {
            // Corrigir o nome ou a senha não gasta o limite
            aberturasDoEndereco.devolver(endereco);
            throw erro;
        }
    }

    record CadastroRequest(String titular, String senha) {

        /** Evita que a senha apareça em logs. */
        @Override
        public String toString() {
            return "CadastroRequest[titular=" + titular + "]";
        }
    }
}
