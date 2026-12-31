package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.math.BigDecimal;
import java.util.regex.Pattern;

/** Na API, valores trafegam como texto decimal ("1500.00"), nunca como número. */
public final class Dinheiro {

    /** Sem notação científica: "1e999999999" esgotaria a memória ao ser ajustado para centavos. */
    private static final Pattern FORMATO = Pattern.compile("[0-9]{1,12}(\\.[0-9]{1,2})?");

    private Dinheiro() {
    }

    public static BigDecimal ler(String texto) {
        if (texto == null || !FORMATO.matcher(texto).matches()) {
            throw new ErroDeNegocio(CodigoErro.VALOR_INVALIDO);
        }
        return new BigDecimal(texto).setScale(2);
    }

    public static String escrever(BigDecimal valor) {
        return valor.setScale(2).toPlainString();
    }
}
