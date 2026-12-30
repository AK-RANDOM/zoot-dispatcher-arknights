import useTouchCardActions from '../../hooks/useTouchCardActions'
import ScrollText from '../../components/common/ScrollText'
import { useRef, type ReactNode } from 'react'
import { dailyStoryLine } from './dailyStoryLines'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'
import { dailyChallengeBossUrl } from './dailyChallengeBosses'
import type { dailyChallenges } from './dailyChallenges'
import './DailyChallengePage.css'

export default function DailyChallengeStage({
  challenge,
  children,
  forImage = false,
}: {
  forImage?: boolean
  children?: ReactNode
  challenge: (typeof dailyChallenges)[number]
}): React.JSX.Element {
  const zoomDialog = useRef<HTMLDialogElement>(null)
  const { ref: mapRef, handlers: mapActions } = useTouchCardActions<HTMLDivElement>(!forImage)
  const date = new Date(challenge.date + 'T12:00:00Z')
  const storyLine = dailyStoryLine(challenge.eventTitle)
  const storyPrefix =
    storyLine?.code === 'MS'
      ? 'Main Story: '
      : storyLine
        ? 'Side Story ' + storyLine.code + ': '
        : ''
  const details = (
    <>
      <div
        className={`validation-box daily-challenge-condition${challenge.condition ? '' : ' daily-challenge-condition--regular'}`}
      >
        <h4>
          {challenge.condition
            ? challenge.mode === 'Adverse'
              ? 'Adverse Mode condition'
              : 'Challenge Mode condition'
            : 'Regular Stage'}
        </h4>
        <p>{challenge.condition || 'No additional condition added'}</p>
        {challenge.modifiers.length > 0 && (
          <ul className="daily-challenge-modifiers" aria-label="Selected stage modifiers">
            {challenge.modifiers.map((modifier) => (
              <li key={modifier.id}>
                <strong>{modifier.label}:</strong> {modifier.text}
              </li>
            ))}
          </ul>
        )}
      </div>
      {challenge.bosses.length > 0 && (
        <section className="daily-challenge-bosses" aria-label="Stage bosses">
          <div className="daily-challenge-boss-list">
            {challenge.bosses.map((boss) => (
              <div className="daily-challenge-boss" key={boss.id}>
                <img src={dailyChallengeBossUrl(boss.artwork)} alt={boss.name} />
                <div className="daily-challenge-boss-info">
                  <h4>Boss</h4>
                  <p>{boss.name}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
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
            <ScrollText text={storyPrefix + challenge.eventTitle} forImage={forImage} />
          </p>
          <div className="daily-challenge-stage-title">
            <h3>
              <span className="daily-challenge-stage-id">
                {challenge.stage}
                {(challenge.mode === 'Challenge' || challenge.mode === 'Adverse') && (
                  <span className="daily-challenge-mode-pill">{challenge.mode}</span>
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
              <img
                className="daily-challenge-map"
                src={dailyChallengeMapUrl(challenge.map)}
                alt={challenge.stage + ' map layout'}
              />
              {!forImage && (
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
      {!forImage && (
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
          <img
            src={dailyChallengeMapUrl(challenge.map)}
            alt={challenge.stage + ' enlarged map layout'}
          />
        </dialog>
      )}
    </section>
  )
}
