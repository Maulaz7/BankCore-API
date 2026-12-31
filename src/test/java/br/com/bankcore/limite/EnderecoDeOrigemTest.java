package br.com.bankcore.limite;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class EnderecoDeOrigemTest {

    @Test
    void separaEnderecosIPv4() {
        assertThat(EnderecoDeOrigem.de("203.0.113.7")).isEqualTo("203.0.113.7");
        // Forma que o servidor pode usar para um cliente IPv4
        assertThat(EnderecoDeOrigem.de("::ffff:203.0.113.7")).isEqualTo("203.0.113.7");
    }

    @Test
    void agrupaOIPv6PelaRede() {
        String rede = EnderecoDeOrigem.de("2001:db8:1:2::1");

        assertThat(EnderecoDeOrigem.de("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).isEqualTo(rede);
        assertThat(EnderecoDeOrigem.de("2001:db8:1:2::1%eth0")).isEqualTo(rede);
        assertThat(EnderecoDeOrigem.de("2001:db8:1:3::1")).isNotEqualTo(rede);
    }
}
