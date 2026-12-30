import { GameArt, OpeningOperator } from './ISStarterDisplay'

import { isVoucherArtUrl } from '../../../../../shared/is-starter/isStarter'

import ClassIcon from '../../../components/common/ClassIcon'

import { KeepButton } from './ISStarterSupport'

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
            <div className="draft-operator-actions is-opening__card-actions">
              {op && (
                <>
                  <button
                    className="draft-operator-action draft-operator-action--pick"
                    type="button"
                    aria-label={`Reroll operator ${index + 1}`}
                    disabled={!ready || keptSlots[index]}
                    onClick={() => rerollOperator(index)}
                  >
                    Reroll
                  </button>
                  <KeepButton
                    label={`operator ${index + 1}`}
                    kept={keptSlots[index]}
                    onClick={() => {
                      clearError()
                      setKeptSlots((values) =>
                        values.map((value, i) => (i === index ? !value : value)),
                      )
                    }}
                  />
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
              {op ? (
                <OpeningOperator
                  op={op}
                  revision={revision}
                  actions={actions}
                  kept={keptSlots[index]}
                  cost={costs[index]}
                />
              ) : (
                <div
                  className="slot-config-card standard-slot-action-card is-opening__voucher-card operator-card operator-card--portrait operator-card--framed"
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
            </div>
          )
        })}
      </div>
      {actionError('operators')}
    </div>
  )
}
