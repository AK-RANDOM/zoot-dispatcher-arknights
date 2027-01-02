import { useSyncExternalStore } from 'react'

const mobile = '(max-width: 520px)'

function subscribe(update: () => void) {
  const media = window.matchMedia(mobile)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

export default function useISStarterMinicards() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(mobile).matches,
    () => false,
  )
}
