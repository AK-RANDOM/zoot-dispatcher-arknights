import useISStarterMinicards from './useISStarterMinicards'
import RollSlot from '../../../components/operators/RollSlot'
import LockedOperatorCard from '../../../components/operators/LockedOperatorCard'
import { useCardDesign } from '../../../persistence/cardDesignPreferences'
import { GameArt, OpeningOperator } from './ISStarterDisplay'

import { isVoucherArtUrl } from '../../../../../shared/is-starter/isStarter'

import ClassIcon from '../../../components/common/ClassIcon'

type Props = Pick<
  ReturnType<typeof import('./useISStarterSession').default>,
  | 'actionError'
  | 'classes'
  | 'clearError'
  | 'clearOperator'
  | 'costs'
  | 'current'
  | 'keptSlots'
  | 'randomVouchers'
  | 'rerollOperator'
  | 'revision'
  | 'setKeptSlots'
  | 'setPicker'
  | 'themeId'
> & { ready: Parameters<typeof import('./useISStarterSession').default>[0]['ready'] }
export default function ISStarterRecruitment({
  actionError,
  classes,
  clearError,
  clearOperator,
  costs,
  current,
  keptSlots,
  randomVouchers,
  ready,
  rerollOperator,
  revision,
  setKeptSlots,
  setPicker,
  themeId,
}: Props): React.JSX.Element {
  const compact = useISStarterMinicards()
  const locked = useCardDesign() === 'locked'
  return (
    <div className="is-opening__recruitment-details">
      {actionError('voucher')}
      <div
        className="squad-grid is-opening__operators"
        aria-label="Opening operators"
        aria-live="polite"
      >
        {Array.from({ length: 3 }, (_, index) => {
          const op = current[index]
          const operatorClass = classes[index] || undefined
          const actions = (
            <div
              className={
                locked
                  ? 'draft-operator-actions'
                  : 'draft-operator-actions is-opening__card-actions'
              }
            >
              {op && (
                <>
                  <button
                    className="draft-operator-action draft-operator-action--pick"
                    type="button"
                    title="Reroll"
                    aria-label={`Reroll operator ${index + 1}`}
                    disabled={!ready || keptSlots[index]}
                    onClick={() => rerollOperator(index)}
                  >
                    Reroll
                  </button>
                  <button
                    type="button"
                    className="draft-operator-action"
                    aria-label={`${keptSlots[index] ? 'Release' : 'Keep'} operator ${index + 1}`}
                    aria-pressed={keptSlots[index]}
                    onClick={() => {
                      clearError()
                      setKeptSlots((values) =>
                        values.map((value, i) => (i === index ? !value : value)),
                      )
                    }}
                  >
                    {keptSlots[index] ? 'Release' : 'Keep'}
                  </button>
                </>
              )}
              {op ? (
                <button
                  className="draft-operator-action danger-button"
                  type="button"
                  aria-label={`Clear operator for slot ${index + 1}`}
                  disabled={keptSlots[index]}
                  onClick={() => clearOperator(index)}
                >
                  Clear
                </button>
              ) : (
                operatorClass && (
                  <button
                    className="draft-operator-action"
                    type="button"
                    aria-label={`Pick operator for slot ${index + 1}`}
                    disabled={!ready || keptSlots[index]}
                    onClick={() => setPicker({ kind: 'operator', slot: index })}
                  >
                    Pick
                  </button>
                )
              )}
              {randomVouchers && !op && (
                <button
                  className={`draft-operator-action ${operatorClass ? 'danger-button' : 'is-opening__voucher-action'}`}
                  type="button"
                  aria-label={`${operatorClass ? 'Clear voucher' : 'Voucher'} for slot ${index + 1}`}
                  disabled={keptSlots[index]}
                  onClick={() =>
                    operatorClass
                      ? clearOperator(index, true)
                      : setPicker({ kind: 'class', slot: index })
                  }
                >
                  {operatorClass ? 'Clear' : 'Voucher'}
                </button>
              )}
            </div>
          )
          return (
            <div className="squad-slot" key={index}>
              <RollSlot roll={(op?.id ?? 'vacant') + ':' + revision[index]}>
                {op ? (
                  <OpeningOperator
                    compact={compact}
                    op={op}
                    revision={revision[index]}
                    actions={actions}
                    kept={keptSlots[index]}
                    cost={costs[index]}
                  />
                ) : locked ? (
                  <LockedOperatorCard
                    compact={compact}
                    label={(operatorClass ?? 'Random') + ' Voucher'}
                    info={
                      <span className="locked-card-placeholder" aria-hidden="true">
                        ZOOT
                      </span>
                    }
                    overlay={actions}
                    artwork={
                      <>
                        <div className="is-opening__voucher-image">
                          <GameArt
                            key={themeId + operatorClass}
                            src={isVoucherArtUrl(themeId, operatorClass)}
                            alt={(operatorClass ?? 'Recruitment') + ' voucher'}
                          />
                        </div>
                        {operatorClass && (
                          <ClassIcon operatorClass={operatorClass} className="locked-card-class" />
                        )}
                      </>
                    }
                  />
                ) : (
                  <div
                    className={`slot-config-card standard-slot-action-card is-opening__voucher-card operator-card operator-card--portrait operator-card--framed${compact ? ' operator-card--mini' : ''}`}
                    tabIndex={0}
                    aria-label={`Slot ${index + 1}: ${operatorClass ?? 'Choose voucher'}`}
                  >
                    <div className="is-opening__voucher-image">
                      <GameArt
                        key={`${themeId}:${operatorClass}`}
                        src={isVoucherArtUrl(themeId, operatorClass)}
                        alt={`${operatorClass ?? 'Recruitment'} voucher`}
                      />
                    </div>
                    {operatorClass ? (
                      <ClassIcon
                        operatorClass={operatorClass}
                        className="operator-card__class-icon"
                      />
                    ) : (
                      <span className="operator-card__class-icon">{index + 1}</span>
                    )}
                    <div className="operator-card__caption">
                      <div className="operator-card__name-viewport">
                        <strong>
                          <span className="operator-card__name-text">
                            {operatorClass ?? 'Choose voucher'}
                          </span>
                        </strong>
                      </div>
                    </div>
                    <div className="standard-slot-actions-overlay">{actions}</div>
                  </div>
                )}
              </RollSlot>
            </div>
          )
        })}
      </div>
      {actionError('operators')}
    </div>
  )
}
