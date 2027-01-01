import {
  AxiosError,
  CanceledError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { MockApiError, MockBank } from './mockBank'
import { history, isStock, quote } from './mockMarket'
import { packagePrices } from './mockMiles'

type Result = { status: number; body?: unknown }

type MockOptions = {
  latency?: number
  /** Keeps the simulated session between reloads, as the real cookie would. */
  storage?: Storage
  signedInAs?: number
}

const SESSION_KEY = 'bankcore:mock-session'

/**
 * Stands in for the network at the Axios level, so services, headers and error
 * handling run exactly as they do against the real API.
 */
export function createMockAdapter({
  latency = 500,
  storage,
  signedInAs,
}: MockOptions = {}): AxiosAdapter {
  const bank = new MockBank()
  const session = new MockSession(storage, signedInAs)
  const completed = new Map<string, Result>()

  return async (config) => {
    await wait(latency, config)

    const key = config.headers.get('Idempotency-Key')
    const previous = typeof key === 'string' ? completed.get(key) : undefined
    const result = previous ?? handle(bank, session, config)
    if (typeof key === 'string' && result.status < 400) completed.set(key, result)

    return respond(config, result)
  }
}

class MockSession {
  private readonly storage?: Storage
  private numero?: number

  constructor(storage?: Storage, numero?: number) {
    this.storage = storage
    this.numero = numero
  }

  /** Read on every request: removing the storage key simulates an expired session. */
  get account(): number | undefined {
    if (!this.storage) return this.numero
    return Number(this.storage.getItem(SESSION_KEY)) || undefined
  }

  set account(numero: number | undefined) {
    this.numero = numero
    if (numero === undefined) this.storage?.removeItem(SESSION_KEY)
    else this.storage?.setItem(SESSION_KEY, String(numero))
  }
}

function handle(bank: MockBank, session: MockSession, config: InternalAxiosRequestConfig): Result {
  const route = `${config.method?.toUpperCase()} ${config.url}`
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : {}

  try {
    if (route === 'POST /sessao') {
      if (!bank.hasPassword(body.numero, body.senha)) {
        throw new MockApiError(401, 'CREDENCIAIS_INVALIDAS', 'Conta ou senha incorreta.')
      }
      session.account = body.numero
      return { status: 200, body: bank.holder(body.numero) }
    }

    if (route === 'POST /contas') {
      return { status: 201, body: bank.register(body.titular, body.senha) }
    }

    const { account } = session
    // Accounts opened here disappear on reload, but the stored session does not
    if (account === undefined || !bank.has(account)) {
      throw new MockApiError(401, 'SESSAO_EXPIRADA', 'Sua sessão expirou. Entre novamente.')
    }
    const own = (numero: number) => {
      if (numero === account) return numero
      throw new MockApiError(403, 'ACESSO_NEGADO', 'Você não tem acesso a esta operação.')
    }

    if (route === 'GET /sessao') return { status: 200, body: bank.holder(account) }
    if (route === 'PUT /sessao/senha') {
      bank.changePassword(account, body.senhaAtual, body.novaSenha)
      return { status: 204 }
    }
    if (route === 'DELETE /sessao') {
      session.account = undefined
      return { status: 204 }
    }

    if (route === 'GET /bolsa/acoes') return { status: 200, body: quote(bank.favorites(account)) }

    let match = /^GET \/bolsa\/acoes\/(\w+)\/historico$/.exec(route)
    if (match && isStock(match[1])) {
      return { status: 200, body: history(match[1], config.params?.periodo) }
    }

    match = /^(PUT|DELETE) \/bolsa\/favoritas\/(\w+)$/.exec(route)
    if (match && isStock(match[2])) {
      const favorites = bank.favorites(account)
      if (match[1] === 'PUT') favorites.add(match[2])
      else favorites.delete(match[2])
      return { status: 204 }
    }

    match = /^GET \/contas\/(\d+)$/.exec(route)
    if (match) return { status: 200, body: bank.account(own(Number(match[1]))) }

    match = /^GET \/contas\/(\d+)\/titular$/.exec(route)
    if (match) return { status: 200, body: bank.holder(Number(match[1])) }

    match = /^GET \/contas\/(\d+)\/movimentacoes$/.exec(route)
    if (match) {
      const all = bank.history(own(Number(match[1])), config.params?.tipo)
      return { status: 200, body: paginate(all, config) }
    }

    match = /^GET \/contas\/(\d+)\/resumo$/.exec(route)
    if (match) return { status: 200, body: bank.summary(own(Number(match[1]))) }

    match = /^(GET|POST|PUT) \/contas\/(\d+)\/cartao(\/\w+)?$/.exec(route)
    if (match) {
      const result = handleCard(bank, own(Number(match[2])), match[1] + (match[3] ?? ''), config, body)
      if (result) return result
    }

    if (route === 'GET /viagens') return { status: 200, body: packagePrices }

    match = /^(GET|POST) \/contas\/(\d+)\/milhas(\/\w+)?$/.exec(route)
    if (match) {
      const result = handleMiles(bank, own(Number(match[2])), match[1] + (match[3] ?? ''), config, body)
      if (result) return result
    }

    match = /^POST \/contas\/(\d+)\/depositos$/.exec(route)
    if (match) return { status: 201, body: bank.deposit(own(Number(match[1])), body.valor) }

    match = /^POST \/contas\/(\d+)\/saques$/.exec(route)
    if (match) return { status: 201, body: bank.withdraw(own(Number(match[1])), body.valor) }

    if (route === 'POST /transferencias') {
      const { contaOrigem, contaDestino, valor } = body
      return { status: 201, body: bank.transfer(own(contaOrigem), contaDestino, valor) }
    }

    throw new MockApiError(404, 'ROTA_NAO_ENCONTRADA', `Rota sem mock: ${route}`)
  } catch (error) {
    if (!(error instanceof MockApiError)) throw error
    return { status: error.status, body: { codigo: error.codigo, mensagem: error.message } }
  }
}

function handleCard(
  bank: MockBank,
  numero: number,
  action: string,
  config: InternalAxiosRequestConfig,
  body: Record<string, unknown>,
): Result | undefined {
  switch (action) {
    case 'GET':
      return bank.hasCard(numero) ? { status: 200, body: bank.card(numero) } : { status: 204 }
    case 'POST':
      return { status: 201, body: bank.requestCard(numero) }
    case 'GET/numero':
      return { status: 200, body: { numero: bank.cardNumber(numero) } }
    case 'GET/lancamentos':
      return { status: 200, body: paginate(bank.cardEntries(numero), config) }
    case 'PUT/bloqueio':
      return { status: 200, body: bank.setCardBlocked(numero, body.bloqueado === true) }
    case 'POST/compras':
      return { status: 201, body: bank.purchase(numero, body.estabelecimento, body.valor) }
    case 'POST/pagamentos':
      return { status: 201, body: bank.payBill(numero, body.valor) }
  }
}

function handleMiles(
  bank: MockBank,
  numero: number,
  action: string,
  config: InternalAxiosRequestConfig,
  body: Record<string, unknown>,
): Result | undefined {
  const miles = bank.miles(numero)
  switch (action) {
    case 'GET':
      return { status: 200, body: miles.summary(config.params?.dias ?? 30) }
    case 'GET/movimentacoes':
      return { status: 200, body: paginate(miles.entries, config) }
    case 'GET/resgates':
      return { status: 200, body: paginate(miles.rewards, config) }
    case 'POST/resgates':
      return { status: 201, body: bank.redeem(numero, body.pacote) }
  }
}

function paginate(all: unknown[], { params }: InternalAxiosRequestConfig) {
  const { pagina = 0, tamanho = 20 } = params ?? {}
  const itens = all.slice(pagina * tamanho, (pagina + 1) * tamanho)
  return { itens, pagina, tamanho, total: all.length }
}

function respond(config: InternalAxiosRequestConfig, { status, body }: Result): AxiosResponse {
  const response: AxiosResponse = {
    // Serialized like a real response, so callers never share the bank's objects
    data: JSON.stringify(body),
    status,
    statusText: '',
    headers: { 'content-type': 'application/json' },
    config,
  }
  if (status < 400) return response

  throw new AxiosError(
    `Request failed with status code ${status}`,
    status < 500 ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_BAD_RESPONSE,
    config,
    undefined,
    response,
  )
}

function wait(ms: number, { signal }: InternalAxiosRequestConfig): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new CanceledError())
      return
    }
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener?.('abort', () => {
      clearTimeout(timer)
      reject(new CanceledError())
    })
  })
}
