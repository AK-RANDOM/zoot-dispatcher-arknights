import { useState, type ReactNode } from 'react'
import { useRollReady } from '../../../components/operators/RollSlot'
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
import { useCardDesign } from '../../../persistence/cardDesignPreferences'
import hopeIcon from '../../../assets/hope.webp'

export function GameArt({ src, alt }: { src: string; alt: string }): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  useRollReady(loaded || failed)
  return failed ? (
    <span className="is-opening__art-unavailable">Artwork unavailable</span>
  ) : (
    <MirroredImage
      fetchPriority="high"
      loading="eager"
      onLoad={() => setLoaded(true)}
      src={src}
      alt={alt}
      draggable={false}
      onError={() => setFailed(true)}
    />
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
        <ScrollText text={`Integrated Strategies ${theme.number}`} isTheme forImage={forImage} />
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
  compact,
  op,
  revision,
  actions,
  kept,
  forImage = false,
  cost,
}: {
  compact: boolean
  op: Operator
  revision: number | string
  actions?: ReactNode
  kept?: boolean
  forImage?: boolean
  cost: number
}) {
  const locked = useCardDesign() === 'locked'
  return (
    <OperatorCard
      forceCompact={compact && !forImage}
      showLoadout={false}
      operator={op}
      showPersonalProgression={!forImage && !isISTemporaryOperator(op)}
      scrollName={!forImage}
      replayOnRandomize={!forImage && !kept}
      animationKey={revision}
      overlay={actions}
      info={
        locked ? (
          <span className="locked-card-hope" aria-label={`${cost} Hope`}>
            <img src={hopeIcon} alt="" />
            {cost}
          </span>
        ) : undefined
      }
      topRightAdornment={
        locked ? (
          kept ? (
            <OperatorPadlock />
          ) : undefined
        ) : (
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
        )
      }
    />
  )
}
