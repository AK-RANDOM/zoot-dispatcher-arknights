import { useEffect, useState } from 'react'
import {
  setDailyChallengeCompleted,
  loadDailyChallengeLog,
  RENDERER_PERSISTENCE_KEY,
} from '../../persistence/rendererPersistence'
const changeEvent = 'daily-challenge-log-change'
export function useDailyChallengeLog(mode?: 'is-opening') {
  const [entries, setEntries] = useState(() =>
    typeof window === 'undefined' ? [] : loadDailyChallengeLog(),
  )
  useEffect(() => {
    const refresh = () => setEntries(loadDailyChallengeLog())
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === RENDERER_PERSISTENCE_KEY) refresh()
    }
    window.addEventListener(changeEvent, refresh)
    window.addEventListener('storage', storage)
    return () => {
      window.removeEventListener(changeEvent, refresh)
      window.removeEventListener('storage', storage)
    }
  }, [])
  return {
    entries: entries.filter((entry) => entry.mode === mode),
    setCompleted(date: string, completed: boolean) {
      const saved = setDailyChallengeCompleted(date, completed, undefined, mode)
      setEntries(loadDailyChallengeLog())
      window.dispatchEvent(new Event(changeEvent))
      return saved
    },
  }
}
