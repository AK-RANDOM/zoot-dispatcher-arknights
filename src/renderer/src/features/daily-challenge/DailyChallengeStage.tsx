import { useInterfaceLanguage } from '../../app/interfaceLanguage'
import { useStageText } from './stageLanguage'
import useTouchCardActions from '../../hooks/useTouchCardActions'
import useImageRecovery from '../../hooks/useImageRecovery'
import ScrollText from '../../components/common/ScrollText'
import { useState, useRef, type ReactNode } from 'react'
import { dailyStoryLine } from './dailyStoryLines'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'
import RollSlot, { useRollReady } from '../../components/operators/RollSlot'

import type { dailyChallenges } from './dailyChallenges'
import './DailyChallengePage.css'

function StageMap({ map, stage }: { map: ReturnType<typeof useImageRecovery>; stage: string }) {
  const [loaded, setLoaded] = useState(false)
  useRollReady(!map.src || loaded)
  return map.src ? (
    <img
      className="daily-challenge-map"
      fetchPriority="high"
      loading="eager"
      {...map}
      onLoad={() => setLoaded(true)}
      alt={stage + ' map layout'}
    />
  ) : (
    <span className="daily-challenge-map-unavailable">Artwork unavailable</span>
  )
}
function ConditionInfo({ text, label }: { text: string; label: string }) {
  const [open, setOpen] = useState(false)
  return (
    <button
      type="button"
      className="daily-condition-info"
      aria-label={label}
      aria-expanded={open}
      aria-describedby="daily-condition-text"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setOpen(true)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setOpen(false)
      }}
      onClick={(e) =>
        setOpen(
          e.detail && e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'mouse'
            ? true
            : !open,
        )
      }
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      i
      <span role="tooltip" id="daily-condition-text" hidden={!open}>
        {text}
      </span>
    </button>
  )
}
export default function DailyChallengeStage({
  challenge: canonical,
  children,
  forImage = false,
}: {
  forImage?: boolean
  children?: ReactNode
  challenge: (typeof dailyChallenges)[number]
}): React.JSX.Element {
  const { t } = useInterfaceLanguage()
  const challenge = useStageText(canonical)!
  const zoomDialog = useRef<HTMLDialogElement>(null)
  const map = useImageRecovery(dailyChallengeMapUrl(challenge.map))
  const canZoom = !forImage && !!map.src
  const { ref: mapRef, handlers: mapActions } = useTouchCardActions<HTMLDivElement>(canZoom)
  const date = new Date(challenge.date + 'T12:00:00Z')
  const storyLine = dailyStoryLine(canonical.eventTitle)
  const storyTitle =
    storyLine?.code === 'MS'
      ? t('daily.story', { event: challenge.eventTitle })
      : storyLine
        ? t('daily.side', { event: challenge.eventTitle, code: storyLine.code })
        : challenge.eventTitle
  const details = (
    <>
      {(forImage || !challenge.condition) && (
        <div
          className={`validation-box daily-challenge-condition${challenge.condition ? '' : ' daily-challenge-condition--regular'}`}
        >
          <h4>
            {challenge.condition
              ? challenge.mode === 'Adverse'
                ? t('daily.adverse')
                : t('daily.challenge')
              : t('daily.regular')}
          </h4>
          <p>{challenge.condition || t('daily.regularHint')}</p>
        </div>
      )}
      {challenge.modifiers.length > 0 && (
        <ul className="daily-challenge-modifiers" aria-label="Selected stage modifiers">
          {challenge.modifiers.map((modifier) => (
            <li key={modifier.id}>
              <strong>{modifier.label}:</strong> {modifier.text}
            </li>
          ))}
        </ul>
      )}
    </>
  )
  return (
    <section className="daily-challenge-stage" aria-label="Selected stage">
      <header className="daily-challenge-detail-heading">
        <time dateTime={challenge.date} className="daily-challenge-detail-date">
          <span>
            {date.toLocaleDateString('en-US', {
              weekday: 'short',
              timeZone: 'UTC',
            })}
          </span>
          <b>
            {date.toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              timeZone: 'UTC',
            })}
          </b>
        </time>
        <div className="daily-challenge-detail-label">
          <p className="eyebrow">
            {storyLine && (
              <img
                className="daily-challenge-story-icon"
                src={storyLine.icon}
                alt=""
                aria-hidden="true"
              />
            )}
            <ScrollText text={storyTitle} forImage={forImage} />
          </p>
          <div className="daily-challenge-stage-title">
            <h3>
              <span className="daily-challenge-stage-id">
                {challenge.stage}
                {(challenge.mode === 'Challenge' || challenge.mode === 'Adverse') && (
                  <span className="daily-challenge-mode-pill">
                    {challenge.mode}
                    {!forImage && challenge.condition && (
                      <ConditionInfo
                        key={challenge.date}
                        label={
                          challenge.mode === 'Adverse' ? t('daily.adverse') : t('daily.challenge')
                        }
                        text={challenge.condition}
                      />
                    )}
                  </span>
                )}
              </span>
              <small>
                <ScrollText text={challenge.name} forImage={forImage} />
              </small>
            </h3>
          </div>
        </div>
      </header>
      <div className="daily-challenge-detail-body">
        <div className="daily-challenge-media-row">
          <div className="daily-challenge-stage-info">
            <div ref={mapRef} {...mapActions} className="daily-challenge-map-frame">
              <RollSlot roll={forImage ? undefined : challenge.date}>
                <StageMap map={map} stage={challenge.stage} />
              </RollSlot>
              {canZoom && (
                <div className="daily-challenge-map-actions draft-operator-actions">
                  <button
                    type="button"
                    className="daily-challenge-map-zoom draft-operator-action draft-operator-action--pick"
                    aria-label={'Zoom ' + challenge.stage + ' map'}
                    onClick={() => zoomDialog.current?.showModal()}
                  >
                    Zoom
                  </button>
                </div>
              )}
            </div>
            {!forImage && details}
          </div>
          {children}
        </div>
        {forImage && details}
      </div>
      {canZoom && (
        <dialog
          ref={zoomDialog}
          className="daily-challenge-map-dialog"
          aria-label={challenge.stage + ' enlarged map'}
        >
          <form method="dialog">
            <strong>
              {challenge.stage} — {challenge.name}
            </strong>
            <button type="submit" className="secondary-button">
              Close
            </button>
          </form>
          <img {...map} alt={challenge.stage + ' enlarged map layout'} />
        </dialog>
      )}
    </section>
  )
}
