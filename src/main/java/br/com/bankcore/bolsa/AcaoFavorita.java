package br.com.bankcore.bolsa;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;

@Entity
@Table(name = "acao_favorita")
class AcaoFavorita {

    @EmbeddedId
    private Id id;

    protected AcaoFavorita() {
        // Exigido pelo JPA
    }

    AcaoFavorita(Id id) {
        this.id = id;
    }

    Id getId() {
        return id;
    }

    @Embeddable
    record Id(@Column(name = "conta_numero") int contaNumero, String codigo) implements Serializable {
    }
}
