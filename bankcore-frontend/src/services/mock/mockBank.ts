import type { Account, AccountHolder } from '@/features/accounts/types'
import { isCredit } from '@/features/transactions/isCredit'
import type { Transaction, TransactionType } from '@/features/transactions/types'
import { centsToDecimal, decimalToCents } from '@/utils/money'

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
  cents: number
  /** Newest first. */
  history: Transaction[]
}

const descriptions: Record<TransactionType, string> = {
  DEPOSITO: 'Depósito',
  SAQUE: 'Saque',
  TRANSFERENCIA_ENVIADA: 'Transferência enviada',
  TRANSFERENCIA_RECEBIDA: 'Transferência recebida',
}

/** In-memory bank with the rules of ContaBancaria.java. */
export class MockBank {
  private readonly accounts = new Map<number, StoredAccount>()

  constructor() {
    this.open(1001, 'Sophia')
    this.open(1002, 'Guilherme')

    // Final balances match DadosDeDesenvolvimento.java: 1500.00 and 500.00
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
    this.transfer(1002, 1001, '250.00', daysAgo(3))
    this.withdraw(1001, '150.00', daysAgo(1))
  }

  has(numero: number): boolean {
    return this.accounts.has(numero)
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

  private open(numero: number, titular: string) {
    this.accounts.set(numero, { numero, titular, cents: 0, history: [] })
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

function assertFunds(account: StoredAccount, cents: number) {
  if (cents > account.cents) {
    throw new MockApiError(422, 'SALDO_INSUFICIENTE', 'Saldo insuficiente.')
  }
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

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000)
}
