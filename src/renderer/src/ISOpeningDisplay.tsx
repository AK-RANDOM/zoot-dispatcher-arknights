import { useState, type ReactNode } from 'react'
import ScrollText from './ScrollText'
import {
  isSquadArtUrl,
  isThemeAvatarUrl,
  type ISOpeningSquad,
  type ISOpeningTheme,
} from '../../shared/isOpening'
import { isISTemporaryOperator } from '../../shared/isOpeningTemporaryOperators'
import type { Operator } from '../../shared/operator'
import MirroredImage from './MirroredImage'
import OperatorCard from './OperatorCard'
import OperatorPadlock from './OperatorPadlock'
import useOverflowScroll from './useOverflowScroll'
import './ISOpeningFeature.css'

export function GameArt({ src, alt }: { src: string; alt: string }): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  return failed ? (
    <span className="is-opening__art-unavailable">Artwork unavailable</span>
  ) : (
    <MirroredImage src={src} alt={alt} draggable={false} onError={() => setFailed(true)} />
  )
}

export function OpeningThemeHeading({
  theme,
  forImage = false,
}: {
  theme: ISOpeningTheme
  forImage?: boolean
}) {
  return (
    <div className="is-opening__theme-heading" key={theme.id}>
      <GameArt src={isThemeAvatarUrl(theme)} alt="" />
      <p className="eyebrow">
        <ScrollText
          text={forImage ? `IS${theme.number}` : `Integrated Strategies ${theme.number}`}
          isTheme
          forImage={forImage}
        />
      </p>
      <h3>
        <ScrollText text={theme.name} forImage={forImage} />
      </h3>
    </div>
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
          {kept && <OperatorPadlock />}
          <span
            className="draft-operator-price draft-operator-price--neutral is-opening__hope-cost"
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
