import useISStarterMinicards from './useISStarterMinicards'
import RollSlot from '../../../components/operators/RollSlot'
import { isVoucherSetArtUrl } from '../../../../../shared/is-starter/isStarter'
import {
  GameArt,
  OpeningOperator,
  OpeningSquadDetails,
  OpeningThemeHeading,
} from './ISStarterDisplay'
import {
  startingHopeLabel,
  type OpeningDisplay,
  type SquadShareResult,
} from '../../../components/sharing/squadShare'
import { parseChallengeDate } from '../../daily-challenge/dailyChallenges'
import '../../daily-challenge/DailyISStarter.css'

export default function ISStarterSummary({
  date,
  opening,
  forImage = false,
  startingHope,
}: {
  forImage?: boolean
  startingHope?: number
  date?: string
  opening: OpeningDisplay & Pick<SquadShareResult, 'members'>
}) {
  const compact = useISStarterMinicards()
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
            <b>
              {day.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
              })}
            </b>
          </time>
        )}
        <div className="daily-challenge-detail-label">
          <OpeningThemeHeading theme={theme} forImage={forImage} />
        </div>
      </header>
      <div className="is-opening__columns">
        <div className="is-opening__squad" role="group" aria-label="Opening squad">
          <div className="daily-opening-title">
            <span className="eyebrow">Squad</span>
            <strong>{squad.name}</strong>
          </div>
          <RollSlot roll={forImage ? undefined : date}>
            <OpeningSquadDetails squad={squad} />
          </RollSlot>
        </div>
        <div className="is-opening__recruitment">
          <div className="daily-opening-heading">
            <GameArt key={voucher.id} src={isVoucherSetArtUrl(voucher.id)} alt="" />
            <div className="daily-opening-title">
              <span className="eyebrow">Voucher set</span>
              <strong>{voucher.name}</strong>
              {startingHope != null && <span>{startingHopeLabel(startingHope)}</span>}
            </div>
          </div>
          <div className="is-opening__recruitment-details">
            <div
              className={`squad-grid is-opening__operators${forImage ? ' squad-share-grid squad-share-grid--is-opening' : ''}`}
              aria-label="Opening operators"
            >
              {members.map((op, i) => (
                <div className="squad-slot" key={i}>
                  <RollSlot roll={forImage ? undefined : date}>
                    {op ? (
                      <OpeningOperator
                        compact={compact}
                        forImage={forImage}
                        op={op}
                        revision={date ?? theme.id}
                        cost={costs[i]}
                      />
                    ) : (
                      <span role="status">Operator data unavailable</span>
                    )}
                  </RollSlot>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
