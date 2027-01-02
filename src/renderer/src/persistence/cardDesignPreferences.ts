import { useSyncExternalStore } from 'react'
import { updateRendererPersistence } from './rendererPersistence'
import { readRendererPersistence } from './rendererPersistenceStorage'

const changed = 'zoot:card-design-changed'
const subscribe = (notify: () => void) => {
  window.addEventListener(changed, notify)
  window.addEventListener('storage', notify)
  return () => {
    window.removeEventListener(changed, notify)
    window.removeEventListener('storage', notify)
  }
}

export function setCardReveal(value: string) {
  updateRendererPersistence((state) => ({
    ...state,
    cardReveal: value === 'hover' ? 'hover' : 'click',
  }))
  window.dispatchEvent(new Event(changed))
}

export function useCardDesign() {
  return 'locked' as const
}

export function useCardReveal() {
  return useSyncExternalStore(
    subscribe,
    () => readRendererPersistence().cardReveal,
    () => 'click' as const,
  )
}
