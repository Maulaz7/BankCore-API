package br.com.bankcore.erro;

public record ErroResponse(String codigo, String mensagem) {

    public static ErroResponse de(CodigoErro codigo) {
        return new ErroResponse(codigo.name(), codigo.getMensagem());
    }
}
