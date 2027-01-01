import type { Account, AccountHolder } from '@/features/accounts/types'
import type { CardEntry, CreditCard, PurchaseReceipt } from '@/features/cards/types'
import type { AccountSummary } from '@/features/dashboard/types'
import { isCredit } from '@/features/transactions/isCredit'
import type { Transaction, TransactionType } from '@/features/transactions/types'
import type { MilesEntry } from '@/features/travel/types'
import { centsToDecimal, decimalToCents } from '@/utils/money'

import { addPastYear, findPackage, milesFor, MockMiles, WELCOME_BONUS } from './mockMiles'

export class MockApiError extends Error {
  readonly status: number
  readonly codigo: string

  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem)
    this.status = status
    this.codigo = codigo
  }
}

type StoredAccount = {
  numero: number
  titular: string
  password: string
  cents: number
  /** Newest first. */
  history: Transaction[]
  card?: StoredCard
  favorites: Set<string>
  miles: MockMiles
}

type StoredCard = {
  number: string
  expiry: string
  billCents: number
  blocked: boolean
  /** Newest first. */
  entries: CardEntry[]
}

/** CartaoService.LIMITE_INICIAL */
const CARD_LIMIT = 300_000

const descriptions: Record<TransactionType, string> = {
  DEPOSITO: 'Depósito',
  SAQUE: 'Saque',
  TRANSFERENCIA_ENVIADA: 'Transferência enviada',
  TRANSFERENCIA_RECEBIDA: 'Transferência recebida',
  PAGAMENTO_FATURA: 'Pagamento da fatura',
}

/** Days ago, deposit and withdrawals, which add up to the deposit. */
const olderMonths: [number, string, ...string[]][] = [
  [345, '900.00', '520.00', '380.00'],
  [315, '1250.00', '700.00', '550.00'],
  [284, '1100.00', '640.00', '460.00'],
  [254, '1650.00', '980.00', '420.00', '250.00'],
  [223, '1400.00', '900.00', '500.00'],
  [193, '1900.00', '760.00', '640.00', '500.00'],
  [162, '1550.00', '1050.00', '500.00'],
  [131, '1300.00', '850.00', '450.00'],
  [101, '1720.00', '690.00', '610.00', '420.00'],
  [78, '1480.00', '830.00', '650.00'],
]

/** Of the accounts that exist from the start. */
const DEFAULT_PASSWORD = '123456'

/** In-memory bank with the rules of ContaBancaria.java. */
export class MockBank {
  private readonly accounts = new Map<number, StoredAccount>()

  constructor() {
    addPastYear(this.open(1001, 'Sophia').miles)
    addWelcomeBonus(this.open(1002, 'Guilherme').miles)

    // Final balances match DadosDeDesenvolvimento.java: 1500.00 and 500.00
    // The older months cancel out
    for (const [days, income, ...expenses] of olderMonths) {
      this.deposit(1001, income, daysAgo(days))
      expenses.forEach((expense, i) => this.withdraw(1001, expense, daysAgo(days - 5 - i * 6)))
    }
    this.deposit(1001, '500.00', daysAgo(58))
    this.withdraw(1001, '100.00', daysAgo(52))
    this.withdraw(1001, '400.00', daysAgo(47))
    this.deposit(1001, '300.00', daysAgo(40))
    this.withdraw(1001, '120.00', daysAgo(33))
    this.withdraw(1001, '180.00', daysAgo(29))
    this.deposit(1001, '1800.00', daysAgo(24))
    this.deposit(1002, '600.00', daysAgo(22))
    this.withdraw(1001, '200.00', daysAgo(19))
    this.transfer(1001, 1002, '350.00', daysAgo(15))
    this.deposit(1001, '420.50', daysAgo(11))
    this.withdraw(1002, '200.00', daysAgo(9))
    this.withdraw(1001, '120.50', daysAgo(8))
    this.withdraw(1001, '150.00', daysAgo(5))
    this.transfer(1002, 1001, '250.00', hoursAgo(6))
    this.withdraw(1001, '150.00', hoursAgo(2))

    this.requestCard(1001)
    this.purchase(1001, 'Mercado Bom Preço', '284.90', daysAgo(9))
    this.purchase(1001, 'Farmácia Central', '67.35', daysAgo(4))
    this.purchase(1001, 'Livraria do Porto', '119.80', hoursAgo(20))

    for (const codigo of ['GRNL', 'NUVM', 'VLUZ']) this.favorites(1001).add(codigo)
  }

  has(numero: number): boolean {
    return this.accounts.has(numero)
  }

  hasPassword(numero: number, password: unknown): boolean {
    return this.accounts.get(numero)?.password === password
  }

