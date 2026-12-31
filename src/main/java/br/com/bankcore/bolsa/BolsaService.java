package br.com.bankcore.bolsa;

import br.com.bankcore.conta.ContaService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Só acompanhamento: não há compra nem venda. */
@Service
public class BolsaService {

    private static final int INTERVALOS = 60;
    private static final BigDecimal CEM = new BigDecimal(100);

    private final AcaoFavoritaRepository favoritas;
    private final ContaService contas;

    BolsaService(AcaoFavoritaRepository favoritas, ContaService contas) {
        this.favoritas = favoritas;
        this.contas = contas;
    }

    @Transactional(readOnly = true)
    public List<Cotacao> cotar(int conta, Instant momento) {
        Set<String> codigos = favoritas.findByIdContaNumero(conta).stream()
                .map(favorita -> favorita.getId().codigo())
                .collect(Collectors.toSet());
        Instant abertura = Periodo.DIA.inicio(momento);

        return Arrays.stream(Acao.values()).map(acao -> {
            BigDecimal preco = Simulador.preco(acao, momento);
            BigDecimal inicial = Simulador.preco(acao, abertura);
            BigDecimal variacao = preco.subtract(inicial).multiply(CEM).divide(inicial, 2, RoundingMode.HALF_UP);
            return new Cotacao(acao, preco, variacao, codigos.contains(acao.name()));
        }).toList();
    }

    /** Do início do período até o momento, em intervalos iguais. */
    public List<Ponto> historico(Acao acao, Periodo periodo, Instant momento) {
        Instant inicio = periodo.inicio(momento);
        Duration total = Duration.between(inicio, momento);
        return IntStream.rangeClosed(0, INTERVALOS)
                .mapToObj(i -> inicio.plus(total.multipliedBy(i).dividedBy(INTERVALOS)))
                .map(data -> new Ponto(data, Simulador.preco(acao, data)))
                .toList();
    }

    @Transactional
    public void favoritar(int conta, Acao acao) {
        // Dois pedidos iguais ao mesmo tempo não tentam incluir a mesma linha
        contas.bloquear(conta);
        AcaoFavorita.Id id = new AcaoFavorita.Id(conta, acao.name());
        if (!favoritas.existsById(id)) {
            favoritas.save(new AcaoFavorita(id));
        }
    }

    @Transactional
    public void desfavoritar(int conta, Acao acao) {
        contas.bloquear(conta);
        favoritas.deleteById(new AcaoFavorita.Id(conta, acao.name()));
    }

    /** A variação é percentual, desde a meia-noite de Brasília. */
    public record Cotacao(Acao acao, BigDecimal preco, BigDecimal variacao, boolean favorita) {
    }

    public record Ponto(Instant data, BigDecimal preco) {
    }
}
