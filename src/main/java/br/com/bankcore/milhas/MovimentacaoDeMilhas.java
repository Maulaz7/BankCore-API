package br.com.bankcore.milhas;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "movimentacao_milhas")
public class MovimentacaoDeMilhas {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conta_numero")
    private int contaNumero;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private TipoDeMilhas tipo;

    private String descricao;

    /** Sempre positivo. */
    private int milhas;

    private Instant data;

    /** Código do pacote. Nulo fora dos resgates, como os dois campos abaixo. */
    private String pacote;

    /** Comprovante fictício. */
    private String codigo;

    private String chave;

    protected MovimentacaoDeMilhas() {
        // Exigido pelo JPA
    }

    private MovimentacaoDeMilhas(int contaNumero, TipoDeMilhas tipo, String descricao, int milhas) {
        this.contaNumero = contaNumero;
        this.tipo = tipo;
        this.descricao = descricao;
        this.milhas = milhas;
        this.data = Instant.now().truncatedTo(ChronoUnit.MILLIS);
    }

    static MovimentacaoDeMilhas entrada(int contaNumero, TipoDeMilhas tipo, String descricao, int milhas) {
        return new MovimentacaoDeMilhas(contaNumero, tipo, descricao, milhas);
    }

    static MovimentacaoDeMilhas resgate(int contaNumero, Pacote pacote, String codigo, String chave) {
        MovimentacaoDeMilhas resgate = new MovimentacaoDeMilhas(
                contaNumero, TipoDeMilhas.RESGATE, "Resgate: " + pacote.getDestino(), pacote.getMilhas());
        resgate.pacote = pacote.getCodigo();
        resgate.codigo = codigo;
        resgate.chave = chave;
        return resgate;
    }

    public Long getId() {
        return id;
    }

    public TipoDeMilhas getTipo() {
        return tipo;
    }

    public String getDescricao() {
        return descricao;
    }

    public int getMilhas() {
        return milhas;
    }

    public Instant getData() {
        return data;
    }

    public String getPacote() {
        return pacote;
    }

    public String getCodigo() {
        return codigo;
    }
}
