import { useRollReady } from './RollSlot'
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import type { Operator } from '../../../../shared/operators/operator'
import { useCardReveal } from '../../persistence/cardDesignPreferences'
import {
  useOperatorAppearanceAvatar,
  useOperatorAppearanceImage,
} from '../common/operatorAppearance'
import { FactionIcon } from '../filters/FilterAssetIcon'
import ClassIcon from '../common/ClassIcon'
import { useImportedArknightsAccount } from '../../persistence/arknightsAccountState'
import { loadOperatorPreferences } from '../../persistence/operatorPreferencesStorage'
import { importedAccountOperatorState } from '../../../../shared/account/arknightsAccountReconciliation'
import OperatorEliteLevel from './OperatorEliteLevel'
import './LockedOperatorCard.css'
const lockIcon = new URL('../../assets/draft/locked-slot-icon.png', import.meta.url).href
import AccountCardLoadout from './AccountCardLoadout'
import useOverflowScroll from '../../hooks/useOverflowScroll'

const trayEvent = 'zoot:operator-tray-open'
const actionPaths: Record<string, string> = {
  Voucher: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM14 5v14',
  Pick: 'm5 12 4 4L19 6',
  Hold: 'M6 3h12M6 21h12M8 3v4l4 5-4 5v4M16 3v4l-4 5 4 5v4',
  Release: 'm8 5-5 5 5 5M3 10h11a5 5 0 0 1 0 10',
  Modify: 'm4 16 11-11 4 4L8 20H4v-4',
  Clear: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15',
  Reset: 'M4 8a8 8 0 1 1-1 7M4 3v6h6',
  Reroll: 'M18 7a7 7 0 1 0 1 8M18 3v5h-5',
  Add: 'M4 12h16M12 4v16',
  Exclude: 'M4 12h16',
  Include: 'M4 12h16M12 4v16',
  Outfits: 'm8 3-5 3-2 6 5 2v7h12v-7l5-2-2-6-5-3c0 4-8 4-8 0',
}

function prepareActions(node: ReactNode): { actions: ReactNode; keep: ReactNode; kept: boolean } {
  let keep: ReactNode = null
  let kept = false
  const walk = (nodes: ReactNode): ReactNode =>
    Children.map(nodes, (child) => {
      if (
        !isValidElement<{
          children?: ReactNode
          'aria-label'?: string
          'aria-pressed'?: boolean
        }>(child)
      )
        return child
      const nativeKeep =
        child.type === 'button' &&
        child.props['aria-pressed'] !== undefined &&
        /^(Keep|Release) /.test(child.props['aria-label'] ?? '')
      if (nativeKeep && child.props['aria-pressed']) kept = true
      if (child.type === 'button') {
        const text =
          typeof child.props.children === 'string'
            ? child.props.children.trim().split(' ')[0]
            : (child.props['aria-label']?.split(' ')[0] ?? '')
        const symbol =
          text === 'Keep' ? (
            <img key="action-icon" src={lockIcon} alt="" width={16} height={16} />
          ) : (
            <svg
              key="action-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={actionPaths[text] ?? actionPaths.Modify} />
            </svg>
          )
        const action = cloneElement(child, {
          children: (
            <>
              {symbol}
              {child.props.children}
            </>
          ),
        })
        if (nativeKeep) {
          keep = action
          return null
        }
        return action
      }
      return child.props.children
        ? cloneElement(child, { children: walk(child.props.children) })
        : child
    })
  return { actions: walk(node), keep, kept }
}

function actionCount(node: ReactNode): number {
  let count = 0
  Children.forEach(node, (child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return
    count += child.type === 'button' ? 1 : actionCount(child.props.children)
  })
  return count
}

export interface LockedOperatorCardProps {
  operator?: Operator
  label?: string
  specialArtwork?: ReactNode
  artwork?: ReactNode
  animationKey?: string | number
  replayOnRandomize?: boolean
  compact?: boolean
  topRightAdornment?: ReactNode
  overlay?: ReactNode
  info?: ReactNode
  placeholder?: ReactNode
  showPersonalProgression?: boolean
  generatedLoadout?: import('../../features/dispatch/standard/standardLoadouts').RolledLoadout
  showLoadout?: boolean
  scrollName?: boolean
}

export default function LockedOperatorCard(props: LockedOperatorCardProps) {
  if (!props.operator || props.artwork) return <Card {...props} imageUrl={null} />
  return props.compact ? <AvatarCard {...props} /> : <PortraitCard {...props} />
}

function AvatarCard(props: LockedOperatorCardProps) {
  const art = useOperatorAppearanceAvatar(props.operator!)
  return <Card {...props} loading={art.loading} imageUrl={art.imageUrl} />
}

function PortraitCard(props: LockedOperatorCardProps) {
  const art = useOperatorAppearanceImage(props.operator!)
  return <Card {...props} loading={art.loading} imageUrl={art.imageUrl} />
}

