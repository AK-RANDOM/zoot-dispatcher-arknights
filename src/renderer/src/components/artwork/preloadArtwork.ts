import { createContext } from 'react'

export const PreloadArtwork = createContext(false)

// Start decoding the retained URL before React commits the incoming card.
// The displayed image still reports readiness, including its error path.
export function preloadArtwork(url: string | null) {
  if (!url || typeof Image === 'undefined') return
  const image = new Image()
  image.fetchPriority = 'high'
  image.src = url
  void image.decode?.().catch(() => {})
}
