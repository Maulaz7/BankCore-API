package br.com.bankcore.config;

import br.com.bankcore.bolsa.Acao;
import br.com.bankcore.bolsa.BolsaService;
import br.com.bankcore.cartao.CartaoService;
import br.com.bankcore.conta.ContaAberta;
import br.com.bankcore.conta.ContaBancaria;
import br.com.bankcore.conta.ContaRepository;
import br.com.bankcore.conta.ContaService;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Cria as contas 1001, com cartão e ações favoritas, e 1002, com senha 123456, se o banco estiver vazio. */
@Component
@Profile("dev")
class DadosDeDesenvolvimento implements CommandLineRunner {

    private final ContaRepository contas;
    private final ContaService service;
    private final CartaoService cartoes;
    private final BolsaService bolsa;
    private final PasswordEncoder senhas;
    private final ApplicationEventPublisher eventos;

    DadosDeDesenvolvimento(ContaRepository contas, ContaService service, CartaoService cartoes,
            BolsaService bolsa, PasswordEncoder senhas, ApplicationEventPublisher eventos) {
        this.contas = contas;
        this.service = service;
        this.cartoes = cartoes;
        this.bolsa = bolsa;
        this.senhas = senhas;
        this.eventos = eventos;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (contas.count() > 0) {
            return;
        }
        abrir(1001, "Sophia");
        abrir(1002, "Guilherme");
        service.depositar(1001, new BigDecimal("1500.00"), "saldo-inicial");
        service.depositar(1002, new BigDecimal("500.00"), "saldo-inicial");

        cartoes.pedir(1001);
        cartoes.comprar(1001, "Mercado Bom Preço", new BigDecimal("284.90"), "compra-1");
        cartoes.comprar(1001, "Farmácia Central", new BigDecimal("67.35"), "compra-2");
        cartoes.comprar(1001, "Livraria do Porto", new BigDecimal("119.80"), "compra-3");

        bolsa.favoritar(1001, Acao.GRNL);
        bolsa.favoritar(1001, Acao.NUVM);
        bolsa.favoritar(1001, Acao.VLUZ);
    }

    /** ContaService.abrir sortearia o número e recusaria a senha. */
    private void abrir(int numero, String titular) {
        contas.saveAndFlush(new ContaBancaria(titular, numero, senhas.encode("123456")));
        eventos.publishEvent(new ContaAberta(numero));
    }
}
