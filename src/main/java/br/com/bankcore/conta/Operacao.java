package br.com.bankcore.conta;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.io.Serializable;

/** Operação já concluída, usada para reconhecer requisições repetidas. */
@Entity
@Table(name = "operacao")
class Operacao {

    @EmbeddedId
    private Id id;

    /** Resumo dos dados enviados: a mesma chave não vale para outra operação. */
    private String assinatura;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "movimentacao_id")
    private Movimentacao movimentacao;

    protected Operacao() {
        // Exigido pelo JPA
    }

    Operacao(Id id, String assinatura, Movimentacao movimentacao) {
        this.id = id;
        this.assinatura = assinatura;
        this.movimentacao = movimentacao;
    }

    String getAssinatura() {
        return assinatura;
    }

    Movimentacao getMovimentacao() {
        return movimentacao;
    }

    @Embeddable
    record Id(@Column(name = "conta_numero") int contaNumero, String chave) implements Serializable {
    }
}
