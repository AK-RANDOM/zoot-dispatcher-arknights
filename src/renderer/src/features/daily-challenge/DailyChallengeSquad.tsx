import { operatorIndex } from '../../../../shared/operators/operatorIndex'
import type { Operator } from '../../../../shared/operators/operator'
import type { dailyChallenges } from './dailyChallenges'
import OperatorCard from '../../components/operators/OperatorCard'
import { DraftEmptySlotFrame } from '../dispatch/draft/DraftSquadGrid'

export default function DailyChallengeSquad({
  challenge,
  operators,
  forImage = false,
}: {
  challenge: (typeof dailyChallenges)[number]
  operators: readonly Operator[]
  forImage?: boolean
}): React.JSX.Element {
  const byId = operatorIndex(operators).byId
  return (
    <div className="squad-grid squad-grid--responsive" aria-label="Challenge squad">
      {Array.from({ length: 12 }, (_, index) => {
        const member = challenge.squad[index]
        const operator = member ? byId.get(member.id) : undefined
        return (
          <div className="squad-slot" key={index}>
            {operator ? (
              <OperatorCard
                forceCompact
                operator={operator}
                replayOnRandomize={false}
                animationKey={challenge.date}
                showPersonalProgression={!forImage}
                scrollName={!forImage}
              />
            ) : member ? (
              <div className="daily-challenge-missing">
                {member.name ?? member.id}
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
  )
}
