package br.com.bankcore.cartao;

import org.springframework.data.jpa.repository.JpaRepository;

interface CartaoRepository extends JpaRepository<Cartao, Integer> {

    boolean existsByNumero(String numero);
}
