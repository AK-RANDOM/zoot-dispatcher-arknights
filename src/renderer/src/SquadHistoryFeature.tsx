import DispatchModeIcon, { isStarterTabLabel } from './DispatchModeIcon'
import { useEffect, useState } from 'react'
import MirroredImage from './MirroredImage'
import type { Operator } from '../../shared/operator'
import type { SquadHistoryEntry, SquadHistoryMode } from '../../shared/squadHistory'
import { loadSquadHistory } from './rendererPersistence'
import { historyShareResult } from './squadHistoryPresentation'
import CompactOperatorAvatar from './CompactOperatorAvatar'
import SquadShareButton from './SquadShareButton'
import './SquadHistoryFeature.css'

const dateLabel = (date: string): string =>
  new Date(date).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

export function SquadHistoryBrowser({
  entries,
  mode,
  onModeChange,
  operators,
}: {
  entries: readonly SquadHistoryEntry[]
  mode: SquadHistoryMode
  onModeChange: (mode: SquadHistoryMode) => void
  operators: readonly Operator[]
}): React.JSX.Element {
  const filtered = entries.filter((entry) => entry.mode === mode)
  return (
    <>
      <nav className="squad-mode-tabs dispatch-mode-tabs" aria-label="History mode">
        {(['standard', 'draft', 'is-opening'] as const).map((item) => (
          <button
            type="button"
            className={mode === item ? 'is-active' : ''}
            key={item}
            aria-pressed={mode === item}
            onClick={() => onModeChange(item)}
          >
            <DispatchModeIcon mode={item} />
            <span>
              {{ standard: 'Standard', draft: 'Draft', 'is-opening': isStarterTabLabel }[item]} (
              {entries.filter((entry) => entry.mode === item).length})
            </span>
          </button>
        ))}
      </nav>
      <section className="panel squad-history-panel" aria-label="Squad history">
        {!filtered.length ? (
          <p role="status">
            {mode === 'standard'
              ? 'Generate a Standard squad to start your history.'
              : mode === 'draft'
                ? 'Finish or finalize a Draft to start your history.'
                : 'Generate an IS Opening to start your history.'}
          </p>
        ) : (
          <ol className="squad-history-list" aria-label="Saved squads">
            {filtered.map((entry) => {
              const result = historyShareResult(entry, operators)
              return (
                <li key={entry.id} data-mode={entry.mode}>
                  <article
                    className={`squad-history-entry${entry.mode !== 'is-opening' ? ' squad-history-entry--squad' : ''}`}
                    aria-label={`Squad generated ${dateLabel(entry.updatedAt)}`}
                  >
                    <header className="squad-history-entry-heading">
                      <div>
                        <h3>{entry.setupName}</h3>
                        <time dateTime={entry.updatedAt}>{dateLabel(entry.updatedAt)}</time>
                      </div>
                      <SquadShareButton result={result} label="Share saved squad" />
                    </header>
                    {entry.mode === 'is-opening' && (
                      <div className="squad-history-opening-info">
                        {entry.opening.startingHope} starting hope
                      </div>
                    )}
                    <div className="squad-history-thumbnails" aria-label="Squad members">
                      {entry.mode === 'is-opening' && (
                        <>
                          <span
                            className="release-representative squad-history-setup-icon"
                            title={entry.opening.squad}
                          >
                            <MirroredImage
                              src={entry.opening.squadIconUrl}
                              alt={entry.opening.squad}
                              draggable={false}
                            />
                          </span>
                          <span
                            className="release-representative squad-history-setup-icon"
                            title={entry.opening.voucherSet}
                          >
                            <MirroredImage
                              src={entry.opening.voucherSetIconUrl}
                              alt={entry.opening.voucherSet}
                              draggable={false}
                            />
                          </span>
                        </>
                      )}
                      {result.members.map(
                        (op) => op && <CompactOperatorAvatar key={op.id} operator={op} />,
                      )}
                      {entry.mode !== 'is-opening' &&
                        Array.from({ length: 12 - result.members.length }, (_, index) => (
                          <span
                            className="squad-history-empty-slot"
                            aria-hidden="true"
                            key={`empty-${index}`}
                          />
                        ))}
                    </div>
                    {!entry.members.length && <span>No operators selected</span>}
                  </article>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </>
  )
}

export default function SquadHistoryFeature({
  operators,
  active = true,
}: {
  operators: readonly Operator[]
  active?: boolean
}): React.JSX.Element {
  const [entries, setEntries] = useState(() => loadSquadHistory().entries)
  useEffect(() => {
    if (active) setEntries(loadSquadHistory().entries)
  }, [active])
  const [mode, setMode] = useState<SquadHistoryMode>('standard')
  return (
    <SquadHistoryBrowser
      entries={entries}
      mode={mode}
      onModeChange={setMode}
      operators={operators}
    />
  )
}
