package br.com.bankcore.milhas;

import br.com.bankcore.conta.AcessoAConta;
import br.com.bankcore.conta.PaginaResponse;
import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.time.Duration;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/contas/{numero}/milhas")
class MilhasController {

    private static final int MAXIMO_DE_DIAS = 365;

    private final MilhasService service;

    MilhasController(MilhasService service) {
        this.service = service;
    }

    @GetMapping
    MilhasService.Resumo resumo(
            @PathVariable int numero,
            @RequestParam(defaultValue = "30") int dias,
            @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        if (dias < 1 || dias > MAXIMO_DE_DIAS) {
            throw new ErroDeNegocio(CodigoErro.REQUISICAO_INVALIDA);
        }
        return service.resumir(numero, Duration.ofDays(dias));
    }

    @GetMapping("/movimentacoes")
    PaginaResponse<MilhasResponse> movimentacoes(
            @PathVariable int numero,
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int tamanho,
            @AuthenticationPrincipal Integer conectada) {
        return listar(numero, null, pagina, tamanho, conectada);
    }

    @GetMapping("/resgates")
    PaginaResponse<MilhasResponse> resgates(
            @PathVariable int numero,
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int tamanho,
            @AuthenticationPrincipal Integer conectada) {
        return listar(numero, TipoDeMilhas.RESGATE, pagina, tamanho, conectada);
    }

    @PostMapping("/resgates")
    @ResponseStatus(HttpStatus.CREATED)
    MilhasResponse resgatar(
            @PathVariable int numero,
            @RequestBody ResgateRequest pedido,
            @RequestHeader("Idempotency-Key") String chave,
            @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        AcessoAConta.validarChave(chave);
        return MilhasResponse.de(service.resgatar(numero, Pacote.ler(pedido.pacote()), chave));
    }

    private PaginaResponse<MilhasResponse> listar(
            int numero, TipoDeMilhas tipo, int pagina, int tamanho, Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        PaginaResponse.validar(pagina, tamanho);
        return PaginaResponse.de(service.listar(numero, tipo, pagina, tamanho), MilhasResponse::de);
    }

    record ResgateRequest(String pacote) {
    }

    /** Pacote e código só vêm preenchidos nos resgates. */
    record MilhasResponse(
            String id, TipoDeMilhas tipo, String descricao, int milhas, Instant data, String pacote, String codigo) {
        static MilhasResponse de(MovimentacaoDeMilhas m) {
            return new MilhasResponse(m.getId().toString(), m.getTipo(), m.getDescricao(), m.getMilhas(),
                    m.getData(), m.getPacote(), m.getCodigo());
        }
    }
}
