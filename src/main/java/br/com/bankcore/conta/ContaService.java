package br.com.bankcore.conta;

import br.com.bankcore.erro.CodigoErro;
import br.com.bankcore.erro.ErroDeNegocio;
import java.math.BigDecimal;
import java.util.function.Supplier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContaService {

    private final ContaRepository contas;
    private final MovimentacaoRepository movimentacoes;
    private final OperacaoRepository operacoes;

    ContaService(ContaRepository contas, MovimentacaoRepository movimentacoes, OperacaoRepository operacoes) {
        this.contas = contas;
        this.movimentacoes = movimentacoes;
        this.operacoes = operacoes;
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

    private ContaBancaria bloquear(int numero) {
        return contas.buscarParaAtualizar(numero).orElseThrow(ContaService::contaNaoEncontrada);
    }

    private static ErroDeNegocio contaNaoEncontrada() {
        return new ErroDeNegocio(CodigoErro.CONTA_NAO_ENCONTRADA);
    }
}
