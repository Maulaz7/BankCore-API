package br.com.bankcore.erro;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Garante que toda falha saia no formato {@link ErroResponse}, sem detalhes internos. */
@RestControllerAdvice
class TratadorDeErros extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(TratadorDeErros.class);

    @ExceptionHandler
    ResponseEntity<ErroResponse> tratar(ErroDeNegocio erro) {
        return responder(erro.getCodigo());
    }

    @ExceptionHandler
    ResponseEntity<ErroResponse> tratarInesperado(Exception erro) {
        log.error("Erro inesperado", erro);
        return responder(CodigoErro.ERRO_INTERNO);
    }

    /** Erros do próprio Spring MVC: corpo malformado, parâmetro inválido, rota inexistente. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception erro, Object corpo, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        CodigoErro codigo = status.is5xxServerError() ? CodigoErro.ERRO_INTERNO : CodigoErro.REQUISICAO_INVALIDA;
        if (status.is5xxServerError()) {
            log.error("Erro inesperado", erro);
        }
        return new ResponseEntity<>(ErroResponse.de(codigo), headers, status);
    }

    private static ResponseEntity<ErroResponse> responder(CodigoErro codigo) {
        return ResponseEntity.status(codigo.getStatus()).body(ErroResponse.de(codigo));
    }
}
