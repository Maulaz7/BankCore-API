package br.com.bankcore;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.UUID;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.test.context.DynamicPropertyRegistrar;

/** Um PostgreSQL para toda a execução dos testes, com um banco vazio por contexto do Spring. */
@Configuration
@Profile("test")
class PostgresDeTeste {

    private static EmbeddedPostgres servidor;

    @Bean
    DynamicPropertyRegistrar bancoDeTeste() throws IOException, SQLException {
        EmbeddedPostgres postgres = servidor();
        String banco = "teste_" + UUID.randomUUID().toString().replace("-", "");
        try (Connection conexao = postgres.getPostgresDatabase().getConnection();
                Statement comando = conexao.createStatement()) {
            comando.execute("create database " + banco);
        }
        return propriedades -> {
            propriedades.add("spring.datasource.url", () -> postgres.getJdbcUrl("postgres", banco));
            propriedades.add("spring.datasource.username", () -> "postgres");
            propriedades.add("spring.datasource.password", () -> "postgres");
        };
    }

    /** Encerrado pela própria biblioteca, quando a JVM termina. */
    private static synchronized EmbeddedPostgres servidor() throws IOException {
        if (servidor == null) {
            servidor = EmbeddedPostgres.start();
        }
        return servidor;
    }
}