function Card({
  loading = false,
  operator,
  label,
  specialArtwork,
  artwork,
  compact,
  topRightAdornment,
  overlay,
  info,
  placeholder,
  imageUrl,
  showPersonalProgression = true,
  generatedLoadout,
  showLoadout = true,
  scrollName = true,
}: LockedOperatorCardProps & { loading?: boolean; imageUrl: string | null }) {
  const id = useId()
  const lastPointer = useRef('mouse')
  const name = operator?.name ?? label ?? 'Open slot'
  const nameScroll = useOverflowScroll<HTMLSpanElement>(name, scrollName)
  const reveal = useCardReveal()
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  // Custom artwork (such as IS vouchers) reports its own readiness.
  useRollReady(!artwork && !loading && (!imageUrl || loaded === imageUrl || failed === imageUrl))
  const account = useImportedArknightsAccount()
  const showProgress =
    showPersonalProgression && account && loadOperatorPreferences().showAccountProgression
  const progress =
    showProgress && operator ? importedAccountOperatorState(account, operator.id) : null
  const prepared = prepareActions(overlay)
  const actions = actionCount(prepared.actions)
  const keepAction = prepared.keep
  const count = Math.min(2, actions + (keepAction ? 1 : 0))
  const height = count ? 8 + count * 44 + (count - 1) * 4 : 0
  const show = (value: boolean) => {
    if (value) window.dispatchEvent(new CustomEvent(trayEvent, { detail: id }))
    setOpen(value)
  }
  useEffect(() => {
    const closeOther = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) setOpen(false)
    }
    window.addEventListener(trayEvent, closeOther)
    return () => window.removeEventListener(trayEvent, closeOther)
  }, [id])
  useEffect(() => setOpen(false), [reveal, operator?.id, label])

  return (
    <article
      className={`locked-operator-card${compact ? ' locked-operator-card--mini' : ''}`}
      data-rarity={operator?.rarity}
      data-open={open}
      style={{ '--locked-tray-height': `${height}px` } as CSSProperties}
      aria-label={name}
      onKeyDown={(event) => {
        if (event.key === 'Escape') show(false)
      }}
      onClick={(event) => {
        if (reveal === 'click' && !(event.target as Element).closest('.locked-card-drawer'))
          show(false)
      }}
    >
      <div className="locked-card-art">
        {operator?.faction.main && (
          <FactionIcon id={operator.faction.main} className="locked-card-faction" />
        )}
        {artwork ??
          (imageUrl && imageUrl !== failed ? (
            <img
              className="locked-card-portrait"
              src={imageUrl}
              alt=""
              draggable={false}
              onLoad={() => setLoaded(imageUrl)}
              onError={() => setFailed(imageUrl)}
            />
          ) : (
            <span className="locked-card-fallback">{specialArtwork ?? name[0]}</span>
          ))}
      </div>
      {operator && (
        <ClassIcon operatorClass={operator.class} variant="regular" className="locked-card-class" />
      )}
      {showLoadout && (progress || generatedLoadout) && (
        <AccountCardLoadout progress={progress} generated={generatedLoadout} />
      )}
      {prepared.keep && prepared.kept ? (
        <div className="locked-card-keep" data-kept={prepared.kept}>
          <img src={lockIcon} alt="" />
        </div>
      ) : (
        topRightAdornment && <div className="locked-card-adornment">{topRightAdornment}</div>
      )}
      <div
        className="locked-card-drawer"
        onPointerDown={(event) => {
          lastPointer.current = event.pointerType
        }}
        onPointerEnter={(event) => {
          if (reveal === 'hover' && event.pointerType !== 'touch' && count) show(true)
        }}
        onPointerLeave={(event) => {
          if (reveal === 'hover' && event.pointerType !== 'touch') show(false)
        }}
      >
        {count > 0 ? (
          <button
            className="locked-card-label"
            type="button"
            aria-label={`${open ? 'Hide' : 'Show'} actions for ${name}`}
            aria-expanded={open}
            aria-controls={`${id}-actions`}
            disabled={!count}
            onClick={(event) => {
              if (reveal === 'click' || event.detail === 0 || lastPointer.current === 'touch')
                show(!open)
            }}
          >
            <span ref={nameScroll.viewportRef} className="locked-card-name">
              <span ref={nameScroll.textRef} className="locked-card-name-text">
                {name}
              </span>
            </span>
          </button>
        ) : (
          <div className="locked-card-label">
            <span ref={nameScroll.viewportRef} className="locked-card-name">
              <span ref={nameScroll.textRef} className="locked-card-name-text">
                {name}
              </span>
            </span>
          </div>
        )}
        <div
          className="locked-card-info"
          onClick={(event) => {
            if (
              count &&
              (reveal === 'click' || lastPointer.current === 'touch') &&
              !(event.target as Element).closest('button')
            )
              show(!open)
          }}
        >
          {!operator ? null : progress ? (
            <OperatorEliteLevel elite={progress.elite} level={progress.level} />
          ) : showProgress ? (
            <span className="locked-card-unowned" aria-label="Operator not owned">
              ×
            </span>
          ) : (
            (placeholder ?? (
              <span className="locked-card-placeholder" aria-label="Progression unavailable">
                ZOOT
              </span>
            ))
          )}
          {info}
        </div>
        {count > 0 && (
          <div
            id={`${id}-actions`}
            className="locked-card-actions"
            data-split={Boolean(keepAction && actions === 2)}
            inert={!open}
            onClick={(event) => {
              if ((event.target as Element).closest('button:not(:disabled)')) show(false)
            }}
          >
            {prepared.actions}
            {keepAction && (
              <div className="locked-card-keep-action" title={prepared.kept ? 'Release' : 'Keep'}>
                {keepAction}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="locked-card-rarity" />
    </article>
  )
}
