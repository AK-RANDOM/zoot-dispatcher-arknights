import { useCallback, useState } from 'react'
import { observeNearViewport } from '../components/common/viewportVisibility'

/** Release offscreen avatars. A callback ref follows the fallback span when it becomes an image. */
export default function useArtworkVisibility<ElementType extends HTMLElement>() {
  const [ready, setReady] = useState(false)
  const ref = useCallback((element: ElementType | null) => {
    if (!element) return
    return observeNearViewport(element, setReady)
  }, [])
  return { ref, ready }
}
