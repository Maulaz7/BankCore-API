package br.com.bankcore.cartao;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Cartão fictício de uma conta. Não há código de segurança: nem um cartão real pode guardá-lo. */
@Entity
@Table(name = "cartao")
public class Cartao {

    @Id
    @Column(name = "conta_numero")
    private int contaNumero;

    private String numero;

    /** Primeiro dia do mês de vencimento. */
    private LocalDate validade;

    private BigDecimal limite;

    /** Quanto falta pagar. */
    private BigDecimal fatura;

    private boolean bloqueado;

    protected Cartao() {
        // Exigido pelo JPA
    }

    Cartao(int contaNumero, String numero, LocalDate validade, BigDecimal limite) {
        this.contaNumero = contaNumero;
        this.numero = numero;
        this.validade = validade;
        this.limite = limite;
        this.fatura = new BigDecimal("0.00");
    }

    void comprar(BigDecimal valor) {
        validarValor(valor);
        if (bloqueado) {
            throw new ErroDeNegocio(CodigoErro.CARTAO_BLOQUEADO);
        }
        if (valor.compareTo(getDisponivel()) > 0) {
            throw new ErroDeNegocio(CodigoErro.LIMITE_INSUFICIENTE);
        }
        fatura = fatura.add(valor);
    }

    /** Vale também para o cartão bloqueado. */
    void pagar(BigDecimal valor) {
        validarValor(valor);
        if (valor.compareTo(fatura) > 0) {
            throw new ErroDeNegocio(CodigoErro.PAGAMENTO_ACIMA_DA_FATURA);
        }
        fatura = fatura.subtract(valor);
    }

    void definirBloqueio(boolean bloqueado) {
        this.bloqueado = bloqueado;
    }

    public String getNumero() {
        return numero;
    }

    public LocalDate getValidade() {
        return validade;
    }

    public BigDecimal getLimite() {
        return limite;
    }

    public BigDecimal getFatura() {
        return fatura;
    }

    public BigDecimal getDisponivel() {
        return limite.subtract(fatura);
    }

    public boolean isBloqueado() {
        return bloqueado;
    }

    private static void validarValor(BigDecimal valor) {
        if (valor == null || valor.signum() <= 0 || valor.scale() > 2) {
            throw new ErroDeNegocio(CodigoErro.VALOR_INVALIDO);
        }
    }
}
