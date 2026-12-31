import { useEffect, useState } from 'react'

/** Keep cached images visible offline and retry only failed requests on reconnect. */
export default function useImageRecovery(url: string | null | undefined) {
  const [failed, setFailed] = useState<string | null>(null)
  useEffect(() => {
    if (!failed) return
    const retry = () => setFailed(null)
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [failed])

  return {
    src: url && url !== failed ? url : undefined,
    onError: () => setFailed(url ?? null),
  }
}
