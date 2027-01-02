import DispatchModeIcon from '../../../components/dispatch/DispatchModeIcon'
import ModalLayer from '../../../components/common/ModalLayer'
import type { GarrisonStage } from '../../../../../shared/garrison/garrison'

export default function GarrisonSquadMethodDialog({
  stage,
  onNameChange,
  onSelect,
  onCancel,
  includeManual,
}: {
  stage: GarrisonStage
  onNameChange: (name: string) => void
  onSelect: (method: 'manual' | 'standard' | 'draft') => void
  onCancel: () => void
  includeManual: boolean
}): React.JSX.Element {
  return (
    <ModalLayer labelledBy="garrison-squad-method-title" onCancel={onCancel}>
      <div className="confirmation-backdrop" role="presentation" onMouseDown={onCancel}>
        <section
          className="confirmation-dialog garrison-squad-method-dialog"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <h3 id="garrison-squad-method-title">
            {includeManual
              ? 'Create Garrison squad'
              : 'Generate Garrison squad · ' + (stage.name.trim() || 'Untitled Stage')}
          </h3>
          {includeManual && (
            <label className="garrison-squad-method-name">
              Stage name
              <input
                autoFocus
                value={stage.name}
                onChange={(event) => onNameChange(event.target.value)}
              />
            </label>
          )}
          <div className="garrison-squad-methods">
            {includeManual && (
              <button type="button" className="secondary-button" onClick={() => onSelect('manual')}>
                <DispatchModeIcon mode="manual" />
                <strong>Manual Selection</strong>
                <span>Choose operators in the stage editor.</span>
              </button>
            )}
            <button type="button" className="secondary-button" onClick={() => onSelect('standard')}>
              <DispatchModeIcon mode="standard" />
              <strong>Standard Dispatch</strong>
              <span>Generate a squad in the Standard tab.</span>
            </button>
            <button type="button" className="secondary-button" onClick={() => onSelect('draft')}>
              <DispatchModeIcon mode="draft" />
              <strong>Draft</strong>
              <span>Build a squad in the Draft tab.</span>
            </button>
          </div>
          <div className="confirmation-actions">
            <button type="button" className="secondary-button" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </section>
      </div>
    </ModalLayer>
  )
}
