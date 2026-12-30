import { useId, useRef, useState, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { draftCostChange, type LiveDraftCost } from './draftInteractionPresentation'
import type { DraftEconomyValuePresentation } from './draftPresentation'
import './DraftCostButton.css'

const signed = (value: number) => (value > 0 ? '+' + value : String(value))
const cost = (balance: number) => (balance > 0 ? balance + ' rebate' : String(-balance))

export default function DraftCostButton({
  name,
  details,
  price,
}: {
  name: string
  details: LiveDraftCost
  price: DraftEconomyValuePresentation
}) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const change = draftCostChange(details)
  const direction = change < 0 ? 'cheaper' : change > 0 ? 'more expensive' : 'unchanged'
  useLayoutEffect(() => {
    const button = trigger.current
    const box = panel.current
    if (!open || !button || !box) return
    const place = () => {
      const rect = button.getBoundingClientRect()
      const width = document.documentElement.clientWidth
      const height = window.innerHeight
      if (rect.bottom <= 0 || rect.top >= height) {
        box.hidePopover()
        return
      }
      const group =
        button
          .closest('.draft-decision-offer-grid, .draft-decision-group--held')
          ?.getBoundingClientRect() ?? rect
      const right = group.right + 12
      const beside = right + box.offsetWidth <= width - 12
      const clamp = (x: number, limit: number) => Math.max(12, Math.min(x, limit - 12))
      const below = group.bottom + 6
      const top = beside
        ? rect.bottom - box.offsetHeight
        : below + box.offsetHeight <= height - 12
          ? below
          : group.top - box.offsetHeight - 6
      box.style.left =
        clamp(
          beside ? right : group.left + (group.width - box.offsetWidth) / 2,
          width - box.offsetWidth,
        ) + 'px'
      box.style.top = clamp(top, height - box.offsetHeight) + 'px'
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(box)
    observer.observe(button)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])
  return (
    <>
      <button
        type="button"
        className={`draft-cost-button ${change === 0 ? 'draft-operator-price' : 'draft-cost-button--modified'} draft-operator-price--${price.tone}`}
        ref={trigger}
        popoverTarget={id}
        aria-label={
          name +
          ', ' +
          cost(details.currentCost) +
          ' points, ' +
          direction +
          '. Show cost interactions'
        }
        aria-haspopup="dialog"
      >
        {change !== 0 && (
          <svg
            width="16"
            height="16"
            aria-hidden="true"
            viewBox="0 0 20 20"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <path d={change < 0 ? 'M10 4.5v11m-5-5 5 5 5-5' : 'M10 15.5v-11m-5 5 5-5 5 5'} />
          </svg>
        )}
        {price.amount}
      </button>
      {createPortal(
        <div
          id={id}
          ref={panel}
          className="draft-cost-popover"
          popover="auto"
          role="dialog"
          aria-label={name + ' cost interactions'}
          onToggle={(event) => setOpen(event.newState === 'open')}
        >
          <header>
            <strong>{name}</strong>
            <b>{cost(details.currentCost)} pts</b>
            <button
              type="button"
              aria-label="Close cost details"
              onClick={() => {
                panel.current?.hidePopover()
                trigger.current?.focus({ preventScroll: true })
              }}
            >
              &times;
            </button>
          </header>
          <dl>
            <div>
              <dt>Base</dt>
              <dd>{cost(details.baselineCost)}</dd>
            </div>
            <div>
              <dt>Range</dt>
              <dd>
                {cost(details.maximumCost)} &ndash; {cost(details.minimumCost)}
              </dd>
            </div>
            <div>
              <dt>Change</dt>
              <dd>{signed(change)}</dd>
            </div>
          </dl>
          {details.interactions.map((line) => {
            const amount = line.appliedCost ?? line.potentialCost
            return (
              <div className="draft-cost-rule" key={line.id}>
                {line.partner ? (
                  <>
                    <strong>{line.partner}</strong>
                    <small className="draft-cost-status">
                      {line.appliedCost === undefined ? 'Not drafted' : 'Drafted'}
                    </small>
                  </>
                ) : (
                  <span>
                    {line.label}
                    <small>
                      {line.appliedCost === undefined ? 'Inactive' : 'Applied'} &middot;{' '}
                      {line.modifier}
                    </small>
                  </span>
                )}
                {amount !== undefined && (
                  <b className={amount < 0 ? 'discount' : 'surcharge'}>{signed(amount)} pts</b>
                )}
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </>
  )
}
