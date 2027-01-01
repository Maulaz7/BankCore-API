package br.com.bankcore.milhas;

import br.com.bankcore.conta.ContaAberta;
import br.com.bankcore.conta.ContaService;
import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Programa BankCore Travel. O saldo é a soma do histórico e nunca se mistura com o saldo em reais. */
@Service
public class MilhasService {

    /** O mesmo valor de V5__milhas.sql, que premiou as contas já abertas. */
    static final int BONUS_DE_BOAS_VINDAS = 75_000;
    private static final BigDecimal MILHAS_POR_REAL = BigDecimal.TEN;

    private final SecureRandom sorteio = new SecureRandom();
    private final MovimentacaoDeMilhasRepository movimentacoes;
    private final ContaService contas;

    MilhasService(MovimentacaoDeMilhasRepository movimentacoes, ContaService contas) {
        this.movimentacoes = movimentacoes;
        this.contas = contas;
    }

    /** Frações de milha são descartadas. */
    public static int rendimento(BigDecimal valor) {
        return valor.multiply(MILHAS_POR_REAL).setScale(0, RoundingMode.DOWN).intValueExact();
    }

    @EventListener
    @Transactional(propagation = Propagation.MANDATORY)
    public void darBoasVindas(ContaAberta conta) {
        movimentacoes.save(MovimentacaoDeMilhas.entrada(
                conta.numero(), TipoDeMilhas.BONUS, "Bônus de boas-vindas", BONUS_DE_BOAS_VINDAS));
    }

    /** Faz parte da transação da compra: as duas são gravadas juntas, ou nenhuma. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void acumular(int conta, String estabelecimento, BigDecimal valor) {
        int milhas = rendimento(valor);
        if (milhas > 0) {
            movimentacoes.save(MovimentacaoDeMilhas.entrada(
                    conta, TipoDeMilhas.COMPRA, "Compra: " + estabelecimento, milhas));
        }
    }

    /** Bloqueia a conta antes de somar o saldo, então resgates simultâneos não passam dele. */
    @Transactional
    public MovimentacaoDeMilhas resgatar(int conta, Pacote pacote, String chave) {
        contas.bloquear(conta);

        Optional<MovimentacaoDeMilhas> anterior = movimentacoes.findByContaNumeroAndChave(conta, chave);
        if (anterior.isPresent()) {
            if (!pacote.getCodigo().equals(anterior.get().getPacote())) {
                throw new ErroDeNegocio(CodigoErro.CHAVE_REUTILIZADA);
            }
            return anterior.get();
        }

        if (saldo(conta) < pacote.getMilhas()) {
            throw new ErroDeNegocio(CodigoErro.MILHAS_INSUFICIENTES);
        }
        String codigo = String.format("DEMO-%06X", sorteio.nextInt(0x1000000));
        return movimentacoes.save(MovimentacaoDeMilhas.resgate(conta, pacote, codigo, chave));
    }

    @Transactional(readOnly = true)
    public Resumo resumir(int conta, Duration periodo) {
        MovimentacaoDeMilhasRepository.Totais totais =
                movimentacoes.somarDesde(conta, Instant.now().minus(periodo));
        return new Resumo(saldo(conta), totais.getAcumuladas(), totais.getUtilizadas());
    }

    /** Mais recentes primeiro. O tipo é opcional. */
    @Transactional(readOnly = true)
    public Page<MovimentacaoDeMilhas> listar(int conta, TipoDeMilhas tipo, int pagina, int tamanho) {
        PageRequest pedido = PageRequest.of(pagina, tamanho, Sort.by(Sort.Direction.DESC, "id"));
        return tipo == null
                ? movimentacoes.findByContaNumero(conta, pedido)
                : movimentacoes.findByContaNumeroAndTipo(conta, tipo, pedido);
    }

    private long saldo(int conta) {
        MovimentacaoDeMilhasRepository.Totais totais = movimentacoes.somarDesde(conta, Instant.EPOCH);
        return totais.getAcumuladas() - totais.getUtilizadas();
    }

    /** Acumuladas e utilizadas são do período; o saldo é o atual. */
    public record Resumo(long saldo, long acumuladas, long utilizadas) {
    }
}
