import { useCardDesign } from '../../persistence/cardDesignPreferences'
import RollSlot from '../../components/operators/RollSlot'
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
  const locked = useCardDesign() === 'locked'
  const byId = operatorIndex(operators).byId
  return (
    <div
      className={forImage ? 'squad-grid squad-share-grid' : 'squad-grid squad-grid--responsive'}
      aria-label="Challenge squad"
    >
      {Array.from({ length: 12 }, (_, index) => {
        const member = challenge.squad[index]
        const operator = member ? byId.get(member.id) : undefined
        return (
          <div className="squad-slot" key={index}>
            <RollSlot roll={forImage ? undefined : challenge.date}>
              {operator ? (
                <OperatorCard
                  forceCompact={!forImage}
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
                  className={
                    locked ? 'daily-locked-slot' : 'disabled-slot disabled-slot--shared-frame'
                  }
                  aria-label={`Squad slot ${index + 1} locked`}
                >
                  <DraftEmptySlotFrame slotNumber={index + 1} variant="locked" label="Locked" />
                </div>
              )}
            </RollSlot>
          </div>
        )
      })}
    </div>
  )
}
