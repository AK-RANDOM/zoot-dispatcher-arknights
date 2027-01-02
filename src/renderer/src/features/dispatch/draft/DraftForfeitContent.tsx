import type { ReactNode } from 'react'
import { useRollReady } from '../../../components/operators/RollSlot'
import type { DraftEconomyValuePresentation } from './draftPresentation'

export default function DraftForfeitContent({
  artwork,
  economy,
  forfeited = false,
}: {
  artwork: ReactNode
  economy?: DraftEconomyValuePresentation
  forfeited?: boolean
}) {
  useRollReady(true)
  return (
    <>
      {artwork}
      {economy && (
        <span
          className={`draft-operator-price draft-operator-price--${economy.tone}`}
          aria-hidden="true"
        >
          {economy.amount}
        </span>
      )}
      <span className="draft-forfeit-surface__body">
        <strong>{forfeited ? 'Forfeited' : 'Forfeit'}</strong>
        <span className="locked-card-placeholder" aria-hidden="true">
          ZOOT
        </span>
        {!forfeited && <span>End this round without taking an operator.</span>}
      </span>
    </>
  )
}
