import { useLayoutEffect, useState } from 'react'

// React Activity reconnects layout effects when a retained page becomes visible.
export function useActionError<T = string>() {
  const [error, setError] = useState<T | null>(null)
  useLayoutEffect(() => {
    setError(null)
  }, [])
  return [error, setError] as const
}

export function ActionError({
  message,
  onDismiss,
  floating = false,
}: {
  message: string
  onDismiss: () => void
  floating?: boolean
}) {
  return (
    <div role="alert" className={floating ? 'action-error app-error-toast' : 'action-error'}>
      <span>{message}</span>
      <button type="button" aria-label="Dismiss error" onClick={onDismiss}>
        ×
      </button>
    </div>
  )
}
