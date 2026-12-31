import { isCancel } from 'axios'
import { beforeEach, describe, expect, it } from 'vitest'
import { getAccount, getAccountHolder } from '@/features/accounts/accountService'
import { createSession } from '@/features/auth/sessionService'
import { getSummary } from '@/features/dashboard/summaryService'
import { deposit, listTransactions, withdraw } from '@/features/transactions/transactionService'
import { transfer } from '@/features/transfers/transferService'
import { api } from '@/services/api'
import { ApiError } from '@/services/apiError'
import { decimalToCents } from '@/utils/money'
import { createMockAdapter } from './mockAdapter'

const signInAs = (numero: number) => createSession({ numero, senha: '123456' })
const balance = async (numero: number) => (await getAccount(numero)).saldo

beforeEach(() => {
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
})

describe('services against the mock API', () => {
  it('starts with the balances of DadosDeDesenvolvimento.java', async () => {
    expect(await getAccount(1001)).toEqual({ numero: 1001, titular: 'Sophia', saldo: '1500.00' })
    await signInAs(1002)
    expect(await balance(1002)).toBe('500.00')
  })

  it('deposits and withdraws', async () => {
    await deposit(1001, '0.10', 'a')
    await withdraw(1001, '0.30', 'b')
    expect(await balance(1001)).toBe('1499.80')
  })

  it('moves the amount between accounts and records both sides', async () => {
    await transfer({ contaOrigem: 1001, contaDestino: 1002, valor: '300.00' }, 'a')

    expect(await balance(1001)).toBe('1200.00')
    const [sent] = (await listTransactions(1001)).itens
    await signInAs(1002)
    expect(await balance(1002)).toBe('800.00')
    const [received] = (await listTransactions(1002)).itens
    expect(sent).toMatchObject({ tipo: 'TRANSFERENCIA_ENVIADA', valor: '300.00' })
    expect(received).toMatchObject({ tipo: 'TRANSFERENCIA_RECEBIDA', valor: '300.00' })
  })

  it('runs a repeated operation only once', async () => {
    const first = await deposit(1001, '100.00', 'same-key')
    const second = await deposit(1001, '100.00', 'same-key')

    expect(second).toEqual(first)
    expect(await balance(1001)).toBe('1600.00')
  })

  it.each([
    ['insufficient funds', () => withdraw(1001, '1500.01', 'k'), 'SALDO_INSUFICIENTE'],
    ['zero amount', () => deposit(1001, '0.00', 'k'), 'VALOR_INVALIDO'],
    ['unknown account', () => getAccountHolder(9999), 'CONTA_NAO_ENCONTRADA'],
    ['someone else\'s account', () => getAccount(1002), 'ACESSO_NEGADO'],
    [
      'same account',
      () => transfer({ contaOrigem: 1001, contaDestino: 1001, valor: '1.00' }, 'k'),
      'MESMA_CONTA',
    ],
  ])('rejects %s and keeps the balance', async (_, operation, code) => {
    const error = await operation().catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ code })
    expect(await balance(1001)).toBe('1500.00')
  })

  it('paginates and filters the statement', async () => {
    const page = await listTransactions(1001, { pagina: 1, tamanho: 3 })
    expect(page).toMatchObject({ pagina: 1, tamanho: 3, total: 47 })
    expect(page.itens).toHaveLength(3)

    const withdrawals = await listTransactions(1001, { tipo: 'SAQUE' })
    expect(withdrawals.itens.every(({ tipo }) => tipo === 'SAQUE')).toBe(true)
    expect(withdrawals.total).toBe(31)
  })

  it('adds up each of the last twelve months', async () => {
    const before = (await getSummary(1001)).meses
    expect(before).toHaveLength(12)
    expect(before.map(({ mes }) => mes)).toEqual(before.map(({ mes }) => mes).toSorted())

    await deposit(1001, '10.00', 'a')
    await withdraw(1001, '0.50', 'b')
    const after = (await getSummary(1001)).meses
    const added = (field: 'entradas' | 'saidas') =>
      decimalToCents(after[11][field]) - decimalToCents(before[11][field])
    expect([added('entradas'), added('saidas')]).toEqual([1000, 50])
    expect(after.slice(0, 11)).toEqual(before.slice(0, 11))
  })

  it('keeps cancellations distinct from failures', async () => {
    const controller = new AbortController()
    const request = getAccount(1001, controller.signal)
    controller.abort()

    expect(isCancel(await request.catch((reason: unknown) => reason))).toBe(true)
  })
})
