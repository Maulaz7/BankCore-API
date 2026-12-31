package br.com.bankcore.bolsa;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface AcaoFavoritaRepository extends JpaRepository<AcaoFavorita, AcaoFavorita.Id> {

    List<AcaoFavorita> findByIdContaNumero(int contaNumero);
}
