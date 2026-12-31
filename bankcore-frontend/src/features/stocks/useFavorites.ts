import { useRef, useState } from 'react'
import { useToast } from '@/components/ui/Toast/toastContext'
import { toApiError } from '@/services/apiError'
import { setFavorite } from './stockService'
import type { Stock } from './types'

/** Shows the choice at once and undoes it if the API refuses. */
export function useFavorites() {
  const toast = useToast()
  const [choices, setChoices] = useState<Record<string, boolean>>({})
  const inFlight = useRef(new Set<string>())

  const isFavorite = ({ codigo, favorita }: Stock) => choices[codigo] ?? favorita

  const toggle = async (stock: Stock) => {
    const { codigo } = stock
    // Two answers out of order could leave the wrong choice
    if (inFlight.current.has(codigo)) return
    inFlight.current.add(codigo)

    const before = isFavorite(stock)
    setChoices((current) => ({ ...current, [codigo]: !before }))
    try {
      await setFavorite(codigo, !before)
    } catch (reason) {
      setChoices((current) => ({ ...current, [codigo]: before }))
      toast.error(toApiError(reason).message)
    } finally {
      inFlight.current.delete(codigo)
    }
  }

  return { isFavorite, toggle }
}
