package br.com.bankcore.config;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.bankcore.conta.ContaService;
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

    @Test
    void criaAsContasDeDesenvolvimento() {
        assertThat(contas.buscar(1001).getSaldo()).isEqualByComparingTo("1500");
        assertThat(contas.buscar(1002).getSaldo()).isEqualByComparingTo("500");
    }

    /** A soma por mês usa SQL próprio, que também precisa funcionar no H2. */
    @Test
    void resumeAsContasDeDesenvolvimento() {
        YearMonth atual = YearMonth.now(ZoneId.of("America/Sao_Paulo"));
        assertThat(contas.resumirPorMes(1001, atual)).hasSize(12)
                .last().satisfies(mes -> assertThat(mes.entradas()).isEqualByComparingTo("1500"));
    }
}
