package br.com.bankcore.bolsa;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

/**
 * Inventa o preço de uma ação em qualquer momento. O mesmo momento sempre dá o mesmo preço,
 * então nada precisa ser guardado e todos os servidores concordam.
 */
final class Simulador {

    /** De oscilações de quinze minutos a tendências de um ano, em dias. */
    private static final double[] PERIODOS = {0.0104, 0.083, 1, 5, 20, 90, 360};

    /** Quanto o preço costuma variar em um dia. */
    private static final double VARIACAO_DIARIA = 0.012;
    private static final double SEGUNDOS_POR_DIA = 86_400;

    private Simulador() {
    }

    static BigDecimal preco(Acao acao, Instant momento) {
        double dias = momento.getEpochSecond() / SEGUNDOS_POR_DIA;
        double soma = 0;
        for (int i = 0; i < PERIODOS.length; i++) {
            soma += Math.sqrt(PERIODOS[i]) * onda(acao.name().hashCode() * 31L + i, dias / PERIODOS[i]);
        }
        double preco = acao.getPrecoBase() * Math.exp(soma * VARIACAO_DIARIA * acao.getVolatilidade());
        return BigDecimal.valueOf(preco).setScale(2, RoundingMode.HALF_UP);
    }

    /** Liga valores sorteados, de -1 a 1, por uma curva suave. */
    private static double onda(long semente, double posicao) {
        long inicio = (long) Math.floor(posicao);
        double fracao = posicao - inicio;
        double peso = (1 - Math.cos(Math.PI * fracao)) / 2;
        return sorteio(semente, inicio) * (1 - peso) + sorteio(semente, inicio + 1) * peso;
    }

    /** Embaralha os bits (SplitMix64): entradas vizinhas dão valores sem relação entre si. */
    private static double sorteio(long semente, long indice) {
        long z = semente * 0x9E3779B97F4A7C15L + indice * 0xD1B54A32D192ED03L;
        z = (z ^ (z >>> 30)) * 0xBF58476D1CE4E5B9L;
        z = (z ^ (z >>> 27)) * 0x94D049BB133111EBL;
        z ^= z >>> 31;
        return (z >>> 11) * 0x1.0p-53 * 2 - 1;
    }
}
