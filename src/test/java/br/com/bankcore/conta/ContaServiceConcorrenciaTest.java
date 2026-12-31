package br.com.bankcore.conta;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.bankcore.erro.ErroDeNegocio;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.function.IntFunction;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class ContaServiceConcorrenciaTest {

    private static final int SIMULTANEAS = 20;
    private static int proximaConta = 1;

    @Autowired
    private ContaService service;

    @Autowired
    private ContaRepository contas;

    private int a;
    private int b;

    @BeforeEach
    void abrirContas() {
        a = proximaConta++;
        b = proximaConta++;
        contas.save(new ContaBancaria("Ana", a, "hash"));
        contas.save(new ContaBancaria("Bia", b, "hash"));
        service.depositar(a, new BigDecimal("100.00"), "inicial");
        service.depositar(b, new BigDecimal("100.00"), "inicial");
    }

    @Test
    void saquesSimultaneosNaoPassamDoSaldo() throws Exception {
        List<Object> resultados = executar(i -> () -> service.sacar(a, new BigDecimal("10.00"), "saque-" + i));

        assertThat(resultados).filteredOn(Movimentacao.class::isInstance).hasSize(10);
        assertThat(resultados).filteredOn(ErroDeNegocio.class::isInstance).hasSize(10);
        assertThat(saldo(a)).isEqualByComparingTo("0");
    }

    @Test
    void aMesmaChaveExecutaUmaSoVez() throws Exception {
        List<Object> resultados = executar(i -> () -> service.depositar(a, new BigDecimal("10.00"), "repetida"));

        assertThat(resultados).allSatisfy(r -> assertThat(r).isInstanceOf(Movimentacao.class));
        assertThat(resultados).extracting(r -> ((Movimentacao) r).getId()).containsOnly(
                ((Movimentacao) resultados.getFirst()).getId());
        assertThat(saldo(a)).isEqualByComparingTo("110");
    }

    @Test
    void transferenciasCruzadasNaoTravamNemPerdemDinheiro() throws Exception {
        List<Object> resultados = executar(i -> () -> i % 2 == 0
                ? service.transferir(a, b, new BigDecimal("1.00"), "ida-" + i)
                : service.transferir(b, a, new BigDecimal("1.00"), "volta-" + i));

        assertThat(resultados).allSatisfy(r -> assertThat(r).isInstanceOf(Movimentacao.class));
        assertThat(saldo(a)).isEqualByComparingTo("100");
        assertThat(saldo(b)).isEqualByComparingTo("100");
    }

    private BigDecimal saldo(int numero) {
        return service.buscar(numero).getSaldo();
    }

    /** Dispara todas ao mesmo tempo. Cada resultado é o retorno ou a exceção. */
    private static List<Object> executar(IntFunction<Callable<Object>> tarefa) throws Exception {
        CountDownLatch largada = new CountDownLatch(1);
        try (ExecutorService executor = Executors.newFixedThreadPool(SIMULTANEAS)) {
            List<Future<Object>> futuros = new ArrayList<>();
            for (int i = 0; i < SIMULTANEAS; i++) {
                Callable<Object> acao = tarefa.apply(i);
                futuros.add(executor.submit(() -> {
                    largada.await();
                    try {
                        return acao.call();
                    } catch (Exception erro) {
                        return erro;
                    }
                }));
            }
            largada.countDown();

            List<Object> resultados = new ArrayList<>();
            for (Future<Object> futuro : futuros) {
                resultados.add(futuro.get(30, TimeUnit.SECONDS));
            }
            return resultados;
        }
    }
}
