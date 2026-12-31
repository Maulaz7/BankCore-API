package br.com.bankcore.conta;

import java.math.BigDecimal;
import java.time.YearMonth;

/** Quanto entrou e quanto saiu da conta em um mês. */
public record ResumoMensal(YearMonth mes, BigDecimal entradas, BigDecimal saidas) {
}
