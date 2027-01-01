package br.com.bankcore.cartao;

import br.com.bankcore.conta.ContaService;
import br.com.bankcore.conta.Movimentacao;
import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import br.com.bankcore.milhas.MilhasService;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Toda alteração bloqueia a conta antes de ler o cartão, então compras simultâneas não passam do limite. */
@Service
public class CartaoService {

    static final BigDecimal LIMITE_INICIAL = new BigDecimal("3000.00");
    private static final int ANOS_DE_VALIDADE = 5;

    /** Cartões de pagamento reais não começam com 9000. */
    private static final String PREFIXO = "9000";

    private final SecureRandom sorteio = new SecureRandom();
    private final CartaoRepository cartoes;
    private final LancamentoRepository lancamentos;
    private final ContaService contas;
    private final MilhasService milhas;

    CartaoService(CartaoRepository cartoes, LancamentoRepository lancamentos, ContaService contas,
            MilhasService milhas) {
        this.cartoes = cartoes;
        this.lancamentos = lancamentos;
        this.contas = contas;
        this.milhas = milhas;
    }

    @Transactional(readOnly = true)
    public Optional<Cartao> buscar(int conta) {
        return cartoes.findById(conta);
    }

    /** Pedir de novo devolve o cartão que já existe. */
    @Transactional
    public Cartao pedir(int conta) {
        contas.bloquear(conta);
        return cartoes.findById(conta).orElseGet(() -> cartoes.save(new Cartao(
                conta,
                sortearNumero(),
                LocalDate.now(ContaService.FUSO).withDayOfMonth(1).plusYears(ANOS_DE_VALIDADE),
                LIMITE_INICIAL)));
    }

    @Transactional
    public Cartao definirBloqueio(int conta, boolean bloqueado) {
        contas.bloquear(conta);
        Cartao cartao = exigir(conta);
        cartao.definirBloqueio(bloqueado);
        return cartao;
    }

    /** Também acumula milhas, na mesma transação. */
    @Transactional
    public Lancamento comprar(int conta, String estabelecimento, BigDecimal valor, String chave) {
        String nome = Estabelecimento.ler(estabelecimento);
        String assinatura = "COMPRA " + valor + " " + nome;
        contas.bloquear(conta);
        Cartao cartao = exigir(conta);

        Optional<Lancamento> anterior = lancamentos.findByContaNumeroAndChave(conta, chave);
        if (anterior.isPresent()) {
            if (!anterior.get().getAssinatura().equals(assinatura)) {
                throw new ErroDeNegocio(CodigoErro.CHAVE_REUTILIZADA);
            }
            return anterior.get();
        }

        cartao.comprar(valor);
        milhas.acumular(conta, nome, valor);
        return lancamentos.save(new Lancamento(conta, TipoLancamento.COMPRA, nome, valor, chave, assinatura));
    }

    /** Paga com o saldo da conta. Devolve a saída registrada no extrato. */
    @Transactional
    public Movimentacao pagarFatura(int conta, BigDecimal valor, String chave) {
        return contas.pagarFatura(conta, valor, chave, () -> {
            Cartao cartao = exigir(conta);
            if (lancamentos.findByContaNumeroAndChave(conta, chave).isPresent()) {
                throw new ErroDeNegocio(CodigoErro.CHAVE_REUTILIZADA);
            }
            cartao.pagar(valor);
            lancamentos.save(new Lancamento(
                    conta, TipoLancamento.PAGAMENTO, "Pagamento da fatura", valor, chave, "PAGAMENTO " + valor));
        });
    }

    /** Mais recentes primeiro. */
    @Transactional(readOnly = true)
    public Page<Lancamento> listarLancamentos(int conta, int pagina, int tamanho) {
        return lancamentos.findByContaNumero(
                conta, PageRequest.of(pagina, tamanho, Sort.by(Sort.Direction.DESC, "id")));
    }

    @Transactional(readOnly = true)
    public Cartao exigir(int conta) {
        return cartoes.findById(conta).orElseThrow(() -> new ErroDeNegocio(CodigoErro.CARTAO_NAO_ENCONTRADO));
    }

    private String sortearNumero() {
        String numero;
        do {
            numero = PREFIXO + String.format("%012d", sorteio.nextLong(1_000_000_000_000L));
        } while (cartoes.existsByNumero(numero));
        return numero;
    }
}
