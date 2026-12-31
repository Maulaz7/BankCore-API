import { useState } from 'react'

/** Boolean preference kept in localStorage. Not for sensitive data. */
export function useStoredFlag(key: string): [boolean, (value: boolean) => void] {
  const [flag, setFlag] = useState(() => {
    try {
      return localStorage.getItem(key) === 'true'
    } catch {
      return false
    }
  })

  const update = (value: boolean) => {
    setFlag(value)
    try {
      localStorage.setItem(key, String(value))
    } catch {
      // Storage can be blocked: the preference then lasts until the page closes
    }
  }

  return [flag, update]
}
