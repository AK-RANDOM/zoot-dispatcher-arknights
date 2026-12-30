interface ConfirmationActionsProps {
  onCancel: () => void
  onConfirm: () => void
  confirmLabel: string
  confirmDisabled?: boolean
  cancelAutoFocus?: boolean
}

export default function ConfirmationActions({
  onCancel,
  onConfirm,
  confirmLabel,
  confirmDisabled = false,
  cancelAutoFocus = false,
}: ConfirmationActionsProps): React.JSX.Element {
  return (
    <div className="confirmation-actions">
      <button
        type="button"
        className="secondary-button"
        autoFocus={cancelAutoFocus}
        onClick={onCancel}
      >
        Cancel
      </button>
      <button
        type="button"
        className="randomize-button"
        disabled={confirmDisabled}
        onClick={onConfirm}
      >
        {confirmLabel}
      </button>
    </div>
  )
}
