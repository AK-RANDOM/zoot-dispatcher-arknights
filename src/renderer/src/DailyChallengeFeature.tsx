import DailyChallengeCalendar from './DailyChallengeCalendar'
import { useState } from 'react'
import type { Operator } from '../../shared/operator'
import OperatorCard from './OperatorCard'
import { DraftEmptySlotFrame } from './DraftSquadGrid'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'
import { challengeByDate, initialChallengeDate } from './dailyChallenges'
import DailyChallengeStage from './DailyChallengeStage'
import SquadShareButton from './SquadShareButton'
import type { SquadShareResult } from './squadShare'
import { dailyLogStatus } from './dailyChallengeLog'
import DailyChallengeEvidence from './DailyChallengeEvidence'
import { useDailyChallengeLog } from './useDailyChallengeLog'
import './DailyChallengeFeature.css'

export default function DailyChallengeFeature({
  operators,
}: {
  operators: readonly Operator[]
}): React.JSX.Element {
  const [date, setDate] = useState(initialChallengeDate)
  const { entries, setCompleted } = useDailyChallengeLog()
  const [saveError, setSaveError] = useState('')
  const challenge = challengeByDate.get(date)!
  const byId = new Map(operators.map((operator) => [operator.id, operator]))
  const completed = dailyLogStatus(entries, date) === 'Cleared'
  const members = challenge.squad.map((member) => byId.get(member.id) ?? null)
  const shareResult: SquadShareResult | null = members.every((member) => member !== null)
    ? {
        mode: 'Daily Challenge',
        generatedAt: new Date(),
        members,
        daily: {
          date,
          stage: challenge.stage,
          name: challenge.name,
          mode: challenge.mode,
          event: challenge.eventTitle,
          condition: challenge.condition ?? '',
          modifiers: challenge.modifiers,
          mapUrl: dailyChallengeMapUrl(challenge.map),
          bosses: challenge.bosses.map((boss) => boss.name),
          completed,
        },
      }
    : null
  return (
    <section className="panel squad-panel daily-challenge-panel" aria-label="Daily Challenge">
      <DailyChallengeCalendar date={date} onChange={setDate} entries={entries} />
      <div className="daily-challenge-actions">
        <DailyChallengeEvidence completed={completed} />
        <label className="daily-challenge-complete" title="Mark day completed">
          <input
            type="checkbox"
            aria-label="Mark day completed"
            checked={completed}
            onChange={(event) => {
              setSaveError(
                setCompleted(date, event.target.checked)
                  ? ''
                  : 'Could not save completion. Please try again.',
              )
            }}
          />
          <span aria-hidden="true">✓</span>
        </label>
        <SquadShareButton result={shareResult} label="Share Daily Challenge" />
      </div>
      {saveError && <p role="alert">{saveError}</p>}
      <DailyChallengeStage challenge={challenge} />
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
                  aria-label={`Squad slot ${index + 1} locked`}
                >
                  <DraftEmptySlotFrame slotNumber={index + 1} variant="expandable" label="Locked" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
