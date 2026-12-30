import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { importedAccountOwnsSkin } from '../../../../shared/account/arknightsAccountReconciliation'
import type { ReleaseServer } from '../../../../shared/operators/operator'
import { skinDisplayName, skinAvailableInRegion } from '../../../../shared/artwork/skinMetadata'
import { appearanceChoiceForOperator, resolveAccountAppearance } from '../common/operatorAppearance'
import { mirroredVariantKeys } from '../artwork/mirroredArtwork'
import MiniOperatorCard from '../operators/MiniOperatorCard'
import ModalLayer from '../common/ModalLayer'

const AMIYA_CASTER_ID = 'char_002_amiya'
const AMIYA_E2_DEFAULT_FORM_IDS = new Set(['char_1001_amiya2', 'char_1037_amiya3'])

const SCROLL_PIXELS_PER_SECOND = 24
const END_PAUSE_SECONDS = 0.6

export function ScrollingOutfitName({ text }: { text: string }): React.JSX.Element {
  const viewportRef = useRef<HTMLSpanElement | null>(null)
  const textRef = useRef<HTMLSpanElement | null>(null)
  const [overflow, setOverflow] = useState(0)

  useEffect(() => {
    const viewport = viewportRef.current
    const label = textRef.current
    if (!viewport || !label) return

    const measure = (): void => {
      setOverflow(Math.max(0, label.scrollWidth - viewport.clientWidth))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    observer.observe(label)
    return () => observer.disconnect()
  }, [text])

  const duration = overflow / SCROLL_PIXELS_PER_SECOND + 2 * END_PAUSE_SECONDS
  return (
    <span
      ref={viewportRef}
      className={`pool-appearance-outfit-name${overflow > 0 ? ' is-overflowing' : ''}`}
      style={
        {
          '--pool-appearance-text-overflow': `${overflow}px`,
          '--scroll-duration': `${duration}s`,
          '--scroll-pause': `${(END_PAUSE_SECONDS / duration) * 100}%`,
        } as CSSProperties
      }
    >
      <strong ref={textRef}>{text}</strong>
    </span>
  )
}

function AppearanceAvatar({ avatarId, fallbackLabel }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    setImageUrl(null)
    if (!avatarId) return () => undefined
    void window.desktop.getOperatorAvatarAsset(avatarId).then((next) => {
      if (active) setImageUrl(next)
    })
    return () => {
      active = false
    }
  }, [avatarId])
  return imageUrl ? (
    <img className="pool-appearance-avatar" src={imageUrl} alt="" draggable={false} />
  ) : (
    <span className="pool-appearance-avatar pool-appearance-avatar--fallback" aria-hidden="true">
      {fallbackLabel}
    </span>
  )
}
function OutfitChoiceAvatar({ operatorId, skinId, fallbackLabel, artVariant = 1 }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    setImageUrl(null)
    void window.desktop
      .getOperatorSkinAvatar(operatorId, skinId, ...(artVariant === 2 ? [2 as const] : []))
      .then((next) => {
        if (active) setImageUrl(next)
      })
    return () => {
      active = false
    }
  }, [operatorId, skinId, artVariant])
  return imageUrl ? (
    <img className="pool-appearance-avatar" src={imageUrl} alt="" draggable={false} />
  ) : (
    <span className="pool-appearance-avatar pool-appearance-avatar--fallback" aria-hidden="true">
      {fallbackLabel}
    </span>
  )
}
function PromotionChoiceAvatar({ operatorId, promotionArt }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    setImageUrl(null)
    void window.desktop.getOperatorPromotionAvatar(operatorId, promotionArt).then((next) => {
      if (active) setImageUrl(next)
    })
    return () => {
      active = false
    }
  }, [operatorId, promotionArt])
  return imageUrl ? (
    <img className="pool-appearance-avatar" src={imageUrl} alt="" draggable={false} />
  ) : (
    <span className="pool-appearance-avatar pool-appearance-avatar--fallback" aria-hidden="true">
      {promotionArt.toUpperCase()}
    </span>
  )
}
function compareSkinsByRelease(left, right) {
  if (left.releaseTime !== undefined && right.releaseTime !== undefined) {
    if (left.releaseTime !== right.releaseTime) return left.releaseTime - right.releaseTime
  } else if (left.releaseTime !== undefined) return -1
  else if (right.releaseTime !== undefined) return 1
  return left.id.localeCompare(right.id)
}
function defaultArtChoice(defaultArt, index, count, operatorId) {
  if (count <= 1) return AMIYA_E2_DEFAULT_FORM_IDS.has(operatorId) ? 'e2' : 'e1'
  if (index === 0) return 'e1'
  if (index === count - 1) return 'e2'
  return `skin:${defaultArt.id}`
}
function defaultArtDisplayLabel(operatorId, defaultArt, choice, fallbackLabel) {
  if (operatorId === AMIYA_CASTER_ID && defaultArt.phase !== undefined) {
    return `Elite ${defaultArt.phase}`
  }
  if (choice === 'e1') return 'Elite 1'
  if (choice === 'e2') return 'Elite 2'
  return fallbackLabel
}
export function randomOutfitChoice(
  operator,
  random: () => number = Math.random,
  region: ReleaseServer = 'cn',
): string {
  const arts = operator.defaultArts ?? []
  const defaults =
    arts.length > 0
      ? arts.map((art, index) => defaultArtChoice(art, index, arts.length, operator.id))
      : AMIYA_E2_DEFAULT_FORM_IDS.has(operator.id)
        ? ['e2']
        : ['e1', 'e2']
  const choices = [
    ...new Set([
      ...defaults,
      ...(operator.skins ?? [])
        .filter((skin) => !skin.isDefault && skinAvailableInRegion(skin, region))
        .map((skin) => `skin:${skin.id}`),
    ]),
  ]
  return choices[Math.floor(random() * choices.length)]
}
function AppearanceArt({ operator, selected, children }) {
  return (
    <span className="pool-appearance-art mini-operator-card-host" data-rarity={operator.rarity}>
      <MiniOperatorCard operator={operator} artwork={children} />
      {selected && (
        <span className="pool-appearance-equipped" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m5 12 4 4L19 6" />
          </svg>
        </span>
      )}
    </span>
  )
}
function AppearancePicker({ operator, preferences, importedAccount, onChoose, onClose }) {
  const savedChoice = appearanceChoiceForOperator(preferences, operator.id)
  const selected =
    savedChoice === 'account'
      ? (resolveAccountAppearance(operator, importedAccount, preferences.metadataRegion).choice ??
        'e2')
      : savedChoice
  const [secondArt, setSecondArt] = useState<Set<string>>(new Set())
  useEffect(() => {
    let active = true
    setSecondArt(new Set())
    void Promise.all(
      (operator.skins ?? [])
        .filter((skin) => !skin.isDefault)
        .map(async (skin) =>
          (await mirroredVariantKeys(`portrait/${skin.portraitId}.png`)).length ? skin.id : null,
        ),
    ).then((ids) => {
      if (active) setSecondArt(new Set(ids.filter((id): id is string => id !== null)))
    })
    return () => {
      active = false
    }
  }, [operator])
  const defaultArts = operator.defaultArts ?? []
  const outfits = (operator.skins ?? [])
    .filter((skin) => !skin.isDefault && skinAvailableInRegion(skin, preferences.metadataRegion))
    .sort(compareSkinsByRelease)
  const picker = (
    <div className="pool-appearance-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="pool-appearance-dialog"
        data-rarity={operator.rarity}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="pool-appearance-dialog__heading">
          <div>
            <p className="eyebrow">OPERATOR APPEARANCE</p>
            <h3 id="pool-appearance-heading">{operator.name}</h3>
          </div>
          <button type="button" className="secondary-button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="pool-appearance-scroll">
          <section className="pool-appearance-section" aria-labelledby="pool-default-art-heading">
            <h4 id="pool-default-art-heading">Default Art</h4>
            <div className="pool-appearance-grid pool-appearance-grid--default">
              {defaultArts.length > 0
                ? defaultArts.map((art, index) => {
                    const choice = defaultArtChoice(art, index, defaultArts.length, operator.id)
                    const displayLabel = defaultArtDisplayLabel(operator.id, art, choice, art.label)
                    return (
                      <button
                        key={art.id}
                        type="button"
                        className={`pool-appearance-tile${selected === choice ? ' is-selected' : ''}`}
                        aria-pressed={selected === choice}
                        onClick={() => onChoose(choice)}
                      >
                        <AppearanceArt operator={operator} selected={selected === choice}>
                          <AppearanceAvatar avatarId={art.avatarId} fallbackLabel={displayLabel} />
                        </AppearanceArt>
                        <span className="pool-appearance-tile__copy">
                          <strong>{displayLabel}</strong>
                        </span>
                      </button>
                    )
                  })
                : (AMIYA_E2_DEFAULT_FORM_IDS.has(operator.id) ? ['e2'] : ['e1', 'e2']).map(
                    (choice) => (
                      <button
                        key={choice}
                        type="button"
                        className={`pool-appearance-tile${selected === choice ? ' is-selected' : ''}`}
                        aria-pressed={selected === choice}
                        onClick={() => onChoose(choice)}
                      >
                        <AppearanceArt operator={operator} selected={selected === choice}>
                          <PromotionChoiceAvatar operatorId={operator.id} promotionArt={choice} />
                        </AppearanceArt>
                        <span className="pool-appearance-tile__copy">
                          <strong>{choice === 'e1' ? 'Elite 1' : 'Elite 2'}</strong>
                        </span>
                      </button>
                    ),
                  )}
            </div>
          </section>
          {outfits.length > 0 && (
            <section className="pool-appearance-section" aria-labelledby="pool-outfits-heading">
              <h4 id="pool-outfits-heading">Outfits</h4>
              <div className="pool-appearance-grid pool-appearance-grid--skins">
                {outfits
                  .flatMap((skin) =>
                    secondArt.has(skin.id)
                      ? [
                          { skin, artVariant: 1 },
                          { skin, artVariant: 2 },
                        ]
                      : [{ skin, artVariant: 1 }],
                  )
                  .map(({ skin, artVariant }) => {
                    const choice = `skin:${skin.id}${artVariant === 2 ? '::art:2' : ''}`
                    return (
                      <button
                        key={choice}
                        type="button"
                        className={`pool-appearance-tile${selected === choice ? ' is-selected' : ''}`}
                        aria-pressed={selected === choice}
                        onClick={() => onChoose(choice)}
                      >
                        <AppearanceArt operator={operator} selected={selected === choice}>
                          <OutfitChoiceAvatar
                            operatorId={operator.id}
                            skinId={skin.id}
                            artVariant={artVariant}
                            fallbackLabel="?"
                          />
                        </AppearanceArt>
                        <span className="pool-appearance-tile__copy">
                          <ScrollingOutfitName
                            text={
                              skinDisplayName(skin, preferences.gameLocale) +
                              (artVariant === 2 ? ' #2' : '')
                            }
                          />
                          {importedAccount && (
                            <small
                              className={
                                importedAccountOwnsSkin(importedAccount, skin.id)
                                  ? 'pool-appearance-account-state'
                                  : 'pool-appearance-account-state is-unowned'
                              }
                            >
                              {importedAccountOwnsSkin(importedAccount, skin.id)
                                ? 'Owned'
                                : 'Not Owned'}
                            </small>
                          )}
                        </span>
                      </button>
                    )
                  })}
              </div>
            </section>
          )}
        </div>
        <button
          type="button"
          className="pool-appearance-random"
          onClick={() =>
            onChoose(randomOutfitChoice(operator, Math.random, preferences.metadataRegion))
          }
        >
          Random Outfit
        </button>
      </div>
    </div>
  )
  return (
    <ModalLayer labelledBy="pool-appearance-heading" onCancel={onClose}>
      {picker}
    </ModalLayer>
  )
}

export { compareSkinsByRelease, defaultArtChoice }
export default AppearancePicker
