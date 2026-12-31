package br.com.bankcore.limite;

import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.HexFormat;

/** Identifica de onde vem uma requisição, para limitar tentativas. */
public final class EnderecoDeOrigem {

    private static final int BYTES_DA_REDE = 8;

    private EnderecoDeOrigem() {
    }

    /** No IPv6, vale a rede (/64): dentro dela, cada cliente troca de endereço quando quiser. */
    public static String de(String endereco) {
        // Só o IPv6 tem ":", e um texto com ":" nunca gera consulta ao DNS
        if (!endereco.contains(":")) {
            return endereco;
        }
        try {
            InetAddress ip = InetAddress.getByName(endereco.replaceFirst("%.*", ""));
            return ip instanceof Inet6Address
                    ? HexFormat.of().formatHex(ip.getAddress(), 0, BYTES_DA_REDE) + "/64"
                    : ip.getHostAddress();
        } catch (UnknownHostException erro) {
            return endereco;
        }
    }
}
