import ModalLayer from '../../../components/common/ModalLayer'
import type { DraftConfirmationCopy } from './draftConfirmation'
import '../../../app/AppDialogs.css'

interface DraftConfirmationDialogProps {
  copy: DraftConfirmationCopy
  suppressSession: boolean
  onSuppressSessionChange: (value: boolean) => void
  allowSuppression?: boolean
  onCancel: () => void
  onConfirm: () => void
}

export default function DraftConfirmationDialog({
  copy,
  suppressSession,
  onSuppressSessionChange,
  allowSuppression = true,
  onCancel,
  onConfirm,
}: DraftConfirmationDialogProps): React.JSX.Element {
  return (
    <ModalLayer
      labelledBy="draft-confirmation-title"
      describedBy="draft-confirmation-body"
      onCancel={onCancel}
    >
      <div className="confirmation-backdrop" role="presentation" onMouseDown={onCancel}>
        <div
          className="confirmation-dialog draft-confirmation-dialog"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <h3 id="draft-confirmation-title">{copy.title}</h3>
          <p id="draft-confirmation-body">{copy.body}</p>
          {allowSuppression && (
            <label className="confirmation-checkbox">
              <input
                type="checkbox"
                checked={suppressSession}
                onChange={(event) => onSuppressSessionChange(event.target.checked)}
              />
              <span>{copy.suppressionLabel}</span>
            </label>
          )}
          <div className="confirmation-actions">
            <button type="button" className="secondary-button" autoFocus onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="randomize-button" onClick={onConfirm}>
              {copy.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </ModalLayer>
  )
}
