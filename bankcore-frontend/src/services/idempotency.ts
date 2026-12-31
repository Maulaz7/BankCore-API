import type { AxiosRequestConfig } from 'axios'

export const IDEMPOTENCY_HEADER = 'Idempotency-Key'

/**
 * Lets the API recognize a repeated request and not run it twice.
 * Create one key per user operation and reuse it on every retry.
 */
export function idempotent(key: string): AxiosRequestConfig {
  return { headers: { [IDEMPOTENCY_HEADER]: key } }
}
