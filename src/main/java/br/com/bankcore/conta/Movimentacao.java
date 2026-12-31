package br.com.bankcore.conta;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "movimentacao")
public class Movimentacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conta_numero")
    private int contaNumero;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private TipoMovimentacao tipo;

    private BigDecimal valor;

    /** Instant identifica o momento exato, sem depender do fuso do servidor. */
    private Instant data;

    protected Movimentacao() {
        // Exigido pelo JPA
    }

    Movimentacao(int contaNumero, TipoMovimentacao tipo, BigDecimal valor) {
        this.contaNumero = contaNumero;
        this.tipo = tipo;
        this.valor = valor;
        this.data = Instant.now().truncatedTo(ChronoUnit.MILLIS);
    }

    public Long getId() {
        return id;
    }

    public int getContaNumero() {
        return contaNumero;
    }

    public TipoMovimentacao getTipo() {
        return tipo;
    }

    public String getDescricao() {
        return tipo.getDescricao();
    }

    public BigDecimal getValor() {
        return valor;
    }

    public Instant getData() {
        return data;
    }
}
