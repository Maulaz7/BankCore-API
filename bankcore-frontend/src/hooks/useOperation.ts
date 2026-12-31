import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/components/ui/Toast/toastContext'
import { toApiError, type ApiError } from '@/services/apiError'

type Attempt = {
  signature: string
  key: string
}

/**
 * Runs an operation that moves money, sending it at most once per user intent.
 *
 * If the outcome of an attempt is unknown, submitting the same data again reuses
 * its idempotency key, so the API can tell it is a retry. Any other submission
 * gets a new key.
 */
export function useOperation<Args, Result>(
  run: (args: Args, idempotencyKey: string) => Promise<Result>,
) {
  const toast = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<ApiError>()
  const inFlight = useRef(false)
  const unconfirmed = useRef<Attempt>(undefined)
  const isMounted = useRef(false)

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  /** `onSuccess` runs even if the user has already left the screen. */
  const submit = async (args: Args, onSuccess: (result: Result) => void) => {
    // State updates are too late to stop a double click
    if (inFlight.current) return
    inFlight.current = true

    const signature = JSON.stringify(args)
    const attempt =
      unconfirmed.current?.signature === signature
        ? unconfirmed.current
        : { signature, key: crypto.randomUUID() }

    setIsSubmitting(true)
    setError(undefined)

    let result: Result
    try {
      result = await run(args, attempt.key)
    } catch (reason) {
      const failure = toApiError(reason)
      unconfirmed.current = failure.outcomeUnknown ? attempt : undefined
      setError(failure)
      // The screen that would show the error is gone
      if (!isMounted.current) toast.error(failure.message)
      return
    } finally {
      inFlight.current = false
      setIsSubmitting(false)
    }

    unconfirmed.current = undefined
    onSuccess(result)
  }

  return { submit, isSubmitting, error, clearError: () => setError(undefined) }
}
