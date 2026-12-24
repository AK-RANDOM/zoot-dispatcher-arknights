import { useState, type ReactNode } from 'react'
import { isSquadArtUrl, type ISOpeningSquad } from '../../shared/isOpening'
import { isISTemporaryOperator } from '../../shared/isOpeningTemporaryOperators'
import type { Operator } from '../../shared/operator'
import MirroredImage from './MirroredImage'
import OperatorCard from './OperatorCard'
import useOverflowScroll from './useOverflowScroll'
import './ISOpeningFeature.css'
const lockIcon = new URL('./assets/draft/locked-slot-icon.png', import.meta.url).href

export function GameArt({ src, alt }: { src: string; alt: string }): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  return failed ? (
    <span className="is-opening__art-unavailable">Artwork unavailable</span>
  ) : (
    <MirroredImage src={src} alt={alt} draggable={false} onError={() => setFailed(true)} />
  )
}

export function OpeningSquadDetails({ squad }: { squad: ISOpeningSquad }) {
  const squadDescription = useOverflowScroll<HTMLParagraphElement>(
    squad.description,
    true,
    'vertical',
  )

  return (
    <div className="is-opening__squad-details">
      <div className="is-opening__squad-art">
        <GameArt key={squad.id} src={isSquadArtUrl(squad)} alt={squad.name} />
      </div>
      <p ref={squadDescription.viewportRef} className="is-opening__squad-description" tabIndex={0}>
        <span ref={squadDescription.textRef}>{squad.description}</span>
      </p>
    </div>
  )
}
export function OpeningOperator({
  op,
  revision,
  actions,
  kept,
  forImage = false,
  cost,
}: {
  op: Operator
  revision: number | string
  actions?: ReactNode
  kept?: boolean
  forImage?: boolean
  cost: number
}) {
  return (
    <OperatorCard
      operator={op}
      showPersonalProgression={!forImage && !isISTemporaryOperator(op)}
      scrollName={!forImage}
      replayOnRandomize={!forImage}
      animationKey={revision}
      overlay={actions}
      topRightAdornment={
        <span className="draft-operator-economy-cluster is-opening__card-badges">
          {kept && (
            <span className="draft-operator-price draft-operator-price--neutral" title="Kept">
              <img className="is-opening__padlock" src={lockIcon} alt="Kept" />
            </span>
          )}
          <span
            className={`draft-operator-price draft-operator-price--${cost ? 'cost' : 'neutral'}`}
            aria-label={`${cost} Hope`}
            title={`${cost} Hope`}
          >
            {cost}
          </span>
        </span>
      }
    />
  )
}
