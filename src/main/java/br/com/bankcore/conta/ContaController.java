package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import br.com.bankcore.limite.LimitadorDeTentativas;
import java.time.Duration;
import java.time.Instant;
import java.time.YearMonth;
import java.util.List;
import org.springframework.data.domain.Page;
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

/** O número da conta conectada vem da sessão; o cliente só opera a própria conta. */
@RestController
@RequestMapping("/api")
class ContaController {

    private static final String CHAVE = "Idempotency-Key";
    private static final int TAMANHO_MAXIMO = 100;

    private final ContaService service;

    /** Dificulta percorrer os números de conta para descobrir os titulares. */
    private final LimitadorDeTentativas consultasDeTitular =
            new LimitadorDeTentativas(30, Duration.ofMinutes(10));

    ContaController(ContaService service) {
        this.service = service;
    }

    @GetMapping("/contas/{numero}")
    ContaResponse conta(@PathVariable int numero, @AuthenticationPrincipal Integer conectada) {
        exigirPropria(numero, conectada);
        return ContaResponse.de(service.buscar(numero));
    }

    /** Confirma quem receberá uma transferência, sem revelar o saldo. */
    @GetMapping("/contas/{numero}/titular")
    TitularResponse titular(@PathVariable int numero, @AuthenticationPrincipal Integer conectada) {
        if (!consultasDeTitular.permitir(conectada.toString())) {
            throw new ErroDeNegocio(CodigoErro.MUITAS_TENTATIVAS);
        }
        return TitularResponse.de(service.buscar(numero));
    }

    @GetMapping("/contas/{numero}/movimentacoes")
    PaginaResponse<MovimentacaoResponse> movimentacoes(
            @PathVariable int numero,
            @RequestParam(required = false) TipoMovimentacao tipo,
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int tamanho,
            @AuthenticationPrincipal Integer conectada) {
        exigirPropria(numero, conectada);
        if (pagina < 0 || tamanho < 1 || tamanho > TAMANHO_MAXIMO) {
            throw new ErroDeNegocio(CodigoErro.REQUISICAO_INVALIDA);
        }
        Page<Movimentacao> resultado = service.listarMovimentacoes(numero, tipo, pagina, tamanho);
        List<MovimentacaoResponse> itens = resultado.map(MovimentacaoResponse::de).getContent();
        return new PaginaResponse<>(itens, pagina, tamanho, resultado.getTotalElements());
    }

    /** Entradas e saídas dos últimos doze meses, incluindo o atual. */
    @GetMapping("/contas/{numero}/resumo")
    ResumoResponse resumo(@PathVariable int numero, @AuthenticationPrincipal Integer conectada) {
        exigirPropria(numero, conectada);
        List<ResumoMensal> meses = service.resumirPorMes(numero, YearMonth.now(ContaService.FUSO));
        return new ResumoResponse(meses.stream().map(MesResponse::de).toList());
    }

    @PostMapping("/contas/{numero}/depositos")
    @ResponseStatus(HttpStatus.CREATED)
    MovimentacaoResponse depositar(
            @PathVariable int numero,
            @RequestBody ValorRequest pedido,
            @RequestHeader(CHAVE) String chave,
            @AuthenticationPrincipal Integer conectada) {
        exigirPropria(numero, conectada);
        validarChave(chave);
        return MovimentacaoResponse.de(service.depositar(numero, Dinheiro.ler(pedido.valor()), chave));
    }

    @PostMapping("/contas/{numero}/saques")
    @ResponseStatus(HttpStatus.CREATED)
    MovimentacaoResponse sacar(
            @PathVariable int numero,
            @RequestBody ValorRequest pedido,
            @RequestHeader(CHAVE) String chave,
            @AuthenticationPrincipal Integer conectada) {
        exigirPropria(numero, conectada);
        validarChave(chave);
        return MovimentacaoResponse.de(service.sacar(numero, Dinheiro.ler(pedido.valor()), chave));
    }

    @PostMapping("/transferencias")
    @ResponseStatus(HttpStatus.CREATED)
    MovimentacaoResponse transferir(
            @RequestBody TransferenciaRequest pedido,
            @RequestHeader(CHAVE) String chave,
            @AuthenticationPrincipal Integer conectada) {
        if (pedido.contaOrigem() == null || pedido.contaDestino() == null) {
            throw new ErroDeNegocio(CodigoErro.REQUISICAO_INVALIDA);
        }
        exigirPropria(pedido.contaOrigem(), conectada);
        validarChave(chave);
        return MovimentacaoResponse.de(service.transferir(
                pedido.contaOrigem(), pedido.contaDestino(), Dinheiro.ler(pedido.valor()), chave));
    }

    private static void exigirPropria(int numero, Integer conectada) {
        if (numero != conectada) {
            throw new ErroDeNegocio(CodigoErro.ACESSO_NEGADO);
        }
    }

    private static void validarChave(String chave) {
        if (!chave.matches("[A-Za-z0-9-]{1,64}")) {
            throw new ErroDeNegocio(CodigoErro.REQUISICAO_INVALIDA);
        }
    }

    record ValorRequest(String valor) {
    }

    record TransferenciaRequest(Integer contaOrigem, Integer contaDestino, String valor) {
    }

    record ContaResponse(int numero, String titular, String saldo) {
        static ContaResponse de(ContaBancaria conta) {
            return new ContaResponse(conta.getNumero(), conta.getTitular(), Dinheiro.escrever(conta.getSaldo()));
        }
    }

    record MovimentacaoResponse(String id, TipoMovimentacao tipo, String descricao, String valor, Instant data) {
        static MovimentacaoResponse de(Movimentacao m) {
            return new MovimentacaoResponse(
                    m.getId().toString(), m.getTipo(), m.getDescricao(), Dinheiro.escrever(m.getValor()), m.getData());
        }
    }

    record ResumoResponse(List<MesResponse> meses) {
    }

    /** O mês segue o formato "2026-12". */
    record MesResponse(String mes, String entradas, String saidas) {
        static MesResponse de(ResumoMensal resumo) {
            return new MesResponse(
                    resumo.mes().toString(),
                    Dinheiro.escrever(resumo.entradas()),
                    Dinheiro.escrever(resumo.saidas()));
        }
    }

    record PaginaResponse<T>(List<T> itens, int pagina, int tamanho, long total) {
    }
}
