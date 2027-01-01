package br.com.bankcore.milhas;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.util.Arrays;
import java.util.Locale;

/** Pacotes de viagem fictícios. A API define o preço; textos e fotos ficam no frontend. */
public enum Pacote {
    PARIS("Paris, França", 78_000),
    SANTORINI("Santorini, Grécia", 92_000),
    NOVA_YORK("Nova York, Estados Unidos", 64_000),
    MALDIVAS("Maldivas, Oceano Índico", 145_000),
    ROMA("Roma, Itália", 70_000),
    DUBAI("Dubai, Emirados Árabes Unidos", 110_000),
    TOQUIO("Tóquio, Japão", 128_000),
    LONDRES("Londres, Inglaterra", 72_000);

    private final String destino;
    private final int milhas;

    Pacote(String destino, int milhas) {
        this.destino = destino;
        this.milhas = milhas;
    }

    public static Pacote ler(String codigo) {
        return Arrays.stream(values())
                .filter(pacote -> pacote.getCodigo().equals(codigo))
                .findFirst()
                .orElseThrow(() -> new ErroDeNegocio(CodigoErro.PACOTE_NAO_ENCONTRADO));
    }

    /** NOVA_YORK vira "nova-york", como no endereço da página. */
    public String getCodigo() {
        return name().toLowerCase(Locale.ROOT).replace('_', '-');
    }

    public String getDestino() {
        return destino;
    }

    public int getMilhas() {
        return milhas;
    }
}
