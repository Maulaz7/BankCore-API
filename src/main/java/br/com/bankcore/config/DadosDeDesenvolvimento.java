package br.com.bankcore.config;

import br.com.bankcore.conta.ContaBancaria;
import br.com.bankcore.conta.ContaRepository;
import br.com.bankcore.conta.ContaService;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Cria as contas 1001 e 1002, com senha 123456, se o banco estiver vazio. */
@Component
@Profile("dev")
class DadosDeDesenvolvimento implements CommandLineRunner {

    private final ContaRepository contas;
    private final ContaService service;
    private final PasswordEncoder senhas;

    DadosDeDesenvolvimento(ContaRepository contas, ContaService service, PasswordEncoder senhas) {
        this.contas = contas;
        this.service = service;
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
    }
}
