import { useEffect } from 'react'

const INTERVAL = 30_000
const IDLE_LIMIT = 5 * 60_000
const activity = ['pointerdown', 'pointermove', 'keydown', 'scroll'] as const

/**
 * Calls `refresh` every 30 seconds while someone is using the page. It stops when the page
 * is idle or hidden: each request renews the session, which would otherwise never expire
 * on an unattended computer.
 */
export function useAutoRefresh(refresh: () => void) {
  useEffect(() => {
    let lastActivity = Date.now()
    const markActivity = () => {
      lastActivity = Date.now()
    }
    const timer = setInterval(() => {
      const isIdle = Date.now() - lastActivity > IDLE_LIMIT
      if (!isIdle && document.visibilityState === 'visible') refresh()
    }, INTERVAL)

    for (const event of activity) window.addEventListener(event, markActivity, { passive: true })
    return () => {
      clearInterval(timer)
      for (const event of activity) window.removeEventListener(event, markActivity)
    }
  }, [refresh])
}
