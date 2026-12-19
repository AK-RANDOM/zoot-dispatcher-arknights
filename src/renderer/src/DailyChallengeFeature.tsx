import DailyChallengeCalendar from './DailyChallengeCalendar'
import { useState } from 'react'
import type { Operator } from '../../shared/operator'
import OperatorCard from './OperatorCard'
import { DraftEmptySlotFrame } from './DraftSquadGrid'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'
import { dailyChallengeBossUrl } from './dailyChallengeBosses'
import { challengeByDate, initialChallengeDate } from './dailyChallenges'
import { dailyStoryLine } from './dailyStoryLines'
import './DailyChallengeFeature.css'

export default function DailyChallengeFeature({
  operators,
}: {
  operators: readonly Operator[]
}): React.JSX.Element {
  const [date, setDate] = useState(initialChallengeDate)
  const challenge = challengeByDate.get(date)!
  const storyLine = dailyStoryLine(challenge.eventTitle)
  const byId = new Map(operators.map((operator) => [operator.id, operator]))
  return (
    <section className="panel squad-panel daily-challenge-panel" aria-label="Daily Challenge">
      <DailyChallengeCalendar date={date} onChange={setDate} />
      <p className="validation-box daily-challenge-warning" role="note">
        <span className="daily-challenge-warning-icon" aria-hidden="true">
          !
        </span>
        <span>The stage is not extensively tested, it might be impossible to clear</span>
      </p>
      <div className="squad-grid squad-grid--responsive" aria-label="Challenge squad">
        {Array.from({ length: 12 }, (_, index) => {
          const member = challenge.squad[index]
          const operator = member ? byId.get(member.id) : undefined
          return (
            <div className="squad-slot" key={index}>
              {operator ? (
                <OperatorCard
                  responsiveCompact
                  operator={operator}
                  replayOnRandomize={false}
                  animationKey={date}
                />
              ) : member ? (
                <div className="daily-challenge-missing">
                  {member.name}
                  <br />
                  Operator data unavailable
                </div>
              ) : (
                <div
                  className="disabled-slot disabled-slot--shared-frame"
                  aria-label={`Squad slot ${index + 1} empty`}
                >
                  <DraftEmptySlotFrame slotNumber={index + 1} variant="valid" label="Empty" />
                </div>
              )}
            </div>
          )
        })}
      </div>
      <section className="daily-challenge-stage" aria-label="Selected stage">
        <img
          className="daily-challenge-map"
          src={dailyChallengeMapUrl(challenge.map)}
          alt={challenge.stage + ' map layout'}
        />
        <div className="daily-challenge-stage-info">
          <div className="daily-challenge-stage-title">
            <h3>
              {challenge.stage} - {challenge.name}
            </h3>
            {(challenge.mode === 'Challenge' || challenge.mode === 'Adverse') && (
              <span className="daily-challenge-mode-pill">{challenge.mode}</span>
            )}
          </div>
          <p className="daily-challenge-stage-subtitle">
            {storyLine && (
              <img
                className="daily-challenge-story-icon"
                src={storyLine.icon}
                alt=""
                aria-hidden="true"
              />
            )}
            <span>
              {storyLine
                ? storyLine.code === 'MS'
                  ? 'Main Story: '
                  : 'Story Line ' + storyLine.code + ': '
                : ''}
              {challenge.eventTitle}
            </span>
          </p>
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
        </div>
      </section>
    </section>
  )
}
