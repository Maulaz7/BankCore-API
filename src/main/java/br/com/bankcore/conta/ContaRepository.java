package br.com.bankcore.conta;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface ContaRepository extends JpaRepository<ContaBancaria, Integer> {

    @Query("select c.versaoDaSenha from ContaBancaria c where c.numero = :numero")
    Optional<Integer> buscarVersaoDaSenha(int numero);

    /** Bloqueia a conta até o fim da transação: operações simultâneas esperam a vez. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ContaBancaria c where c.numero = :numero")
    Optional<ContaBancaria> buscarParaAtualizar(int numero);
}
