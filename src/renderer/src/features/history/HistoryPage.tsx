import DispatchModeIcon, { isStarterTabLabel } from '../../components/dispatch/DispatchModeIcon'
import { useEffect, useState } from 'react'
import ScrollText from '../../components/common/ScrollText'
import MirroredImage from '../../components/artwork/MirroredImage'
import type { Operator } from '../../../../shared/operators/operator'
import type { SquadHistoryEntry, SquadHistoryMode } from '../../../../shared/history/squadHistory'
import { loadSquadHistory } from '../../persistence/rendererPersistence'
import { historyShareResult } from './squadHistoryPresentation'
import CompactOperatorAvatar from '../../components/operators/CompactOperatorAvatar'
import SquadShareButton from '../../components/sharing/SquadShareButton'
import './HistoryPage.css'

const dateLabel = (date: string): string =>
  new Date(date).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

const historyLabels = {
  standard: 'Standard',
  draft: 'Draft',
  'is-opening': isStarterTabLabel,
}
const emptyHistory = {
  standard: ['No Standard squads yet', 'Generate a squad to save it here.'],
  draft: ['No Drafts yet', 'Finish or finalize a Draft to save it here.'],
  'is-opening': [
    'No IS Starter runs yet',
    'Randomize a starting squad to save your first run here.',
  ],
}

export function SquadHistoryBrowser({
  entries,
  mode,
  onModeChange,
  onOpen,
  operators,
}: {
  entries: readonly SquadHistoryEntry[]
  mode: SquadHistoryMode
  onModeChange: (mode: SquadHistoryMode) => void
  onOpen: (mode: SquadHistoryMode) => void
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
              {historyLabels[item]} ({entries.filter((entry) => entry.mode === item).length})
            </span>
          </button>
        ))}
      </nav>
      <section className="panel squad-history-panel" aria-label="Squad history">
        {!filtered.length ? (
          <div className="status-panel">
            <div role="status">
              <strong>{emptyHistory[mode][0]}</strong>
              <p>{emptyHistory[mode][1]}</p>
            </div>
            <button type="button" className="secondary-button" onClick={() => onOpen(mode)}>
              Open {historyLabels[mode]}
            </button>
          </div>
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
                          <ScrollText isTheme={!!opening} text={entry.setupName} />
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

export default function HistoryPage({
  onOpen,
  operators,
  active = true,
}: {
  onOpen: (mode: SquadHistoryMode) => void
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
      onOpen={onOpen}
      operators={operators}
    />
  )
}
