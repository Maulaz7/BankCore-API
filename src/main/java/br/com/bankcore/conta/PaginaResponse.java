package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** A primeira página é a 0. */
public record PaginaResponse<T>(List<T> itens, int pagina, int tamanho, long total) {

    private static final int TAMANHO_MAXIMO = 100;

    public static void validar(int pagina, int tamanho) {
        if (pagina < 0 || tamanho < 1 || tamanho > TAMANHO_MAXIMO) {
            throw new ErroDeNegocio(CodigoErro.REQUISICAO_INVALIDA);
        }
    }

    public static <E, T> PaginaResponse<T> de(Page<E> pagina, Function<E, T> conversao) {
        return new PaginaResponse<>(
                pagina.map(conversao).getContent(), pagina.getNumber(), pagina.getSize(), pagina.getTotalElements());
    }
}
