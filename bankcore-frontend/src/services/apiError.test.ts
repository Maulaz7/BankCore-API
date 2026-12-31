import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import { toApiError } from './apiError'
import { idempotent } from './idempotency'

type Kind = 'read' | 'operation'

function axiosError(kind: Kind, code: string, status?: number, data?: unknown) {
  const headers = kind === 'operation' ? idempotent('key').headers : {}
  const config = { headers: AxiosHeaders.from(headers as Record<string, string>) }
  const response = status
    ? { status, data, statusText: '', headers: {}, config }
    : undefined
  return new AxiosError('raw message', code, config, undefined, response)
}

describe('toApiError', () => {
  it('uses the code and message sent by the API', () => {
    const body = { codigo: 'SALDO_INSUFICIENTE', mensagem: 'Saldo insuficiente.' }
    expect(toApiError(axiosError('operation', 'ERR_BAD_REQUEST', 422, body))).toMatchObject({
      code: 'SALDO_INSUFICIENTE',
      message: 'Saldo insuficiente.',
      status: 422,
      outcomeUnknown: false,
    })
  })

  it('falls back to a message by status when the body is not ours', () => {
    expect(toApiError(axiosError('read', 'ERR_BAD_REQUEST', 404, '<html>'))).toMatchObject({
      code: 'HTTP_404',
      message: 'Não encontramos o que você procura.',
    })
  })

  it('hides server details on 5xx', () => {
    const body = { codigo: 'X', mensagem: 'NullPointerException' }
    expect(toApiError(axiosError('read', 'ERR_BAD_RESPONSE', 500, body)).message).not.toContain(
      'NullPointer',
    )
  })

  it.each([
    ['timeout', axiosError('operation', 'ECONNABORTED'), 'TIMEOUT'],
    ['lost connection', axiosError('operation', 'ERR_NETWORK'), 'NETWORK'],
    ['server failure', axiosError('operation', 'ERR_BAD_RESPONSE', 502), 'SERVER'],
  ])('reports an operation with %s as unconfirmed', (_, error, code) => {
    expect(toApiError(error)).toMatchObject({
      code,
      outcomeUnknown: true,
      message: expect.stringContaining('Confira o extrato'),
    })
  })

  it('does not report reads as unconfirmed', () => {
    expect(toApiError(axiosError('read', 'ERR_NETWORK')).outcomeUnknown).toBe(false)
  })
})
