package br.com.bankcore.conta;

import org.springframework.data.jpa.repository.JpaRepository;

interface OperacaoRepository extends JpaRepository<Operacao, Operacao.Id> {
}
