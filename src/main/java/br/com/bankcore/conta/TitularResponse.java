package br.com.bankcore.conta;

/** O que pode ser mostrado de uma conta sem revelar o saldo. */
public record TitularResponse(int numero, String titular) {

    public static TitularResponse de(ContaBancaria conta) {
        return new TitularResponse(conta.getNumero(), conta.getTitular());
    }
}
