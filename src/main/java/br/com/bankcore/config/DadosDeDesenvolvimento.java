package br.com.bankcore.config;

import br.com.bankcore.bolsa.Acao;
import br.com.bankcore.bolsa.BolsaService;
import br.com.bankcore.cartao.CartaoService;
import br.com.bankcore.conta.ContaBancaria;
import br.com.bankcore.conta.ContaRepository;
import br.com.bankcore.conta.ContaService;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Cria as contas 1001, com cartão e ações favoritas, e 1002, com senha 123456, se o banco estiver vazio. */
@Component
@Profile("dev")
class DadosDeDesenvolvimento implements CommandLineRunner {

    private final ContaRepository contas;
    private final ContaService service;
    private final CartaoService cartoes;
    private final BolsaService bolsa;
    private final PasswordEncoder senhas;

    DadosDeDesenvolvimento(ContaRepository contas, ContaService service, CartaoService cartoes,
            BolsaService bolsa, PasswordEncoder senhas) {
        this.contas = contas;
        this.service = service;
        this.cartoes = cartoes;
        this.bolsa = bolsa;
        this.senhas = senhas;
    }

    @Override
    public void run(String... args) {
        if (contas.count() > 0) {
            return;
        }
        contas.save(new ContaBancaria("Sophia", 1001, senhas.encode("123456")));
        contas.save(new ContaBancaria("Guilherme", 1002, senhas.encode("123456")));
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
}
