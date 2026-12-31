package br.com.bankcore.conta;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.math.BigDecimal;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class ContaBancariaTest {

    private final ContaBancaria conta = new ContaBancaria("Ana", 1, "hash");
    private final ContaBancaria outra = new ContaBancaria("Bia", 2, "hash");

    @BeforeEach
    void depositarSaldoInicial() {
        conta.depositar(valor("100.00"));
    }

    @Test
    void sacaAteOSaldoTotal() {
        Movimentacao saque = conta.sacar(valor("100.00"));

        assertThat(conta.getSaldo()).isEqualByComparingTo("0");
        assertThat(saque.getTipo()).isEqualTo(TipoMovimentacao.SAQUE);
    }

    @Test
    void recusaSaqueAcimaDoSaldo() {
        assertErro(CodigoErro.SALDO_INSUFICIENTE, () -> conta.sacar(valor("100.01")));
        assertThat(conta.getSaldo()).isEqualByComparingTo("100");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"0", "-1", "0.001"})
    void recusaValorInvalidoEmTodasAsOperacoes(BigDecimal invalido) {
        assertErro(CodigoErro.VALOR_INVALIDO, () -> conta.depositar(invalido));
        assertErro(CodigoErro.VALOR_INVALIDO, () -> conta.sacar(invalido));
        assertErro(CodigoErro.VALOR_INVALIDO, () -> conta.transferir(outra, invalido));
        assertThat(conta.getSaldo()).isEqualByComparingTo("100");
    }

    @Test
    void transfereERegistraOsDoisLados() {
        ContaBancaria.Transferencia transferencia = conta.transferir(outra, valor("30.00"));

        assertThat(conta.getSaldo()).isEqualByComparingTo("70");
        assertThat(outra.getSaldo()).isEqualByComparingTo("30");
        assertThat(transferencia.enviada().getContaNumero()).isEqualTo(1);
        assertThat(transferencia.recebida().getContaNumero()).isEqualTo(2);
    }

    @Test
    void recusaTransferenciaParaAMesmaConta() {
        assertErro(CodigoErro.MESMA_CONTA, () -> conta.transferir(conta, valor("1.00")));
    }

    @Test
    void validaOsDadosDeAbertura() {
        assertThatIllegalArgumentException().isThrownBy(() -> new ContaBancaria(" ", 1, "hash"));
        assertThatIllegalArgumentException().isThrownBy(() -> new ContaBancaria("Ana", 0, "hash"));
        assertThatIllegalArgumentException().isThrownBy(() -> new ContaBancaria("Ana", 1, ""));
    }

    private static BigDecimal valor(String texto) {
        return new BigDecimal(texto);
    }

    private static void assertErro(CodigoErro codigo, ThrowingCallable acao) {
        assertThatExceptionOfType(ErroDeNegocio.class)
                .isThrownBy(acao)
                .extracting(ErroDeNegocio::getCodigo)
                .isEqualTo(codigo);
    }
}
