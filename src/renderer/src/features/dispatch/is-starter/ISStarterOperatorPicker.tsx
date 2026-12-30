import ModalLayer from '../../../components/common/ModalLayer'

import { operatorClasses } from '../../../../../shared/operators/operator'

import OperatorSelector from '../../../components/operators/OperatorSelector'

import ClassPickerOption from '../../../components/common/ClassPickerOption'

type Model = ReturnType<typeof import('./useISStarterSession').default>
type Props = Pick<
  Model,
  | 'classes'
  | 'clearError'
  | 'current'
  | 'operatorOptions'
  | 'selectOperator'
  | 'setKeptSlots'
  | 'setPicker'
  | 'setSelected'
  | 'setVoucherChoices'
> & { picker: NonNullable<Model['picker']> }
export default function ISStarterOperatorPicker({
  classes,
  clearError,
  current,
  operatorOptions,
  picker,
  selectOperator,
  setKeptSlots,
  setPicker,
  setSelected,
  setVoucherChoices,
}: Props): React.JSX.Element {
  return (
    <ModalLayer labelledBy="is-opening-picker-title" onCancel={() => setPicker(null)}>
      <div className="slot-editor-backdrop" role="presentation" onMouseDown={() => setPicker(null)}>
        <div
          className="slot-editor garrison-operator-picker"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="slot-editor-heading">
            <div>
              <p className="eyebrow">
                SLOT {picker.slot + 1} · {classes[picker.slot] || 'RECRUITMENT'}
              </p>
              <h3 id="is-opening-picker-title">
                {picker.kind === 'class' ? 'Select Class Voucher' : 'Add Operator'}
              </h3>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Close operator picker"
              onClick={() => setPicker(null)}
            >
              ×
            </button>
          </div>
          {picker.kind === 'class' ? (
            <div className="slot-editor-section is-opening__class-picker">
              {operatorClasses.map((value) => (
                <ClassPickerOption
                  className="operator-selector-option is-opening__class-option"
                  key={value}
                  operatorClass={value}
                  aria-label={value}
                  type="button"
                  onClick={() => {
                    setVoucherChoices((values) =>
                      values.map((c, i) => (i === picker.slot ? value : c)),
                    )
                    setSelected(current.map((op, i) => (i === picker.slot ? null : op)))
                    setKeptSlots((slots) =>
                      slots.map((value, i) => (i === picker.slot ? false : value)),
                    )
                    setPicker(null)
                    clearError()
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="garrison-operator-picker-search">
              <OperatorSelector
                allowShowAll
                options={operatorOptions}
                valueKey={null}
                includeInternalId={false}
                placeholder="Search eligible operators…"
                onSelect={(option) => {
                  if (!option || option.disabled) return
                  selectOperator(option.operator, picker.slot, true)
                  setPicker(null)
                }}
              />
            </div>
          )}
          <div className="slot-editor-actions">
            <button type="button" className="secondary-button" onClick={() => setPicker(null)}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </ModalLayer>
  )
}
