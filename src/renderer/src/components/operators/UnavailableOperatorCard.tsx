import { DraftEmptySlotFrame } from '../../features/dispatch/draft/DraftSquadGrid'
import useCompactDispatchViewport from '../../hooks/useCompactDispatchViewport'

export default function UnavailableOperatorCard({ slot }: { slot: number }): React.JSX.Element {
  const compact = useCompactDispatchViewport()
  return (
    <div
      className="disabled-slot disabled-slot--shared-frame"
      aria-label={`Squad slot ${slot} locked`}
    >
      <DraftEmptySlotFrame slotNumber={slot} variant="locked" compact={compact} />
    </div>
  )
}
