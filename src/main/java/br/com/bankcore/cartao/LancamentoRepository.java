package br.com.bankcore.cartao;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

interface LancamentoRepository extends JpaRepository<Lancamento, Long> {

    Page<Lancamento> findByContaNumero(int contaNumero, Pageable pagina);

    Optional<Lancamento> findByContaNumeroAndChave(int contaNumero, String chave);
}
