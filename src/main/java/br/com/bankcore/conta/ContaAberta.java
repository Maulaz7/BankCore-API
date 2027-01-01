package br.com.bankcore.conta;

/** Publicado dentro da transação que abre a conta: se um ouvinte falhar, a conta não é aberta. */
public record ContaAberta(int numero) {
}
