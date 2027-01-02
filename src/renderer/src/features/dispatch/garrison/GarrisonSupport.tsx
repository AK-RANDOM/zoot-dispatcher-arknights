import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { cloneGarrisonStage, type GarrisonStage } from '../../../../../shared/garrison/garrison'

export type NameDialogMode = 'new' | 'save' | 'duplicate' | 'rename'

export type StageEditorState = {
  mode: 'new' | 'existing'
  stage: GarrisonStage
  undo: GarrisonStage | null
  redo: GarrisonStage | null
}

export type ConflictPurpose = 'stage-confirm' | 'disable-cross-stage-duplicates'

export const GARRISON_RECOVERY_KEY = 'arknights-randomizer:garrison-working-copy:v1'

export function StageActions({
  compact,
  name,
  disabled,
  children,
}: {
  compact: boolean
  name: string
  disabled: boolean
  children: ReactNode
}): React.JSX.Element {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    if (!open) return
    if (!compact) {
      setOpen(false)
      return
    }
    const panel = menu.current!
    const button = trigger.current!
    const position = () => {
      const rect = button.getBoundingClientRect()
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
        panel.hidePopover()
        return
      }
      const below = window.innerHeight - rect.bottom
      const above = rect.top
      const flip = below < panel.scrollHeight + 16 && above > below
      panel.style.right = Math.max(8, window.innerWidth - rect.right) + 'px'
      panel.style.maxHeight = Math.max(0, (flip ? above : below) - 14) + 'px'
      panel.style.top = flip ? 'auto' : rect.bottom + 6 + 'px'
      panel.style.bottom = flip ? window.innerHeight - rect.top + 6 + 'px' : 'auto'
    }
    position()
    panel.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true })
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [open, compact])

  if (!compact) return <>{children}</>
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="secondary-button garrison-stage-more"
        popoverTarget={id}
        aria-label={`Stage actions for ${name}`}
        disabled={disabled}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="3" cy="10" r="2" />
          <circle cx="10" cy="10" r="2" />
          <circle cx="17" cy="10" r="2" />
        </svg>
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="group"
        aria-label={name}
        className="garrison-action-menu"
        onToggle={(event) => setOpen(event.newState === 'open')}
        onClickCapture={(event) => {
          const action = (event.target as Element).closest('button:enabled')
          if (action) event.currentTarget.hidePopover()
        }}
      >
        {children}
      </div>
    </>
  )
}

export function nextStageName(stages: readonly { name: string }[]): string {
  const used = new Set(stages.map((stage) => stage.name.trim().toLowerCase()))
  let index = stages.length + 1
  while (used.has(`stage ${index}`)) index += 1
  return `Stage ${index}`
}

export function stageEquals(left: GarrisonStage, right: GarrisonStage): boolean {
  return JSON.stringify(cloneGarrisonStage(left)) === JSON.stringify(cloneGarrisonStage(right))
}
