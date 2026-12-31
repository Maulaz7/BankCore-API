package br.com.bankcore.limite;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import org.junit.jupiter.api.Test;

class LimitadorDeTentativasTest {

    @Test
    void recusaAcimaDoMaximoSemAfetarOutrasChaves() {
        LimitadorDeTentativas limitador = new LimitadorDeTentativas(2, Duration.ofHours(1));

        assertThat(limitador.permitir("a")).isTrue();
        assertThat(limitador.permitir("a")).isTrue();
        assertThat(limitador.permitir("a")).isFalse();
        assertThat(limitador.permitir("b")).isTrue();
    }

    @Test
    void limparLiberaAChave() {
        LimitadorDeTentativas limitador = new LimitadorDeTentativas(1, Duration.ofHours(1));
        limitador.permitir("a");

        limitador.limpar("a");
        assertThat(limitador.permitir("a")).isTrue();
    }

    @Test
    void devolverDescontaSoUmaTentativa() {
        LimitadorDeTentativas limitador = new LimitadorDeTentativas(2, Duration.ofHours(1));
        limitador.permitir("a");
        limitador.permitir("a");

        limitador.devolver("a");
        assertThat(limitador.permitir("a")).isTrue();
        assertThat(limitador.permitir("a")).isFalse();
    }

    @Test
    void liberaQuandoAJanelaTermina() throws InterruptedException {
        LimitadorDeTentativas limitador = new LimitadorDeTentativas(1, Duration.ofMillis(200));
        limitador.permitir("a");
        assertThat(limitador.permitir("a")).isFalse();

        Thread.sleep(250);
        assertThat(limitador.permitir("a")).isTrue();
    }
}
