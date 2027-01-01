package br.com.bankcore.milhas;

import java.util.Arrays;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Preços do catálogo, iguais para todas as contas. */
@RestController
@RequestMapping("/api/viagens")
class ViagensController {

    @GetMapping
    List<PacoteResponse> pacotes() {
        return Arrays.stream(Pacote.values())
                .map(pacote -> new PacoteResponse(pacote.getCodigo(), pacote.getMilhas()))
                .toList();
    }

    record PacoteResponse(String codigo, int milhas) {
    }
}
