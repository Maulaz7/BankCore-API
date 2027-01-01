package br.com.bankcore.milhas;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface MovimentacaoDeMilhasRepository extends JpaRepository<MovimentacaoDeMilhas, Long> {

    Page<MovimentacaoDeMilhas> findByContaNumero(int contaNumero, Pageable pagina);

    Page<MovimentacaoDeMilhas> findByContaNumeroAndTipo(int contaNumero, TipoDeMilhas tipo, Pageable pagina);

    Optional<MovimentacaoDeMilhas> findByContaNumeroAndChave(int contaNumero, String chave);

    @Query("""
            select coalesce(sum(case when m.tipo = RESGATE then 0 else m.milhas end), 0) as acumuladas,
                   coalesce(sum(case when m.tipo = RESGATE then m.milhas else 0 end), 0) as utilizadas
              from MovimentacaoDeMilhas m
             where m.contaNumero = :contaNumero and m.data >= :inicio
            """)
    Totais somarDesde(int contaNumero, Instant inicio);

    interface Totais {
        long getAcumuladas();

        long getUtilizadas();
    }
}
