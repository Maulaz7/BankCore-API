package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;

/** Verificações comuns às rotas de uma conta. */
public final class AcessoAConta {

    private AcessoAConta() {
    }

    public static void exigirPropria(int numero, Integer conectada) {
        if (conectada == null || numero != conectada) {
            throw new ErroDeNegocio(CodigoErro.ACESSO_NEGADO);
        }
    }

    /** Chave de idempotência enviada pelo cliente. */
    public static void validarChave(String chave) {
        if (!chave.matches("[A-Za-z0-9-]{1,64}")) {
            throw new ErroDeNegocio(CodigoErro.REQUISICAO_INVALIDA);
        }
    }
}
