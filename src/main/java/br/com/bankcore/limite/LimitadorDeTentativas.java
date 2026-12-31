package br.com.bankcore.limite;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limita tentativas por chave dentro de uma janela de tempo.
 * Fica na memória desta instância: com mais de um servidor, troque por um armazenamento comum.
 */
public class LimitadorDeTentativas {

    private static final int LIMPAR_A_PARTIR_DE = 10_000;

    private final int maximo;
    private final long janelaEmNanos;
    private final Map<String, Janela> janelas = new ConcurrentHashMap<>();

    public LimitadorDeTentativas(int maximo, Duration janela) {
        this.maximo = maximo;
        this.janelaEmNanos = janela.toNanos();
    }

    /** Conta a tentativa e informa se ela pode prosseguir. */
    public boolean permitir(String chave) {
        long agora = System.nanoTime();
        if (janelas.size() > LIMPAR_A_PARTIR_DE) {
            janelas.values().removeIf(janela -> expirou(janela, agora));
        }
        Janela atual = janelas.compute(chave, (ignorada, janela) ->
                janela == null || expirou(janela, agora)
                        ? new Janela(agora, 1)
                        : new Janela(janela.inicio(), Math.min(janela.tentativas() + 1, maximo + 1)));
        return atual.tentativas() <= maximo;
    }

    /** Desconta uma tentativa que não deve contar, sem renovar a janela. */
    public void devolver(String chave) {
        janelas.computeIfPresent(chave, (ignorada, janela) ->
                janela.tentativas() <= 1 ? null : new Janela(janela.inicio(), janela.tentativas() - 1));
    }

    public void limpar(String chave) {
        janelas.remove(chave);
    }

    private boolean expirou(Janela janela, long agora) {
        return agora - janela.inicio() >= janelaEmNanos;
    }

    private record Janela(long inicio, int tentativas) {
    }
}
