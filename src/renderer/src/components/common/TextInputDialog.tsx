import ModalLayer from './ModalLayer'
import ConfirmationActions from './ConfirmationActions'
import { useEffect, useId, useRef, useState } from 'react'

export default function TextInputDialog({
  title,
  initialValue = '',
  inputLabel = 'Preset name',
  showInputLabel = false,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  title: string
  initialValue?: string
  inputLabel?: string
  showInputLabel?: boolean
  confirmLabel: string
  onCancel: () => void
  onConfirm: (value: string) => void
}): React.JSX.Element {
  const [value, setValue] = useState(initialValue)
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const submit = (): void => {
    const trimmed = value.trim()
    if (!trimmed) return
    onConfirm(trimmed)
  }

  return (
    <ModalLayer labelledBy="preset-name-dialog-title" onCancel={onCancel}>
      <div className="confirmation-backdrop" role="presentation" onMouseDown={onCancel}>
        <div
          className="confirmation-dialog preset-name-dialog"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <h3 id="preset-name-dialog-title">{title}</h3>
          {showInputLabel && (
            <label className="preset-name-dialog-label" htmlFor={inputId}>
              {inputLabel}
            </label>
          )}
          <input
            id={inputId}
            ref={inputRef}
            className="preset-name-dialog-input"
            value={value}
            aria-label={inputLabel}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
              // Focus returns to the opener during submit. Don't activate it with the same Enter.
              event.preventDefault()
              submit()
            }}
          />
          <ConfirmationActions
            onCancel={onCancel}
            onConfirm={submit}
            confirmLabel={confirmLabel}
            confirmDisabled={!value.trim()}
          />
        </div>
      </div>
    </ModalLayer>
  )
}
