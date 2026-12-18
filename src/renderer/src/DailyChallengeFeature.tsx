import { useState } from 'react'
import type { Operator } from '../../shared/operator'
import OperatorCard from './OperatorCard'
import challenges from './decemberDailyChallenges.json'
import './DailyChallengeFeature.css'

export function initialChallengeDay(now = new Date()): number {
  return now.getFullYear() === 2026 && now.getMonth() === 11 ? now.getDate() : 1
}

export default function DailyChallengeFeature({
  operators,
}: {
  operators: readonly Operator[]
}): React.JSX.Element {
  const [day, setDay] = useState(initialChallengeDay)
  const challenge = challenges.calendar[day - 1]
  const byId = new Map(operators.map((operator) => [operator.id, operator]))
  return (
    <section className="panel squad-panel daily-challenge-panel" aria-label="Daily Challenge">
      <header className="daily-challenge-heading">
        <h2>Daily Challenge</h2>
        <label>
          December 2026
          <select value={day} onChange={(event) => setDay(Number(event.target.value))}>
            {challenges.calendar.map((entry) => (
              <option key={entry.day} value={entry.day}>
                December {entry.day}
              </option>
            ))}
          </select>
        </label>
      </header>
      <p className="daily-challenge-warning" role="note">
        The stage is not extensively tested, it might be impossible to clear
      </p>
      <p>{challenges.objective}</p>
      <div className="squad-grid squad-grid--responsive" aria-label="Challenge squad">
        {challenge.squad.map((member) => {
          const operator = byId.get(member.id)
          return (
            <div className="squad-slot" key={member.id}>
              {operator ? (
                <OperatorCard
                  responsiveCompact
                  operator={operator}
                  replayOnRandomize={false}
                  animationKey={day}
                />
              ) : (
                <div className="daily-challenge-missing">
                  {member.name}
                  <br />
                  Operator data unavailable
                </div>
              )}
            </div>
          )
        })}
      </div>
      <section className="daily-challenge-stage" aria-label="Selected stage">
        <h3>
          {challenge.stage} — {challenge.name}
        </h3>
        <p>
          {challenge.eventTitle} · {challenge.mode}
        </p>
        <p className="daily-challenge-description">{challenge.baseDescription}</p>
        {challenge.condition && (
          <div>
            <h4>{challenge.mode === 'Adverse' ? 'Adverse Mode' : 'Challenge Mode'} condition</h4>
            <p>{challenge.condition}</p>
          </div>
        )}
      </section>
      {challenge.requirements.length > 0 && (
        <section aria-label="Required skills and modules">
          <h3>Required skills and modules</h3>
          <ul>
            {challenge.requirements.map((requirement) => (
              <li key={requirement.name}>
                {requirement.name}: Skill {requirement.skill}
                {requirement.module ? `, ${requirement.module}` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p>{challenges.investment}</p>
    </section>
  )
}
