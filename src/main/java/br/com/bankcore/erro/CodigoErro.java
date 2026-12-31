package br.com.bankcore.erro;

import org.springframework.http.HttpStatus;

/** Erros previstos pelo contrato da API. A mensagem é exibida ao usuário. */
public enum CodigoErro {
    REQUISICAO_INVALIDA(HttpStatus.BAD_REQUEST, "Requisição inválida."),
    VALOR_INVALIDO(HttpStatus.BAD_REQUEST, "Informe um valor maior que zero."),
    CREDENCIAIS_INVALIDAS(HttpStatus.UNAUTHORIZED, "Conta ou senha incorreta."),
    SESSAO_EXPIRADA(HttpStatus.UNAUTHORIZED, "Sua sessão expirou. Entre novamente."),
    ACESSO_NEGADO(HttpStatus.FORBIDDEN, "Você não tem acesso a esta operação."),
    CONTA_NAO_ENCONTRADA(HttpStatus.NOT_FOUND, "Conta não encontrada."),
    MESMA_CONTA(HttpStatus.UNPROCESSABLE_CONTENT, "Não é possível transferir para a mesma conta."),
    SALDO_INSUFICIENTE(HttpStatus.UNPROCESSABLE_CONTENT, "Saldo insuficiente."),
    CHAVE_REUTILIZADA(HttpStatus.UNPROCESSABLE_CONTENT, "Esta operação já foi enviada com outros dados."),
    MUITAS_TENTATIVAS(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Aguarde alguns minutos e tente novamente."),
    ERRO_INTERNO(HttpStatus.INTERNAL_SERVER_ERROR, "Ocorreu um erro inesperado.");

    private final HttpStatus status;
    private final String mensagem;

    CodigoErro(HttpStatus status, String mensagem) {
        this.status = status;
        this.mensagem = mensagem;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getMensagem() {
        return mensagem;
    }
}
