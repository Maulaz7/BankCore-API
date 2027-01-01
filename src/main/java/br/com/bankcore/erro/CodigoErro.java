package br.com.bankcore.erro;

import org.springframework.http.HttpStatus;

/** Erros previstos pelo contrato da API. A mensagem é exibida ao usuário. */
public enum CodigoErro {
    REQUISICAO_INVALIDA(HttpStatus.BAD_REQUEST, "Requisição inválida."),
    VALOR_INVALIDO(HttpStatus.BAD_REQUEST, "Informe um valor maior que zero."),
    NOME_INVALIDO(HttpStatus.BAD_REQUEST, "Informe um nome válido, com até 120 caracteres."),
    SENHA_CURTA(HttpStatus.BAD_REQUEST, "A senha precisa ter pelo menos 8 caracteres."),
    SENHA_LONGA(HttpStatus.BAD_REQUEST, "Esta senha é longa demais. Escolha uma menor."),
    SENHA_COMUM(HttpStatus.BAD_REQUEST, "Esta senha é muito comum. Escolha outra."),
    // Não é 401: a sessão continua válida
    SENHA_ATUAL_INCORRETA(HttpStatus.UNPROCESSABLE_CONTENT, "A senha atual está incorreta."),
    CREDENCIAIS_INVALIDAS(HttpStatus.UNAUTHORIZED, "Conta ou senha incorreta."),
    SESSAO_EXPIRADA(HttpStatus.UNAUTHORIZED, "Sua sessão expirou. Entre novamente."),
    ACESSO_NEGADO(HttpStatus.FORBIDDEN, "Você não tem acesso a esta operação."),
    CONTA_NAO_ENCONTRADA(HttpStatus.NOT_FOUND, "Conta não encontrada."),
    MESMA_CONTA(HttpStatus.UNPROCESSABLE_CONTENT, "Não é possível transferir para a mesma conta."),
    SALDO_INSUFICIENTE(HttpStatus.UNPROCESSABLE_CONTENT, "Saldo insuficiente."),
    CHAVE_REUTILIZADA(HttpStatus.UNPROCESSABLE_CONTENT, "Esta operação já foi enviada com outros dados."),
    CARTAO_NAO_ENCONTRADO(HttpStatus.NOT_FOUND, "Você ainda não tem um cartão."),
    CARTAO_BLOQUEADO(HttpStatus.UNPROCESSABLE_CONTENT, "O cartão está bloqueado. Desbloqueie para comprar."),
    LIMITE_INSUFICIENTE(HttpStatus.UNPROCESSABLE_CONTENT, "Limite insuficiente."),
    PAGAMENTO_ACIMA_DA_FATURA(HttpStatus.UNPROCESSABLE_CONTENT, "O valor é maior que o da fatura."),
    ESTABELECIMENTO_INVALIDO(HttpStatus.BAD_REQUEST, "Informe o estabelecimento, com até 60 caracteres."),
    MILHAS_INSUFICIENTES(HttpStatus.UNPROCESSABLE_CONTENT, "Milhas insuficientes para este pacote."),
    PACOTE_NAO_ENCONTRADO(HttpStatus.NOT_FOUND, "Este pacote não existe."),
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
