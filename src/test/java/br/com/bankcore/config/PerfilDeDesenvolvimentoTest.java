package br.com.bankcore.config;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.bankcore.bolsa.BolsaService;
import br.com.bankcore.cartao.CartaoService;
import br.com.bankcore.conta.ContaService;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/** Os demais testes usam o PostgreSQL; este garante que as migrações também servem ao H2. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:dev")
@ActiveProfiles("dev")
class PerfilDeDesenvolvimentoTest {

    @Autowired
    private ContaService contas;

    @Autowired
    private CartaoService cartoes;

    @Autowired
    private BolsaService bolsa;

    @Test
    void criaAsContasDeDesenvolvimento() {
        assertThat(contas.buscar(1001).getSaldo()).isEqualByComparingTo("1500");
        assertThat(contas.buscar(1002).getSaldo()).isEqualByComparingTo("500");
        assertThat(cartoes.exigir(1001).getFatura()).isEqualByComparingTo("472.05");
        assertThat(cartoes.buscar(1002)).isEmpty();
        assertThat(bolsa.cotar(1001, Instant.now())).filteredOn(BolsaService.Cotacao::favorita).hasSize(3);
    }

    /** A soma por mês usa SQL próprio, que também precisa funcionar no H2. */
    @Test
    void resumeAsContasDeDesenvolvimento() {
        YearMonth atual = YearMonth.now(ZoneId.of("America/Sao_Paulo"));
        assertThat(contas.resumirPorMes(1001, atual)).hasSize(12)
                .last().satisfies(mes -> assertThat(mes.entradas()).isEqualByComparingTo("1500"));
    }
}