  register(titular: unknown, password: unknown): AccountHolder {
    const name = String(titular ?? '').trim()
    if (!/^\p{L}[\p{L}\p{M} .'’-]+$/u.test(name)) {
      throw new MockApiError(400, 'NOME_INVALIDO', 'Informe um nome válido, com até 120 caracteres.')
    }
    const valid = parseNewPassword(password)
    const numero = 10_000_000 + Math.floor(Math.random() * 90_000_000)
    addWelcomeBonus(this.open(numero, name, valid).miles)
    return this.holder(numero)
  }

  changePassword(numero: number, current: unknown, next: unknown) {
    if (!this.hasPassword(numero, current)) {
      throw new MockApiError(422, 'SENHA_ATUAL_INCORRETA', 'A senha atual está incorreta.')
    }
    this.find(numero).password = parseNewPassword(next)
  }

  account(numero: number): Account {
    const { titular, cents } = this.find(numero)
    return { numero, titular, saldo: centsToDecimal(cents) }
  }

  holder(numero: number): AccountHolder {
    return { numero, titular: this.find(numero).titular }
  }

  history(numero: number, tipo?: string): Transaction[] {
    const { history } = this.find(numero)
    return tipo ? history.filter((item) => item.tipo === tipo) : history
  }

  /** Same rules as ContaService.resumirPorMes. */
  summary(numero: number): AccountSummary {
    const { history } = this.find(numero)
    const [year, month] = monthOf(new Date()).split('-').map(Number)

    const meses = Array.from({ length: 12 }, (_, i) => {
      const mes = new Date(Date.UTC(year, month - 12 + i)).toISOString().slice(0, 7)
      let incoming = 0
      let outgoing = 0
      for (const { tipo, valor, data } of history) {
        if (monthOf(new Date(data)) !== mes) continue
        if (isCredit(tipo)) incoming += decimalToCents(valor)
        else outgoing += decimalToCents(valor)
      }
      return { mes, entradas: centsToDecimal(incoming), saidas: centsToDecimal(outgoing) }
    })
    return { meses }
  }

  deposit(numero: number, valor: unknown, date?: Date): Transaction {
    const account = this.find(numero)
    return this.record(account, 'DEPOSITO', parseAmount(valor), date)
  }

  withdraw(numero: number, valor: unknown, date?: Date): Transaction {
    const account = this.find(numero)
    const cents = parseAmount(valor)
    assertFunds(account, cents)
    return this.record(account, 'SAQUE', cents, date)
  }

  transfer(origem: number, destino: number, valor: unknown, date?: Date): Transaction {
    if (origem === destino) {
      throw new MockApiError(422, 'MESMA_CONTA', 'Não é possível transferir para a mesma conta.')
    }
    const source = this.find(origem)
    const target = this.find(destino)
    const cents = parseAmount(valor)
    assertFunds(source, cents)

    this.record(target, 'TRANSFERENCIA_RECEBIDA', cents, date)
    return this.record(source, 'TRANSFERENCIA_ENVIADA', cents, date)
  }

  hasCard(numero: number): boolean {
    return this.find(numero).card !== undefined
  }

  card(numero: number): CreditCard {
    const { number, expiry, billCents, blocked } = this.findCard(numero)
    return {
      ultimosDigitos: number.slice(-4),
      validade: expiry,
      limite: centsToDecimal(CARD_LIMIT),
      fatura: centsToDecimal(billCents),
      disponivel: centsToDecimal(CARD_LIMIT - billCents),
      bloqueado: blocked,
    }
  }

  requestCard(numero: number): CreditCard {
    const [year, month] = monthOf(new Date()).split('-')
    this.find(numero).card ??= {
      number: `9000${String(Math.floor(Math.random() * 1e12)).padStart(12, '0')}`,
      expiry: `${month}/${String(Number(year) + 5).slice(-2)}`,
      billCents: 0,
      blocked: false,
      entries: [],
    }
    return this.card(numero)
  }

  cardNumber(numero: number): string {
    return this.findCard(numero).number
  }

  cardEntries(numero: number): CardEntry[] {
    return this.find(numero).card?.entries ?? []
  }

  setCardBlocked(numero: number, blocked: boolean): CreditCard {
    this.findCard(numero).blocked = blocked
    return this.card(numero)
  }

  purchase(numero: number, store: unknown, valor: unknown, date?: Date): PurchaseReceipt {
    const card = this.findCard(numero)
    const name = String(store ?? '').trim().replace(/ +/g, ' ')
    if (name.length > 60 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,'’&/*+-]+$/u.test(name)) {
      throw new MockApiError(
        400,
        'ESTABELECIMENTO_INVALIDO',
        'Informe o estabelecimento, com até 60 caracteres.',
      )
    }
    const cents = parseAmount(valor)
    if (card.blocked) {
      throw new MockApiError(
        422,
        'CARTAO_BLOQUEADO',
        'O cartão está bloqueado. Desbloqueie para comprar.',
      )
    }
    if (cents > CARD_LIMIT - card.billCents) {
      throw new MockApiError(422, 'LIMITE_INSUFICIENTE', 'Limite insuficiente.')
    }
    card.billCents += cents
    const milhas = milesFor(cents)
    if (milhas > 0) {
      this.miles(numero).add({ tipo: 'COMPRA', descricao: `Compra: ${name}`, milhas }, date)
    }
    return { ...recordCardEntry(card, 'COMPRA', name, cents, date), milhas }
  }

  payBill(numero: number, valor: unknown): Transaction {
    const account = this.find(numero)
    const card = this.findCard(numero)
    const cents = parseAmount(valor)
    if (cents > card.billCents) {
      throw new MockApiError(422, 'PAGAMENTO_ACIMA_DA_FATURA', 'O valor é maior que o da fatura.')
    }
    assertFunds(account, cents)
    card.billCents -= cents
    recordCardEntry(card, 'PAGAMENTO', descriptions.PAGAMENTO_FATURA, cents)
    return this.record(account, 'PAGAMENTO_FATURA', cents)
  }

  /** Codes of the stocks the customer follows. */
  favorites(numero: number): Set<string> {
    return this.find(numero).favorites
  }

  miles(numero: number): MockMiles {
    return this.find(numero).miles
  }

  redeem(numero: number, codigo: unknown): MilesEntry {
    const miles = this.miles(numero)
    const chosen = findPackage(codigo)
    if (!chosen) throw new MockApiError(404, 'PACOTE_NAO_ENCONTRADO', 'Este pacote não existe.')
    if (miles.balance < chosen.milhas) {
      throw new MockApiError(
        422,
        'MILHAS_INSUFICIENTES',
        'Milhas insuficientes para este pacote.',
      )
    }
    return miles.add({
      tipo: 'RESGATE',
      descricao: `Resgate: ${chosen.destino}`,
      milhas: chosen.milhas,
      pacote: chosen.codigo,
    })
  }

  private findCard(numero: number): StoredCard {
    const { card } = this.find(numero)
    if (!card) {
      throw new MockApiError(404, 'CARTAO_NAO_ENCONTRADO', 'Você ainda não tem um cartão.')
    }
    return card
  }

  private open(numero: number, titular: string, password = DEFAULT_PASSWORD): StoredAccount {
    const account: StoredAccount = {
      numero,
      titular,
      password,
      cents: 0,
      history: [],
      favorites: new Set(),
      miles: new MockMiles(),
    }
    this.accounts.set(numero, account)
    return account
  }

  private find(numero: number): StoredAccount {
    const account = this.accounts.get(numero)
    if (!account) throw new MockApiError(404, 'CONTA_NAO_ENCONTRADA', 'Conta não encontrada.')
    return account
  }

  private record(
    account: StoredAccount,
    tipo: TransactionType,
    cents: number,
    date = new Date(),
  ): Transaction {
    account.cents += isCredit(tipo) ? cents : -cents

    const transaction: Transaction = {
      id: crypto.randomUUID(),
      tipo,
      descricao: descriptions[tipo],
      valor: centsToDecimal(cents),
      data: date.toISOString(),
    }
    account.history.unshift(transaction)
    return transaction
  }
}

function addWelcomeBonus(miles: MockMiles) {
  miles.add({ tipo: 'BONUS', descricao: 'Bônus de boas-vindas', milhas: WELCOME_BONUS })
}

function recordCardEntry(
  card: StoredCard,
  tipo: CardEntry['tipo'],
  descricao: string,
  cents: number,
  date = new Date(),
): CardEntry {
  const entry: CardEntry = {
    id: crypto.randomUUID(),
    tipo,
    descricao,
    valor: centsToDecimal(cents),
    data: date.toISOString(),
  }
  card.entries.unshift(entry)
  return entry
}

function assertFunds(account: StoredAccount, cents: number) {
  if (cents > account.cents) {
    throw new MockApiError(422, 'SALDO_INSUFICIENTE', 'Saldo insuficiente.')
  }
}

/** Knows a single common password: the full list is in the API. */
function parseNewPassword(value: unknown): string {
  const password = String(value ?? '')
  if (password.length < 8) {
    throw new MockApiError(400, 'SENHA_CURTA', 'A senha precisa ter pelo menos 8 caracteres.')
  }
  if (password === '12345678') {
    throw new MockApiError(400, 'SENHA_COMUM', 'Esta senha é muito comum. Escolha outra.')
  }
  return password
}

function parseAmount(valor: unknown): number {
  let cents = 0
  try {
    cents = decimalToCents(String(valor))
  } catch {
    // Reported below, like any other invalid amount
  }
  if (cents <= 0) throw new MockApiError(400, 'VALOR_INVALIDO', 'Informe um valor maior que zero.')
  return cents
}

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000)
}

function daysAgo(days: number): Date {
  return hoursAgo(days * 24)
}

const saoPauloDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })

/** "2026-12", in the time zone the API uses to split the months. */
function monthOf(date: Date): string {
  return saoPauloDate.format(date).slice(0, 7)
}
