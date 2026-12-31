package br.com.bankcore.conta;

public enum TipoMovimentacao {
    DEPOSITO("Depósito", true),
    SAQUE("Saque", false),
    TRANSFERENCIA_ENVIADA("Transferência enviada", false),
    TRANSFERENCIA_RECEBIDA("Transferência recebida", true),
    PAGAMENTO_FATURA("Pagamento da fatura", false);

    private final String descricao;
    private final boolean entrada;

    TipoMovimentacao(String descricao, boolean entrada) {
        this.descricao = descricao;
        this.entrada = entrada;
    }

    public String getDescricao() {
        return descricao;
    }

    /** Se aumenta o saldo da conta. */
    public boolean isEntrada() {
        return entrada;
    }
}
