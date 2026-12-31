package br.com.bankcore.config;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.bankcore.conta.ContaService;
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
}
