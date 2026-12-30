import useTouchCardActions from '../../hooks/useTouchCardActions'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Operator } from '../../../../shared/operators/operator'
import ClassIcon from '../common/ClassIcon'
import { FactionIcon } from '../filters/FilterAssetIcon'
import {
  useOperatorAppearanceAvatar,
  useOperatorAppearanceImage,
} from '../common/operatorAppearance'
import useCompactDispatchViewport from '../../hooks/useCompactDispatchViewport'
import { useImportedArknightsAccount } from '../../persistence/arknightsAccountState'
import { importedAccountOperatorState } from '../../../../shared/account/arknightsAccountReconciliation'
import { loadOperatorPreferences } from '../../persistence/operatorPreferencesStorage'
import MiniOperatorCard from './MiniOperatorCard'
import useWrappedOperatorName from '../../hooks/useWrappedOperatorName'
import OperatorEliteLevel, { UnownedOperatorIndicator } from './OperatorEliteLevel'
import './OperatorCard.css'

interface OperatorCardProps {
  forceCompact?: boolean
  responsiveCompact?: boolean
  operator: Operator
  variant?: 'standard' | 'draft-compact'
  topRightAdornment?: ReactNode
  overlay?: ReactNode
  animationKey?: string | number
  replayOnRandomize?: boolean
  showPersonalProgression?: boolean
  scrollName?: boolean
}

export default function OperatorCard(props: OperatorCardProps): React.JSX.Element {
  const smallViewport = useCompactDispatchViewport()
  return props.forceCompact || (props.responsiveCompact && smallViewport) ? (
    <CompactOperatorCard {...props} />
  ) : (
    <PortraitOperatorCard {...props} />
  )
}

function CompactOperatorCard(props: OperatorCardProps): React.JSX.Element {
  const avatar = useOperatorAppearanceAvatar(props.operator)
  return (
    <OperatorCardBody
      {...props}
      compact
      artwork={{
        ...avatar,
        usingPortrait: false,
        loading: avatar.imageUrl === null,
      }}
    />
  )
}

function PortraitOperatorCard(props: OperatorCardProps): React.JSX.Element {
  const artwork = useOperatorAppearanceImage(props.operator)
  return <OperatorCardBody {...props} artwork={artwork} />
}

function OperatorCardBody({
  artwork,
  compact = false,
  operator,
  variant = 'standard',
  topRightAdornment,
  overlay,
  animationKey = 0,
  replayOnRandomize = true,
  showPersonalProgression = true,
  scrollName = true,
}: OperatorCardProps & {
  artwork: ReturnType<typeof useOperatorAppearanceImage>
  compact?: boolean
}): React.JSX.Element {
  const { imageUrl, usingPortrait, loading, choice: artworkPreference } = artwork
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)
  const importedAccount = useImportedArknightsAccount() ?? null
  const preferences = loadOperatorPreferences()
  const showAccountProgression =
    showPersonalProgression && preferences.showAccountProgression && importedAccount !== null
  const progression = showAccountProgression
    ? importedAccountOperatorState(importedAccount, operator.id)
    : null
  const progressionLabel = showAccountProgression
    ? progression
      ? `E${progression.elite} L${progression.level}`
      : 'Not Owned'
    : null
  const [randomizeReplayKey, setRandomizeReplayKey] = useState(0)
  const { ref: cardRef, handlers: touchActions } = useTouchCardActions<HTMLElement>(
    !!overlay,
    '.draft-cost-button, .draft-cost-popover',
  )
  const nameViewportRef = useRef<HTMLDivElement>(null)
  const nameTextRef = useRef<HTMLSpanElement>(null)
  useWrappedOperatorName(nameViewportRef, nameTextRef, operator.name, !compact)
  useEffect(() => {
    if (!replayOnRandomize) return
    const replayAnimation = (event: MouseEvent): void => {
      const target = event.target
      if (!(target instanceof Element)) return
      const button = target.closest('.squad-panel .randomize-button')
      const squadPanel = cardRef.current?.closest('.squad-panel')
      if (!button || !squadPanel || button.closest('.squad-panel') !== squadPanel) return
      setRandomizeReplayKey((current) => current + 1)
    }
    document.addEventListener('click', replayAnimation)
    return () => document.removeEventListener('click', replayAnimation)
  }, [replayOnRandomize])

  const artworkImage =
    imageUrl && imageUrl !== failedImageUrl ? (
      <img
        key={`${operator.id}:${artworkPreference}:${usingPortrait ? 'portrait' : 'avatar'}:${animationKey}:${randomizeReplayKey}`}
        className={usingPortrait ? 'is-portrait' : 'is-avatar-fallback'}
        src={imageUrl}
        alt=""
        draggable={false}
        onError={() => setFailedImageUrl(imageUrl)}
      />
    ) : (
      <span className={compact ? undefined : 'operator-card__fallback'} aria-hidden="true">
        {operator.name.slice(0, 1)}
      </span>
    )
  const progressionBadge = progressionLabel && (
    <span className={`operator-card__account-progression${progression ? '' : ' is-unowned'}`}>
      {progression ? (
        <OperatorEliteLevel elite={progression.elite} level={progression.level} />
      ) : (
        <UnownedOperatorIndicator iconOnly={compact} />
      )}
    </span>
  )

  return (
    <article
      ref={cardRef}
      className={`operator-card operator-card--portrait${variant === 'draft-compact' ? ' operator-card--draft-compact' : ''}${compact ? ' operator-card--mini mini-operator-card-host' : ''}${!compact ? ' operator-card--framed' : ''}`}
      data-rarity={operator.rarity}
      data-artwork={artworkPreference}
      data-artwork-loading={loading || undefined}
      {...touchActions}
      title={`${operator.name} — selected artwork`}
    >
      {compact ? (
        <MiniOperatorCard operator={operator} scrollName={scrollName} artwork={artworkImage} />
      ) : (
        <>
          <div className="operator-card__art">
            {operator.faction.main && (
              <FactionIcon id={operator.faction.main} className="operator-card__faction-logo" />
            )}
            {artworkImage}
          </div>
          <ClassIcon
            operatorClass={operator.class}
            variant={compact ? 'simple' : 'regular'}
            className="operator-card__class-icon"
          />
        </>
      )}

      {topRightAdornment && (
        <div className="operator-card__top-right-adornment">{topRightAdornment}</div>
      )}

      {overlay && <div className="operator-card__overlay">{overlay}</div>}

      {progressionBadge}
      {!compact && (
        <div className="operator-card__caption">
          <span className="operator-card__rarity" aria-label={`${operator.rarity} star`}>
            {'★'.repeat(operator.rarity)}
          </span>
          <div ref={nameViewportRef} className="operator-card__name-viewport">
            <strong>
              <span ref={nameTextRef} className="operator-card__name-text">
                {operator.name}
              </span>
            </strong>
          </div>
        </div>
      )}
    </article>
  )
}
