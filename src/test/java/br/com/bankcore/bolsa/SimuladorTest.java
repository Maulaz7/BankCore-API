package br.com.bankcore.bolsa;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class SimuladorTest {

    private static final Instant INICIO = Instant.parse("2026-01-01T03:00:00Z");

    /** Dois anos, de quatro em quatro horas. */
    @ParameterizedTest
    @EnumSource(Acao.class)
    void oPrecoOscilaSemSaltosNemExageros(Acao acao) {
        double anterior = Simulador.preco(acao, INICIO).doubleValue();
        double menor = anterior;
        double maior = anterior;
        for (int i = 1; i < 2 * 365 * 6; i++) {
            Instant momento = INICIO.plus(Duration.ofHours(4L * i));
            double preco = Simulador.preco(acao, momento).doubleValue();
            assertThat(Simulador.preco(acao, momento).doubleValue()).isEqualTo(preco);
            assertThat(Math.abs(preco / anterior - 1)).isLessThan(0.1);
            menor = Math.min(menor, preco);
            maior = Math.max(maior, preco);
            anterior = preco;
        }
        assertThat(menor).isGreaterThan(acao.getPrecoBase() * 0.4);
        assertThat(maior).isLessThan(acao.getPrecoBase() * 2.5).isGreaterThan(menor * 1.1);
    }
}
