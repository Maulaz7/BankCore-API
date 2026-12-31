package br.com.bankcore.bolsa;

import br.com.bankcore.conta.Dinheiro;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Cotações simuladas de empresas fictícias. As favoritas são da conta conectada. */
@RestController
@RequestMapping("/api/bolsa")
class BolsaController {

    private final BolsaService service;

    BolsaController(BolsaService service) {
        this.service = service;
    }

    @GetMapping("/acoes")
    CotacoesResponse acoes(@AuthenticationPrincipal Integer conectada) {
        Instant momento = agora();
        return new CotacoesResponse(
                momento, service.cotar(conectada, momento).stream().map(AcaoResponse::de).toList());
    }

    @GetMapping("/acoes/{acao}/historico")
    HistoricoResponse historico(@PathVariable Acao acao, @RequestParam(defaultValue = "DIA") Periodo periodo) {
        return new HistoricoResponse(
                service.historico(acao, periodo, agora()).stream().map(PontoResponse::de).toList());
    }

    @PutMapping("/favoritas/{acao}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void favoritar(@PathVariable Acao acao, @AuthenticationPrincipal Integer conectada) {
        service.favoritar(conectada, acao);
    }

    @DeleteMapping("/favoritas/{acao}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void desfavoritar(@PathVariable Acao acao, @AuthenticationPrincipal Integer conectada) {
        service.desfavoritar(conectada, acao);
    }

    /** Preços mudam a cada minuto: assim, a lista e o gráfico mostram o mesmo valor. */
    private static Instant agora() {
        return Instant.now().truncatedTo(ChronoUnit.MINUTES);
    }

    record CotacoesResponse(Instant atualizadoEm, List<AcaoResponse> acoes) {
    }

    record AcaoResponse(
            String codigo, String nome, String setor, String preco, String variacao, boolean favorita) {
        static AcaoResponse de(BolsaService.Cotacao cotacao) {
            Acao acao = cotacao.acao();
            return new AcaoResponse(acao.name(), acao.getNome(), acao.getSetor(),
                    Dinheiro.escrever(cotacao.preco()), cotacao.variacao().toPlainString(), cotacao.favorita());
        }
    }

    record HistoricoResponse(List<PontoResponse> pontos) {
    }

    record PontoResponse(Instant data, String preco) {
        static PontoResponse de(BolsaService.Ponto ponto) {
            return new PontoResponse(ponto.data(), Dinheiro.escrever(ponto.preco()));
        }
    }
}
