package br.com.bankcore.cartao;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.text.Normalizer;
import java.util.regex.Pattern;

/** Nome que aparece na fatura. */
final class Estabelecimento {

    private static final int TAMANHO_MAXIMO = 60;
    private static final Pattern FORMATO = Pattern.compile("[\\p{L}\\p{N}][\\p{L}\\p{M}\\p{N} .,'’&/*+-]+");

    private Estabelecimento() {
    }

    static String ler(String texto) {
        if (texto == null) {
            throw new ErroDeNegocio(CodigoErro.ESTABELECIMENTO_INVALIDO);
        }
        String nome = Normalizer.normalize(texto, Normalizer.Form.NFC).strip().replaceAll(" +", " ");
        if (nome.length() > TAMANHO_MAXIMO || !FORMATO.matcher(nome).matches()) {
            throw new ErroDeNegocio(CodigoErro.ESTABELECIMENTO_INVALIDO);
        }
        return nome;
    }
}
