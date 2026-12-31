package br.com.bankcore.conta;

import java.time.Instant;

public record MovimentacaoResponse(String id, TipoMovimentacao tipo, String descricao, String valor, Instant data) {

    public static MovimentacaoResponse de(Movimentacao m) {
        return new MovimentacaoResponse(
                m.getId().toString(), m.getTipo(), m.getDescricao(), Dinheiro.escrever(m.getValor()), m.getData());
    }
}
