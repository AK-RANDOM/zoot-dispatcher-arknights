import OperatorCard from '../operators/OperatorCard'
import { squadShareImageSlots, type SquadShareResult } from '../sharing/squadShare'
import './SquadResultGrid.css'

export default function SquadResultGrid({
  result,
  forImage = false,
  showPersonalProgression = true,
}: {
  result: SquadShareResult
  forImage?: boolean
  showPersonalProgression?: boolean
}): React.JSX.Element {
  return (
    <div
      className={`squad-grid squad-result-grid${!forImage ? ' squad-grid--responsive' : ''}${forImage ? ' squad-share-grid' : ''}${result.mode === 'IS Opening' ? ' squad-share-grid--is-opening' : ''}`}
      aria-label="Finalized squad slots"
    >
      {squadShareImageSlots(result).map(({ operator }, index) => (
        <div
          key={index}
          className="squad-slot"
          aria-label={`Squad slot ${index + 1}: ${operator?.name ?? 'empty'}`}
        >
          {operator ? (
            <>
              <OperatorCard
                forceCompact={!forImage && result.mode === 'Draft Mode'}
                showLoadout={result.mode !== 'Draft Mode' && result.mode !== 'IS Opening'}
                responsiveCompact={!forImage}
                operator={operator}
                replayOnRandomize={false}
                showPersonalProgression={!forImage && showPersonalProgression}
                scrollName={!forImage}
              />
            </>
          ) : (
            <div className="squad-result-empty" />
          )}
        </div>
      ))}
    </div>
  )
}
