import { useEffect, useRef, useSyncExternalStore } from 'react'

function subscribe(update: () => void): () => void {
  window.addEventListener('resize', update)
  return () => window.removeEventListener('resize', update)
}

function viewportLabel(): string {
  const variant = window.matchMedia('(max-width: 520px)').matches
    ? 'Mobile'
    : window.matchMedia('(max-width: 760px)').matches
      ? 'Large mobile'
      : window.matchMedia('(max-width: 960px)').matches
        ? 'Tablet'
        : 'Desktop'
  return variant + ' · ' + window.innerWidth + 'px'
}

export default function ViewportBadge() {
  const label = useSyncExternalStore(subscribe, viewportLabel)
  const badge = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = badge.current!
    // Keep the indicator visible when a native dialog enters the top layer.
    const show = (): void => {
      node.hidePopover()
      node.showPopover()
    }
    const onToggle = (event: Event): void => {
      if (event.target instanceof HTMLDialogElement && event.target.open) show()
    }
    show()
    document.addEventListener('toggle', onToggle, true)
    return () => {
      document.removeEventListener('toggle', onToggle, true)
      node.hidePopover()
    }
  }, [])

  return (
    <div
      ref={badge}
      popover="manual"
      style={{
        inset: '0 0 auto',
        margin: '0 auto',
        padding: '2px 10px',
        border: '1px solid var(--app-accent)',
        borderTop: 0,
        borderRadius: '0 0 6px 6px',
        background: '#101014ed',
        color: '#fff',
        font: '600 12px/16px Archivo, sans-serif',
        fontVariantNumeric: 'tabular-nums',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      {label}
    </div>
  )
}
