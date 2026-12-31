package br.com.bankcore.cartao;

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

/** Compra ou pagamento na fatura. */
@Entity
@Table(name = "lancamento_cartao")
public class Lancamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conta_numero")
    private int contaNumero;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private TipoLancamento tipo;

    private String descricao;

    private BigDecimal valor;

    private Instant data;

    private String chave;

    /** Resumo dos dados enviados: a mesma chave não vale para outra operação. */
    private String assinatura;

    protected Lancamento() {
        // Exigido pelo JPA
    }

    Lancamento(int contaNumero, TipoLancamento tipo, String descricao, BigDecimal valor, String chave,
            String assinatura) {
        this.contaNumero = contaNumero;
        this.tipo = tipo;
        this.descricao = descricao;
        this.valor = valor;
        this.chave = chave;
        this.assinatura = assinatura;
        this.data = Instant.now().truncatedTo(ChronoUnit.MILLIS);
    }

    public Long getId() {
        return id;
    }

    public TipoLancamento getTipo() {
        return tipo;
    }

    public String getDescricao() {
        return descricao;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public Instant getData() {
        return data;
    }

    String getAssinatura() {
        return assinatura;
    }
}
