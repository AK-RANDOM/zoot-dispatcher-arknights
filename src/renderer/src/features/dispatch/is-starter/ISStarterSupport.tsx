import KeepToggle from '../../../components/dispatch/KeepToggle'

import { type ReactNode } from 'react'

import { type ISOpeningStrategy } from '../../../../../shared/is-starter/isStarter'

export const lockIcon = new URL('../../../assets/draft/locked-slot-icon.png', import.meta.url).href

export const hopeIcon = new URL('../../../assets/hope.webp', import.meta.url).href

export const strategyDescriptions: Record<ISOpeningStrategy, string> = {
  'true-random': 'Every valid opening has an equal chance, within the available Hope.',
  'prioritize-squad':
    'Picks the highest affordable rarity associated with the squad, then fills the other slots randomly.',
  'prioritize-six': 'Picks a random affordable 6★, then fills the other slots randomly.',
  'exhaust-hope': 'Maximizes total Hope spending.',
}

export function OpeningChoice({
  label,
  kept,
  onToggle,
  onReroll,
  ready,
  children,
}: {
  label: 'Squad' | 'Voucher set'
  kept: boolean
  onToggle: () => void
  onReroll: () => void
  ready: boolean
  children: ReactNode
}) {
  const name = label === 'Squad' ? 'squad' : 'voucher set'
  return (
    <div className="is-opening__choice">
      <span>{label}</span>
      <div className="is-opening__choice-toolbar">
        {children}
        <div className="is-opening__choice-actions">
          <KeepToggle target={name} kept={kept} onClick={onToggle} />
          <button
            className="draft-operator-action draft-operator-action--pick"
            type="button"
            aria-label={`Reroll ${name}`}
            disabled={!ready || kept}
            onClick={onReroll}
          >
            Reroll
          </button>
        </div>
      </div>
    </div>
  )
}

export function KeepButton({
  label,
  kept,
  onClick,
}: {
  label: string
  kept: boolean
  onClick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      className="draft-operator-action"
      aria-label={`Keep ${label}`}
      aria-pressed={kept}
      onClick={onClick}
    >
      {kept && <img className="is-opening__padlock" src={lockIcon} alt="" />}
      Keep
    </button>
  )
}
