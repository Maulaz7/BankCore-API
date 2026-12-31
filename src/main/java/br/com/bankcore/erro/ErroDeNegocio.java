package br.com.bankcore.erro;

public class ErroDeNegocio extends RuntimeException {

    private final CodigoErro codigo;

    public ErroDeNegocio(CodigoErro codigo) {
        super(codigo.getMensagem());
        this.codigo = codigo;
    }

    public CodigoErro getCodigo() {
        return codigo;
    }
}
