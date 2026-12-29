import { useLayoutEffect, useRef } from 'react'
import type { GarrisonDispatchControls } from './garrisonDispatch'

export default function GarrisonDispatchRibbon({
  controls,
  operatorIds,
  ready,
  hint,
}: {
  controls: GarrisonDispatchControls
  operatorIds: readonly string[]
  ready: boolean
  hint: string
}): React.JSX.Element {
  const panel = useRef<HTMLElement>(null)
  // Reserve the actual panel height, including wrapped stage names and mobile safe areas.
  useLayoutEffect(() => {
    const element = panel.current!
    const root = document.documentElement
    const sync = () =>
      root.style.setProperty('--garrison-panel-height', element.offsetHeight + 'px')
    const observer = new ResizeObserver(sync)
    observer.observe(element)
    sync()
    return () => {
      observer.disconnect()
      root.style.removeProperty('--garrison-panel-height')
    }
  }, [])
  return (
    <aside
      ref={panel}
      className="garrison-dispatch-ribbon"
      aria-label="Garrison squad confirmation"
    >
      <div className="garrison-dispatch-info">
        <strong>Garrison · {controls.stageName}</strong>
        <span role="status">
          {ready
            ? operatorIds.length +
              (operatorIds.length === 1 ? ' operator ready' : ' operators ready')
            : hint}
        </span>
      </div>
      <div className="garrison-dispatch-ribbon-actions">
        <button type="button" className="secondary-button" onClick={controls.onCancel}>
          Discard
        </button>
        <button
          type="button"
          className="randomize-button"
          disabled={!ready}
          onClick={() => controls.onConfirm(operatorIds)}
        >
          Confirm &amp; Return
        </button>
      </div>
    </aside>
  )
}
