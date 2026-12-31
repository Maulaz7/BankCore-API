package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "conta")
public class ContaBancaria {

    @Id
    private int numero;

    private String titular;

    private BigDecimal saldo;

    @Column(name = "senha_hash")
    private String senhaHash;

    /** Aumenta a cada troca de senha e invalida as sessões abertas com a anterior. */
    @Column(name = "versao_da_senha")
    private int versaoDaSenha;

    protected ContaBancaria() {
        // Exigido pelo JPA
    }

    public ContaBancaria(String titular, int numero, String senhaHash) {
        if (titular == null || titular.isBlank()) {
            throw new IllegalArgumentException("Nome do titular inválido.");
        }

        if (numero <= 0) {
            throw new IllegalArgumentException("Número da conta inválido.");
        }

        if (senhaHash == null || senhaHash.isBlank()) {
            throw new IllegalArgumentException("Senha inválida.");
        }

        this.titular = titular;
        this.numero = numero;
        this.senhaHash = senhaHash;
        this.saldo = new BigDecimal("0.00");
    }

    public String getTitular() {
        return titular;
    }

    public int getNumero() {
        return numero;
    }

    public BigDecimal getSaldo() {
        return saldo;
    }

    public String getSenhaHash() {
        return senhaHash;
    }

    public int getVersaoDaSenha() {
        return versaoDaSenha;
    }

    void trocarSenha(String novoHash) {
        senhaHash = novoHash;
        versaoDaSenha++;
    }

    public Movimentacao depositar(BigDecimal valor) {
        validarValor(valor);
        return creditar(TipoMovimentacao.DEPOSITO, valor);
    }

    public Movimentacao sacar(BigDecimal valor) {
        validarValor(valor);
        validarSaldo(valor);
        return debitar(TipoMovimentacao.SAQUE, valor);
    }

    public Movimentacao pagarFatura(BigDecimal valor) {
        validarValor(valor);
        validarSaldo(valor);
        return debitar(TipoMovimentacao.PAGAMENTO_FATURA, valor);
    }

    public Transferencia transferir(ContaBancaria destino, BigDecimal valor) {
        if (destino == null) {
            throw new ErroDeNegocio(CodigoErro.CONTA_NAO_ENCONTRADA);
        }

        if (destino.numero == this.numero) {
            throw new ErroDeNegocio(CodigoErro.MESMA_CONTA);
        }

        validarValor(valor);
        validarSaldo(valor);

        // Primeiro validamos tudo. Agora realizamos as duas operações.
        Movimentacao enviada = debitar(TipoMovimentacao.TRANSFERENCIA_ENVIADA, valor);
        Movimentacao recebida = destino.creditar(TipoMovimentacao.TRANSFERENCIA_RECEBIDA, valor);
        return new Transferencia(enviada, recebida);
    }

    private Movimentacao creditar(TipoMovimentacao tipo, BigDecimal valor) {
        saldo = saldo.add(valor);
        return new Movimentacao(numero, tipo, valor);
    }

    private Movimentacao debitar(TipoMovimentacao tipo, BigDecimal valor) {
        saldo = saldo.subtract(valor);
        return new Movimentacao(numero, tipo, valor);
    }

    private void validarSaldo(BigDecimal valor) {
        if (valor.compareTo(saldo) > 0) {
            throw new ErroDeNegocio(CodigoErro.SALDO_INSUFICIENTE);
        }
    }

    private static void validarValor(BigDecimal valor) {
        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0 || valor.scale() > 2) {
            throw new ErroDeNegocio(CodigoErro.VALOR_INVALIDO);
        }
    }

    /** Os dois lados de uma transferência. */
    public record Transferencia(Movimentacao enviada, Movimentacao recebida) {
    }
}
