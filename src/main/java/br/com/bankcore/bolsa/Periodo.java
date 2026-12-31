package br.com.bankcore.bolsa;

import br.com.bankcore.conta.ContaService;
import java.time.Duration;
import java.time.Instant;

public enum Periodo {
    DIA,
    SEMANA,
    MES,
    ANO;

    Instant inicio(Instant fim) {
        return switch (this) {
            // Mesmo ponto de partida da variação do dia
            case DIA -> fim.atZone(ContaService.FUSO).toLocalDate().atStartOfDay(ContaService.FUSO).toInstant();
            case SEMANA -> fim.minus(Duration.ofDays(7));
            case MES -> fim.minus(Duration.ofDays(30));
            case ANO -> fim.minus(Duration.ofDays(365));
        };
    }
}
