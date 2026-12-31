package br.com.bankcore.conta;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

interface MovimentacaoRepository extends JpaRepository<Movimentacao, Long> {

    Page<Movimentacao> findByContaNumero(int contaNumero, Pageable pagina);

    Page<Movimentacao> findByContaNumeroAndTipo(int contaNumero, TipoMovimentacao tipo, Pageable pagina);
}
