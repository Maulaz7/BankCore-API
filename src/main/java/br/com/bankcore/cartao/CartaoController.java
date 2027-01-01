package br.com.bankcore.cartao;

import br.com.bankcore.conta.AcessoAConta;
import br.com.bankcore.conta.Dinheiro;
import br.com.bankcore.conta.MovimentacaoResponse;
import br.com.bankcore.conta.PaginaResponse;
import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import br.com.bankcore.milhas.MilhasService;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/contas/{numero}/cartao")
class CartaoController {

    private static final String CHAVE = "Idempotency-Key";

    private final CartaoService service;

    CartaoController(CartaoService service) {
        this.service = service;
    }

    /** Responde 204 se a conta ainda não tem cartão. */
    @GetMapping
    ResponseEntity<CartaoResponse> cartao(
            @PathVariable int numero, @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        return service.buscar(numero)
                .map(cartao -> ResponseEntity.ok(CartaoResponse.de(cartao)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    /** O número completo só sai daqui, quando o cliente pede para ver. */
    @GetMapping("/numero")
    NumeroResponse numeroCompleto(@PathVariable int numero, @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        return new NumeroResponse(service.exigir(numero).getNumero());
    }

    @GetMapping("/lancamentos")
    PaginaResponse<LancamentoResponse> lancamentos(
            @PathVariable int numero,
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int tamanho,
            @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        PaginaResponse.validar(pagina, tamanho);
        return PaginaResponse.de(service.listarLancamentos(numero, pagina, tamanho), LancamentoResponse::de);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    CartaoResponse pedir(@PathVariable int numero, @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        return CartaoResponse.de(service.pedir(numero));
    }

    @PutMapping("/bloqueio")
    CartaoResponse definirBloqueio(
            @PathVariable int numero,
            @RequestBody BloqueioRequest pedido,
            @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        if (pedido.bloqueado() == null) {
            throw new ErroDeNegocio(CodigoErro.REQUISICAO_INVALIDA);
        }
        return CartaoResponse.de(service.definirBloqueio(numero, pedido.bloqueado()));
    }

    @PostMapping("/compras")
    @ResponseStatus(HttpStatus.CREATED)
    CompraResponse comprar(
            @PathVariable int numero,
            @RequestBody CompraRequest pedido,
            @RequestHeader(CHAVE) String chave,
            @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        AcessoAConta.validarChave(chave);
        return CompraResponse.de(
                service.comprar(numero, pedido.estabelecimento(), Dinheiro.ler(pedido.valor()), chave));
    }

    @PostMapping("/pagamentos")
    @ResponseStatus(HttpStatus.CREATED)
    MovimentacaoResponse pagar(
            @PathVariable int numero,
            @RequestBody PagamentoRequest pedido,
            @RequestHeader(CHAVE) String chave,
            @AuthenticationPrincipal Integer conectada) {
        AcessoAConta.exigirPropria(numero, conectada);
        AcessoAConta.validarChave(chave);
        return MovimentacaoResponse.de(service.pagarFatura(numero, Dinheiro.ler(pedido.valor()), chave));
    }

    record BloqueioRequest(Boolean bloqueado) {
    }

    record CompraRequest(String estabelecimento, String valor) {
    }

    record PagamentoRequest(String valor) {
    }

    record NumeroResponse(String numero) {
    }

    record CartaoResponse(
            String ultimosDigitos, String validade, String limite, String fatura, String disponivel,
            boolean bloqueado) {

        private static final DateTimeFormatter VALIDADE = DateTimeFormatter.ofPattern("MM/yy");

        static CartaoResponse de(Cartao cartao) {
            return new CartaoResponse(
                    cartao.getNumero().substring(12),
                    cartao.getValidade().format(VALIDADE),
                    Dinheiro.escrever(cartao.getLimite()),
                    Dinheiro.escrever(cartao.getFatura()),
                    Dinheiro.escrever(cartao.getDisponivel()),
                    cartao.isBloqueado());
        }
    }

    record CompraResponse(
            String id, TipoLancamento tipo, String descricao, String valor, Instant data, int milhas) {
        static CompraResponse de(Lancamento l) {
            return new CompraResponse(l.getId().toString(), l.getTipo(), l.getDescricao(),
                    Dinheiro.escrever(l.getValor()), l.getData(), MilhasService.rendimento(l.getValor()));
        }
    }

    record LancamentoResponse(String id, TipoLancamento tipo, String descricao, String valor, Instant data) {
        static LancamentoResponse de(Lancamento l) {
            return new LancamentoResponse(
                    l.getId().toString(), l.getTipo(), l.getDescricao(), Dinheiro.escrever(l.getValor()), l.getData());
        }
    }
}
