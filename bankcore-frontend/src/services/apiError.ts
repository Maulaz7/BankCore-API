import { isAxiosError } from 'axios'
import { IDEMPOTENCY_HEADER } from './idempotency'
import type { ApiErrorBody } from './types'

type ApiErrorOptions = {
  code: string
  status?: number
  outcomeUnknown?: boolean
  cause?: unknown
}

/** The only error type that services reject with, apart from cancellations. */
export class ApiError extends Error {
  override readonly name = 'ApiError'
  readonly code: string
  readonly status?: number
  /**
   * The operation may have been completed even though it failed here.
   * Retry only with the same idempotency key.
   */
  readonly outcomeUnknown: boolean

  /** `message` is shown to the user. */
  constructor(message: string, { code, status, outcomeUnknown = false, cause }: ApiErrorOptions) {
    super(message, { cause })
    this.code = code
    this.status = status
    this.outcomeUnknown = outcomeUnknown
  }
}

const UNCONFIRMED =
  'Não foi possível confirmar a operação. Confira o extrato, a fatura ou suas milhas antes de tentar novamente.'

const messagesByStatus: Record<number, string> = {
  401: 'Sua sessão expirou. Entre novamente.',
  403: 'Você não tem permissão para esta operação.',
  404: 'Não encontramos o que você procura.',
  429: 'Muitas tentativas. Aguarde um momento e tente novamente.',
}

function isErrorBody(data: unknown): data is ApiErrorBody {
  return (
    typeof data === 'object' &&
    data !== null &&
    'codigo' in data &&
    typeof data.codigo === 'string' &&
    'mensagem' in data &&
    typeof data.mensagem === 'string'
  )
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (!isAxiosError(error)) {
    return new ApiError('Ocorreu um erro inesperado.', { code: 'UNEXPECTED', cause: error })
  }

  // Only operations that move money carry the key
  const isOperation = Boolean(error.config?.headers.has(IDEMPOTENCY_HEADER))
  const { response } = error

  if (!response) {
    const isTimeout = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
    const message = isTimeout
      ? 'O servidor demorou para responder. Tente novamente.'
      : 'Não foi possível conectar ao servidor. Verifique sua conexão.'

    return new ApiError(isOperation ? UNCONFIRMED : message, {
      code: isTimeout ? 'TIMEOUT' : 'NETWORK',
      outcomeUnknown: isOperation,
      cause: error,
    })
  }

  const { status, data } = response
  const body = isErrorBody(data) ? data : undefined

  if (status >= 500) {
    // Server details are not meant for the user
    return new ApiError(
      isOperation ? UNCONFIRMED : 'O serviço está indisponível. Tente novamente em instantes.',
      { code: body?.codigo ?? 'SERVER', status, outcomeUnknown: isOperation, cause: error },
    )
  }

  return new ApiError(
    body?.mensagem ?? messagesByStatus[status] ?? 'Não foi possível concluir a solicitação.',
    { code: body?.codigo ?? `HTTP_${status}`, status, cause: error },
  )
}
