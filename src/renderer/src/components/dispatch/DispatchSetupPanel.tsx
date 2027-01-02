import { isStarterTabLabel } from './DispatchModeIcon'
import ScrollText from '../common/ScrollText'
import { useId, useRef, useState, type ReactNode } from 'react'
import { slidersIconPath } from '../common/slidersIcon'
import './DispatchSetupPanel.css'

type DispatchMode = 'standard' | 'draft' | 'garrison' | 'is-opening'

export interface SetupActions {
  onOpen: () => void
  onCancel: () => void
  onApply: () => boolean | Promise<boolean>
  disabled?: boolean
  error?: string | null
}

const titles: Record<DispatchMode, string> = {
  standard: 'Standard',
  draft: 'Draft',
  garrison: 'Garrison',
  'is-opening': isStarterTabLabel,
}

export default function DispatchSetupPanel({
  mode,
  setup,
  summary,
  actions,
  secondaryActions,
  headingAction,
  submenu,
  extraTabs = [],
  children,
}: {
  mode: DispatchMode
  setup?: SetupActions
  summary: { heading: string; detail: string; hint?: string }
  actions: ReactNode
  secondaryActions?: ReactNode
  headingAction?: ReactNode
  extraTabs?: { label: string; disabled?: boolean; content: ReactNode }[]
  submenu?: ReactNode
  children: ReactNode
}): React.JSX.Element {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  // Remount nested editors on close so unsubmitted local input never survives a session.
  const [session, setSession] = useState(0)
  const [selected, setSelected] = useState(0)
  const tabs = [{ label: 'General', disabled: false, content: children }, ...extraTabs]
  const active = tabs[selected] && !tabs[selected].disabled ? selected : 0
  function close() {
    setSelected(0)
    dialog.current?.close()
    setSession((n) => n + 1)
  }
  function cancel() {
    setup?.onCancel()
    close()
  }
  async function apply() {
    if (!setup || (await setup.onApply())) close()
  }

  return (
    <div className="dispatch-setup" data-mode={mode}>
      <div className="dispatch-setup__bar">
        <div className="dispatch-setup__heading">
          <div className="dispatch-setup__summary">
            <strong>
              <ScrollText
                isTheme={mode === 'is-opening'}
                key={summary.heading}
                text={summary.heading}
              />
            </strong>
            <span title={summary.hint}>
              <ScrollText key={summary.detail} text={summary.detail} />
            </span>
          </div>
          {headingAction}
        </div>
        <div className="dispatch-setup__actions">
          {secondaryActions && (
            <div className="dispatch-setup__secondary-actions">{secondaryActions}</div>
          )}
          <button
            type="button"
            className="secondary-button dispatch-setup__toggle"
            aria-label="Setup"
            title="Setup"
            aria-haspopup="dialog"
            aria-controls={id}
            disabled={setup?.disabled}
            onClick={() => {
              setup?.onOpen()
              dialog.current?.showModal()
              dialog.current?.querySelector('.dispatch-setup__body')?.scrollTo(0, 0)
            }}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={slidersIconPath} />
            </svg>
            Setup
          </button>
          {actions}
        </div>
      </div>
      <dialog
        ref={dialog}
        id={id}
        aria-labelledby={id + '-title'}
        className="setup-dialog"
        onCancel={(event) => {
          event.preventDefault()
          cancel()
        }}
      >
        <header>
          <h2 id={id + '-title'}>
            <svg
              aria-hidden="true"
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={slidersIconPath} />
            </svg>
            {titles[mode]} setup
          </h2>
          <button type="button" className="icon-button" aria-label="Close setup" onClick={cancel}>
            ×
          </button>
        </header>
        {extraTabs.length > 0 && (
          <div className="setup-tabs" role="tablist" aria-label={titles[mode] + ' setup'}>
            {tabs.map(({ label, disabled }, index) => (
              <button
                key={label}
                type="button"
                role="tab"
                id={id + '-tab-' + index}
                aria-controls={id + '-panel-' + index}
                aria-selected={active === index}
                tabIndex={active === index ? 0 : -1}
                disabled={disabled}
                onKeyDown={(event) => {
                  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
                  event.preventDefault()
                  const enabled = Array.from(
                    event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
                      'button:enabled',
                    ),
                  )
                  const position = enabled.indexOf(event.currentTarget)
                  const step = event.key === 'ArrowRight' ? 1 : -1
                  const next =
                    event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? enabled.length - 1
                        : (position + step + enabled.length) % enabled.length
                  enabled[next].focus()
                  enabled[next].click()
                }}
                onClick={() => {
                  setSelected(index)
                  dialog.current?.querySelector('.dispatch-setup__body')?.scrollTo(0, 0)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div key={session} className="dispatch-setup__body">
          {tabs.map(({ label, content }, index) => (
            <div
              key={label}
              className="dispatch-setup__settings"
              hidden={active !== index}
              {...(extraTabs.length > 0 && {
                role: 'tabpanel',
                id: id + '-panel-' + index,
                'aria-labelledby': id + '-tab-' + index,
              })}
            >
              {(index === 0 || active === index) && content}
            </div>
          ))}
          {submenu && <div className="dispatch-setup__submenu">{submenu}</div>}
        </div>
        {setup?.error && (
          <p className="setup-error" role="alert">
            {setup.error}
          </p>
        )}
        <footer>
          <button type="button" className="secondary-button" onClick={cancel}>
            Cancel
          </button>
          <button type="button" className="randomize-button" onClick={() => void apply()}>
            Apply
          </button>
        </footer>
      </dialog>
    </div>
  )
}
