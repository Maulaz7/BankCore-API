package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/** Regras para senhas novas. As antigas continuam valendo até serem trocadas. */
public final class PoliticaDeSenha {

    private static final int TAMANHO_MINIMO = 8;

    /** O BCrypt ignora o que passa deste limite: sem a checagem, aceitaria texto a mais no fim da senha. */
    private static final int MAXIMO_EM_BYTES = 72;

    private static final Set<String> COMUNS = carregarComuns();

    private PoliticaDeSenha() {
    }

    static void validar(String senha) {
        if (senha == null || senha.codePointCount(0, senha.length()) < TAMANHO_MINIMO) {
            throw new ErroDeNegocio(CodigoErro.SENHA_CURTA);
        }
        if (excedeOLimite(senha)) {
            throw new ErroDeNegocio(CodigoErro.SENHA_LONGA);
        }
        boolean repeteUmCaractere = senha.codePoints().distinct().count() == 1;
        if (repeteUmCaractere || COMUNS.contains(senha.toLowerCase(Locale.ROOT))) {
            throw new ErroDeNegocio(CodigoErro.SENHA_COMUM);
        }
    }

    public static boolean excedeOLimite(String senha) {
        return senha.getBytes(StandardCharsets.UTF_8).length > MAXIMO_EM_BYTES;
    }

    private static Set<String> carregarComuns() {
        try (InputStream arquivo = PoliticaDeSenha.class.getResourceAsStream("/senhas-comuns.txt")) {
            return new String(arquivo.readAllBytes(), StandardCharsets.UTF_8).lines()
                    .filter(linha -> !linha.isBlank() && !linha.startsWith("#"))
                    .collect(Collectors.toUnmodifiableSet());
        } catch (IOException erro) {
            throw new UncheckedIOException(erro);
        }
    }
}
