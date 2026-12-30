import { useState, type ReactNode } from 'react'
import ScrollText from '../../../components/common/ScrollText'
import {
  isSquadArtUrl,
  isThemeAvatarUrl,
  type ISOpeningSquad,
  type ISOpeningTheme,
} from '../../../../../shared/is-starter/isStarter'
import { isISTemporaryOperator } from '../../../../../shared/is-starter/isStarterTemporaryOperators'
import type { Operator } from '../../../../../shared/operators/operator'
import MirroredImage from '../../../components/artwork/MirroredImage'
import OperatorCard from '../../../components/operators/OperatorCard'
import OperatorPadlock from '../../../components/operators/OperatorPadlock'
import useOverflowScroll from '../../../hooks/useOverflowScroll'
import './ISStarterPage.css'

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
