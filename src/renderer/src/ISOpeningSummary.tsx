import { isThemeAvatarUrl, isVoucherSetArtUrl } from '../../shared/isOpening'
import { GameArt, OpeningOperator, OpeningSquadDetails } from './ISOpeningDisplay'
import type { OpeningDisplay, SquadShareResult } from './squadShare'
import { parseChallengeDate } from './dailyChallenges'
import DailyChallengeText from './DailyChallengeText'
import './ISDailyOpening.css'

export default function ISOpeningSummary({
  date,
  opening,
  forImage = false,
}: {
  forImage?: boolean
  date?: string
  opening: OpeningDisplay & Pick<SquadShareResult, 'members'>
}) {
  const { theme, squad, voucher, members, costs } = opening
  const day = date ? parseChallengeDate(date) : null
  return (
    <section
      className="is-opening daily-opening"
      aria-label={day ? 'Daily IS opening' : 'IS opening'}
    >
      <header className="daily-challenge-detail-heading">
        {day && (
          <time className="daily-challenge-detail-date" dateTime={date}>
            <span>{day.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
            <b>{day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</b>
          </time>
        )}
        <div className="daily-challenge-detail-label">
          <div className="daily-opening-heading daily-opening-theme" key={theme.id}>
            <GameArt key={theme.id} src={isThemeAvatarUrl(theme)} alt="" />
            <div className="daily-opening-title">
              <p className="eyebrow">
                <DailyChallengeText
                  text={`Integrated Strategies ${theme.number}`}
                  forImage={forImage}
                />
              </p>
              <h3>
                <DailyChallengeText text={theme.name} forImage={forImage} />
              </h3>
            </div>
          </div>
        </div>
      </header>
      <div className="is-opening__columns">
        <div className="is-opening__squad" role="group" aria-label="Opening squad">
          <div className="daily-opening-title">
            <span className="eyebrow">Squad</span>
            <strong>{squad.name}</strong>
          </div>
          <OpeningSquadDetails squad={squad} />
        </div>
        <div className="is-opening__recruitment">
          <div className="daily-opening-heading">
            <GameArt key={voucher.id} src={isVoucherSetArtUrl(voucher.id)} alt="" />
            <div className="daily-opening-title">
              <span className="eyebrow">Voucher set</span>
              <strong>{voucher.name}</strong>
            </div>
          </div>
          <div className="is-opening__recruitment-details">
            <div
              className={`squad-grid is-opening__operators${forImage ? ' squad-share-grid squad-share-grid--is-opening' : ''}`}
              aria-label="Opening operators"
            >
              {members.map((op, i) => (
                <div className="squad-slot" key={i}>
                  {op ? (
                    <OpeningOperator
                      forImage={forImage}
                      op={op}
                      revision={date ?? theme.id}
                      cost={costs[i]}
                    />
                  ) : (
                    <span role="status">Operator data unavailable</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
