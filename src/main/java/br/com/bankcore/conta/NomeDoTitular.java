package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.text.Normalizer;
import java.util.regex.Pattern;

/** O nome aparece para quem vai transferir: caracteres invisíveis ou de controle poderiam enganar. */
final class NomeDoTitular {

    private static final int TAMANHO_MAXIMO = 120;
    private static final Pattern FORMATO = Pattern.compile("\\p{L}[\\p{L}\\p{M} .'’-]+");

    private NomeDoTitular() {
    }

    static String ler(String texto) {
        if (texto == null) {
            throw new ErroDeNegocio(CodigoErro.NOME_INVALIDO);
        }
        String nome = Normalizer.normalize(texto, Normalizer.Form.NFC).strip().replaceAll(" +", " ");
        if (nome.length() > TAMANHO_MAXIMO || !FORMATO.matcher(nome).matches()) {
            throw new ErroDeNegocio(CodigoErro.NOME_INVALIDO);
        }
        return nome;
    }
}
