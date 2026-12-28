import DispatchModeIcon, { isStarterTabLabel } from './DispatchModeIcon'
import { useEffect, useState } from 'react'
import ScrollText from './ScrollText'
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
              const date = dateLabel(entry.updatedAt)
              const opening = entry.mode === 'is-opening' ? entry.opening : undefined
              const difficulty = opening?.difficultyLabel?.split(':')[0]
              return (
                <li key={entry.id} data-mode={entry.mode}>
                  <article
                    className={`squad-history-entry${entry.mode !== 'is-opening' ? ' squad-history-entry--squad' : ''}`}
                    aria-label={`Squad generated ${date}`}
                  >
                    <header className="squad-history-entry-heading">
                      <div>
                        <time dateTime={entry.updatedAt}>
                          <ScrollText text={date} />
                        </time>
                        <h3>
                          <ScrollText text={entry.setupName} />
                        </h3>
                      </div>
                      <SquadShareButton result={result} label="Share saved squad" />
                    </header>
                    {opening && (
                      <>
                        <div className="squad-history-opening-info">
                          {difficulty && `${difficulty} · `}
                          {opening.startingHope} starting Hope
                        </div>
                        <div className="squad-history-setup">
                          <div>
                            <MirroredImage
                              src={opening.squadIconUrl}
                              alt=""
                              aria-hidden="true"
                              draggable={false}
                            />
                            <span>{opening.squad}</span>
                          </div>
                          <div>
                            <MirroredImage
                              src={opening.voucherSetIconUrl}
                              alt=""
                              aria-hidden="true"
                              draggable={false}
                            />
                            <span>{opening.voucherSet}</span>
                          </div>
                        </div>
                      </>
                    )}
                    <div className="squad-history-thumbnails" aria-label="Squad members">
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
