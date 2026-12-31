import type { Transaction } from '@/features/transactions/types'
import { api } from '@/services/api'
import { idempotent } from '@/services/idempotency'
import type { TransferRequest } from './types'

/** Resolves with the outgoing transaction of the source account. */
export async function transfer(
  request: TransferRequest,
  idempotencyKey: string,
): Promise<Transaction> {
  const { data } = await api.post<Transaction>(
    '/transferencias',
    request,
    idempotent(idempotencyKey),
  )
  return data
}
