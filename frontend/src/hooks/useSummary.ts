import { useEffect, useState } from 'react'
import { checkApiHealth, getGamesSummary } from '../services/summary'
import type { GamesSummary } from '../types/summary'

type SummaryLoad =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: GamesSummary }

export function useSummary(syncKey: string) {
  const [load, setLoad] = useState<SummaryLoad>({ status: 'loading' })
  const [apiOnline, setApiOnline] = useState<boolean | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoad({ status: 'loading' })

    checkApiHealth(controller.signal)
      .then(() => {
        if (active) setApiOnline(true)
        return getGamesSummary(controller.signal)
      })
      .then((data) => {
        if (active) setLoad({ status: 'success', data })
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof TypeError) {
          setApiOnline(false)
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить сводку с сервера.'
        setLoad({ status: 'error', message })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [syncKey, attempt])

  function retry() {
    setAttempt((n) => n + 1)
  }

  return { load, apiOnline, retry }
}