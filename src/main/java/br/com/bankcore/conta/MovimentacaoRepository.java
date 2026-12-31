package br.com.bankcore.conta;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface MovimentacaoRepository extends JpaRepository<Movimentacao, Long> {

    Page<Movimentacao> findByContaNumero(int contaNumero, Pageable pagina);

    Page<Movimentacao> findByContaNumeroAndTipo(int contaNumero, TipoMovimentacao tipo, Pageable pagina);

    /** Soma por mês e tipo, de inicio (inclusive) a fim (exclusive). Meses no fuso de {@link ContaService#FUSO}. */
    @Query(nativeQuery = true, value = """
            select extract(year from data at time zone 'America/Sao_Paulo') as ano,
                   extract(month from data at time zone 'America/Sao_Paulo') as mes,
                   tipo,
                   sum(valor) as total
              from movimentacao
             where conta_numero = :contaNumero and data >= :inicio and data < :fim
             group by extract(year from data at time zone 'America/Sao_Paulo'),
                      extract(month from data at time zone 'America/Sao_Paulo'),
                      tipo
            """)
    List<TotalPorTipo> somarPorMes(int contaNumero, Instant inicio, Instant fim);

    interface TotalPorTipo {
        int getAno();

        int getMes();

        String getTipo();

        BigDecimal getTotal();
    }
}
