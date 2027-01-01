package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContaService {

    /** Oito dígitos. Sorteado: um número sequencial revelaria quantos clientes existem. */
    private static final int PRIMEIRO_NUMERO = 10_000_000;
    private static final int LIMITE_DO_NUMERO = 100_000_000;

    /** Define quando um mês começa, onde quer que o servidor esteja. */
    public static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final int MESES_DO_RESUMO = 12;

    private final SecureRandom sorteio = new SecureRandom();
    private final ContaRepository contas;
    private final MovimentacaoRepository movimentacoes;
    private final OperacaoRepository operacoes;
    private final PasswordEncoder senhas;
    private final EntityManager entidades;
    private final ApplicationEventPublisher eventos;

    ContaService(ContaRepository contas, MovimentacaoRepository movimentacoes, OperacaoRepository operacoes,
            PasswordEncoder senhas, EntityManager entidades, ApplicationEventPublisher eventos) {
        this.contas = contas;
        this.movimentacoes = movimentacoes;
        this.operacoes = operacoes;
        this.senhas = senhas;
        this.entidades = entidades;
        this.eventos = eventos;
    }

    /** Abre uma conta sem saldo, com um número novo. */
    @Transactional
    public ContaBancaria abrir(String titular, String senha) {
        String nome = NomeDoTitular.ler(titular);
        PoliticaDeSenha.validar(senha);

        int numero;
        do {
            numero = sorteio.nextInt(PRIMEIRO_NUMERO, LIMITE_DO_NUMERO);
        } while (contas.existsById(numero));

        ContaBancaria conta = new ContaBancaria(nome, numero, senhas.encode(senha));
        // Não use save: se outra requisição criar o mesmo número, ele sobrescreveria a conta dela
        entidades.persist(conta);
        // Os ouvintes já podem gravar dados ligados à conta
        entidades.flush();
        eventos.publishEvent(new ContaAberta(numero));
        return conta;
    }

    /** Devolve a nova versão da senha. */
    @Transactional
    public int trocarSenha(int numero, String atual, String nova) {
        ContaBancaria conta = bloquear(numero);
        if (atual == null || PoliticaDeSenha.excedeOLimite(atual) || !senhas.matches(atual, conta.getSenhaHash())) {
            throw new ErroDeNegocio(CodigoErro.SENHA_ATUAL_INCORRETA);
        }
        PoliticaDeSenha.validar(nova);
        conta.trocarSenha(senhas.encode(nova));
        return conta.getVersaoDaSenha();
    }

    /** Vazio se a conta não existe. */
    @Transactional(readOnly = true)
    public Optional<Integer> versaoDaSenha(int numero) {
        return contas.buscarVersaoDaSenha(numero);
    }

    @Transactional(readOnly = true)
    public ContaBancaria buscar(int numero) {
        return contas.findById(numero).orElseThrow(ContaService::contaNaoEncontrada);
    }

    /** Mais recentes primeiro. O tipo é opcional. */
    @Transactional(readOnly = true)
    public Page<Movimentacao> listarMovimentacoes(int numero, TipoMovimentacao tipo, int pagina, int tamanho) {
        PageRequest pedido = PageRequest.of(pagina, tamanho, Sort.by(Sort.Direction.DESC, "id"));
        return tipo == null
                ? movimentacoes.findByContaNumero(numero, pedido)
                : movimentacoes.findByContaNumeroAndTipo(numero, tipo, pedido);
    }

    /** Doze meses, do mais antigo até o informado. Meses sem movimentação vêm zerados. */
    @Transactional(readOnly = true)
    public List<ResumoMensal> resumirPorMes(int numero, YearMonth ultimo) {
        YearMonth primeiro = ultimo.minusMonths(MESES_DO_RESUMO - 1);
        List<MovimentacaoRepository.TotalPorTipo> totais = movimentacoes.somarPorMes(
                numero,
                primeiro.atDay(1).atStartOfDay(FUSO).toInstant(),
                ultimo.plusMonths(1).atDay(1).atStartOfDay(FUSO).toInstant());

        List<ResumoMensal> meses = new ArrayList<>();
        for (YearMonth mes = primeiro; !mes.isAfter(ultimo); mes = mes.plusMonths(1)) {
            BigDecimal entradas = BigDecimal.ZERO;
            BigDecimal saidas = BigDecimal.ZERO;
            for (MovimentacaoRepository.TotalPorTipo total : totais) {
                if (!mes.equals(YearMonth.of(total.getAno(), total.getMes()))) {
                    continue;
                }
                if (TipoMovimentacao.valueOf(total.getTipo()).isEntrada()) {
                    entradas = entradas.add(total.getTotal());
                } else {
                    saidas = saidas.add(total.getTotal());
                }
            }
            meses.add(new ResumoMensal(mes, entradas, saidas));
        }
        return meses;
    }

    @Transactional
    public Movimentacao depositar(int numero, BigDecimal valor, String chave) {
        ContaBancaria conta = bloquear(numero);
        return executarUmaVez(numero, chave, "DEPOSITO " + valor, () -> conta.depositar(valor));
    }

    @Transactional
    public Movimentacao sacar(int numero, BigDecimal valor, String chave) {
        ContaBancaria conta = bloquear(numero);
        return executarUmaVez(numero, chave, "SAQUE " + valor, () -> conta.sacar(valor));
    }

    /** Se a chave for nova, `quitar` abate o valor da fatura na mesma transação. */
    @Transactional
    public Movimentacao pagarFatura(int numero, BigDecimal valor, String chave, Runnable quitar) {
        ContaBancaria conta = bloquear(numero);
        return executarUmaVez(numero, chave, "PAGAMENTO_FATURA " + valor, () -> {
            quitar.run();
            return conta.pagarFatura(valor);
        });
    }

    /** Devolve a movimentação da conta de origem. */
    @Transactional
    public Movimentacao transferir(int origem, int destino, BigDecimal valor, String chave) {
        if (origem == destino) {
            throw new ErroDeNegocio(CodigoErro.MESMA_CONTA);
        }

        // Sempre na mesma ordem: transferências cruzadas não travam uma à outra
        ContaBancaria menor = bloquear(Math.min(origem, destino));
        ContaBancaria maior = bloquear(Math.max(origem, destino));
        ContaBancaria contaOrigem = origem < destino ? menor : maior;
        ContaBancaria contaDestino = origem < destino ? maior : menor;

        return executarUmaVez(origem, chave, "TRANSFERENCIA " + destino + " " + valor, () -> {
            ContaBancaria.Transferencia transferencia = contaOrigem.transferir(contaDestino, valor);
            movimentacoes.save(transferencia.recebida());
            return transferencia.enviada();
        });
    }

    /**
     * Chame somente com a conta já bloqueada: é o bloqueio que impede duas requisições
     * com a mesma chave de passarem juntas pela verificação.
     */
    private Movimentacao executarUmaVez(
            int numero, String chave, String assinatura, Supplier<Movimentacao> operacao) {
        Operacao.Id id = new Operacao.Id(numero, chave);
        Operacao anterior = operacoes.findById(id).orElse(null);

        if (anterior != null) {
            if (!anterior.getAssinatura().equals(assinatura)) {
                throw new ErroDeNegocio(CodigoErro.CHAVE_REUTILIZADA);
            }
            return anterior.getMovimentacao();
        }

        Movimentacao movimentacao = movimentacoes.save(operacao.get());
        operacoes.save(new Operacao(id, assinatura, movimentacao));
        return movimentacao;
    }

    /** Outras operações da mesma conta esperam até o fim da transação, que já precisa estar aberta. */
    @Transactional(propagation = Propagation.MANDATORY)
    public ContaBancaria bloquear(int numero) {
        return contas.buscarParaAtualizar(numero).orElseThrow(ContaService::contaNaoEncontrada);
    }

    private static ErroDeNegocio contaNaoEncontrada() {
        return new ErroDeNegocio(CodigoErro.CONTA_NAO_ENCONTRADA);
    }
}
