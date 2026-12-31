package br.com.bankcore.conta;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class ResumoMensalTest {

    private static final YearMonth MARCO = YearMonth.of(2026, 3);

    @Autowired
    private ContaRepository contas;

    @Autowired
    private ContaService service;

    @Autowired
    private JdbcTemplate banco;

    @Test
    void somaPorMesNoHorarioDeBrasilia() {
        contas.save(new ContaBancaria("Ana", 7001, "hash"));
        contas.save(new ContaBancaria("Bia", 7002, "hash"));
        // Já é março em UTC, mas ainda fevereiro em Brasília
        registrar(7001, "DEPOSITO", "10.00", "2026-03-01T02:59:59Z");
        registrar(7001, "DEPOSITO", "20.00", "2026-03-01T03:00:00Z");
        registrar(7001, "TRANSFERENCIA_RECEBIDA", "0.55", "2026-03-15T12:00:00Z");
        registrar(7001, "SAQUE", "5.00", "2026-03-16T12:00:00Z");
        registrar(7001, "TRANSFERENCIA_ENVIADA", "2.25", "2026-04-01T02:59:59Z");
        // Fora do período ou de outra conta
        registrar(7001, "DEPOSITO", "900.00", "2025-04-01T02:59:59Z");
        registrar(7001, "DEPOSITO", "900.00", "2026-04-01T03:00:00Z");
        registrar(7002, "DEPOSITO", "900.00", "2026-03-15T12:00:00Z");

        List<ResumoMensal> meses = service.resumirPorMes(7001, MARCO);

        assertThat(meses).extracting(ResumoMensal::mes)
                .hasSize(12).startsWith(YearMonth.of(2025, 4)).endsWith(MARCO);
        conferir(meses.get(0), "0", "0");
        conferir(meses.get(10), "10.00", "0");
        conferir(meses.get(11), "20.55", "7.25");
    }

    private void registrar(int conta, String tipo, String valor, String data) {
        banco.update("insert into movimentacao (conta_numero, tipo, valor, data) values (?, ?, ?, ?)",
                conta, tipo, new BigDecimal(valor), OffsetDateTime.parse(data));
    }

    private static void conferir(ResumoMensal mes, String entradas, String saidas) {
        assertThat(mes.entradas()).isEqualByComparingTo(entradas);
        assertThat(mes.saidas()).isEqualByComparingTo(saidas);
    }
}
