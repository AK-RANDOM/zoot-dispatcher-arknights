import { ActionError } from '../../../components/common/ActionError'
import DraftEconomySummary from './DraftEconomySummary'
import DraftOperatorPrices from './DraftOperatorPrices'
import type { DraftRulebookExecutionResolution } from '../../../../../shared/draft/draftRulebookExecution'
import DraftFeatureSummary from './DraftFeatureSummary'
import type { SetupActions } from '../../../components/dispatch/DispatchSetupPanel'
import ClearSquadButton from '../../../components/dispatch/ClearSquadButton'
import DispatchSetupPanel from '../../../components/dispatch/DispatchSetupPanel'
import { draftSetupSummary } from './draftSetupSummary'
import {
  shouldConfirmDraftAction,
  hasConfirmedDraftAppSession,
  markDraftAppSessionConfirmed,
} from './draftConfirmationPolicy'
import { useId, useMemo, useState, type ReactNode } from 'react'
import {
  resolveDraftConfiguration,
  evaluateDraftActionPreflight,
  getDraftActionPointDelta,
  type DraftAction,
  type DraftState,
  type ResolvedDraftConfiguration,
} from '../../../../../shared/draft/draft'
import type { Operator, OperatorDataset } from '../../../../../shared/operators/operator'
import type { DraftRulebook } from '../../../../../shared/draft/draftRulebook'
import DraftDecisionPlane from './DraftDecisionPlane'
import DraftConfirmationDialog from './DraftConfirmationDialog'
import DraftProbabilitySummary from './DraftProbabilitySummary'
import OperatorCard from '../../../components/operators/OperatorCard'
import DraftSquadGrid from './DraftSquadGrid'
import { resolveDraftSquadPresentation, resolveDraftStatusPresentation } from './draftPresentation'
import SquadShareButton from '../../../components/sharing/SquadShareButton'
import type { SquadShareResult } from '../../../components/sharing/squadShare'
import { buildDraftHistoryRounds, draftHistoryActionLabel } from './draftHistoryPresentation'
import { draftConfirmationCopy, type DraftConfirmationIntent } from './draftConfirmation'
import { useDraftActionConfirmationPreference } from './draftConfirmationPreferences'
import CompactOperatorAvatar from '../../../components/operators/CompactOperatorAvatar'

const historyForfeitIconUrl = new URL('../../../assets/draft/forfeit-icon.png', import.meta.url)
  .href

export function DraftHistoryTable({
  state,
  operatorById,
}: {
  state: Pick<DraftState, 'history'>
  operatorById: ReadonlyMap<string, Operator>
}): React.JSX.Element {
  const rounds = buildDraftHistoryRounds(state.history)
  const headingId = useId()

  const [expanded, setExpanded] = useState<number[]>([])

  function avatar(id: string, chosen: boolean) {
    const operator = operatorById.get(id)
    return (
      <span className={chosen ? 'draft-history__chosen' : undefined} key={id}>
        {operator ? <CompactOperatorAvatar operator={operator} /> : id}
      </span>
    )
  }

  return (
    <section className="draft-history" aria-labelledby={headingId}>
      <div className="draft-history__heading">
        <div>
          <span className="eyebrow">Completed Run</span>
          <strong id={headingId}>Draft History</strong>
        </div>
        <span>
          {rounds.length} {rounds.length === 1 ? 'round' : 'rounds'}
        </span>
        {rounds.length > 0 && (
          <div className="draft-history__tools">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setExpanded(rounds.map((round) => round.roundNumber))}
            >
              Expand All
            </button>
            <button type="button" className="secondary-button" onClick={() => setExpanded([])}>
              Collapse All
            </button>
          </div>
        )}
      </div>
      {rounds.length === 0 && (
        <p className="draft-history__empty">No draft events were recorded.</p>
      )}
      {rounds.map(({ roundNumber, actions, offers }) => {
        const open = expanded.includes(roundNumber)
        const results = actions.filter((action) => action.action !== 'reroll')
        const last = offers.at(-1)
        const count = last?.operatorIds.length ?? 0
        const rerolls = offers.filter((offer) => offer.source === 'reroll').length
        const chosen = (id: string) =>
          results.some(
            (action) =>
              action.operatorId === id && (action.action === 'pick' || action.action === 'hold'),
          )
        return (
          <div className="draft-history__round" key={roundNumber}>
            <button
              type="button"
              className="draft-history__summary"
              aria-expanded={open}
              onClick={() =>
                setExpanded((current) =>
                  current.includes(roundNumber)
                    ? current.filter((number) => number !== roundNumber)
                    : [...current, roundNumber],
                )
              }
            >
              <span className="draft-history__number">
                <span>Round </span>
                {roundNumber}
              </span>
              <span className="draft-history__results">
                {results.length === 0 && (
                  <span className="draft-history__muted">Finalized without a round action</span>
                )}
                {results.map(({ action, operatorId }, index) => {
                  const operator = operatorId ? operatorById.get(operatorId) : undefined
                  return (
                    <span
                      className="draft-history__entry draft-history__entry--action"
                      key={index}
                      data-action={action}
                    >
                      {operator && <CompactOperatorAvatar operator={operator} />}
                      {(action === 'forfeit' || action === 'slot-expansion') && (
                        <span
                          className={`draft-history__action-box draft-history__action-box--${action}`}
                          aria-hidden="true"
                        >
                          {action === 'forfeit' ? <img src={historyForfeitIconUrl} alt="" /> : '+'}
                        </span>
                      )}
                      <b>{draftHistoryActionLabel(action)}</b>
                      {operatorId && <strong>{operator?.name ?? operatorId}</strong>}
                    </span>
                  )
                })}
              </span>
              <span className="draft-history__stats">
                {rerolls > 0 && `${rerolls} reroll${rerolls === 1 ? '' : 's'} · `}
                {count} {count === 1 ? 'operator' : 'operators'}
                {last?.sidecarOperatorId && ' + 1 held'}
              </span>
              <span className="draft-history__chevron" aria-hidden="true" />
            </button>
            {open && (
              <div className="draft-history__details">
                {offers.map((offer, index) => (
                  <div className="draft-history__batch" key={index}>
                    <strong>{offer.source === 'reroll' ? 'After reroll' : 'Initial offer'}</strong>
                    <div className="draft-history__operator-list">
                      {offer.operatorIds.map((id) => avatar(id, chosen(id)))}
                      {offer.sidecarOperatorId &&
                        offer.sidecarOperatorId !== offers[index - 1]?.sidecarOperatorId && (
                          <span className="draft-history__sidecar">
                            {avatar(offer.sidecarOperatorId, chosen(offer.sidecarOperatorId))} Held
                          </span>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </section>
  )
}

interface PendingDraftConfirmation {
  intent: DraftConfirmationIntent
  execute: () => void
  mandatory: boolean
}

export interface DraftSessionViewProps {
  state: DraftState | null
  completedAt?: Date | null
  operators: readonly Operator[]
  targetSize: number
  ready: boolean
  rulebook: DraftRulebook
  dataset?: OperatorDataset
  configuration?: ResolvedDraftConfiguration
  limitedByGarrison?: boolean
  validationErrors?: readonly string[]
  statusError?: string | null
  onDismissError: () => void
  onStart: () => void
  onPick: (operatorId: string) => void
  onAction?: (action: DraftAction) => void
  onFinalize?: () => void
  rulebookControl?: ReactNode
  previewExecution?: Pick<DraftRulebookExecutionResolution, 'configuration' | 'pool'> | null
  previewRulebook?: DraftRulebook
  setup?: SetupActions
  onClear?: () => void
}
export default function DraftSessionView({
  state,
  completedAt,
  operators,
  targetSize,
  ready,
  rulebook,
  dataset,
  configuration,
  limitedByGarrison = false,
  validationErrors = [],
  statusError,
  onDismissError,
  onStart,
  onPick,
  onAction,
  onFinalize,
  rulebookControl,
  previewExecution,
  previewRulebook,
  setup,
  onClear,
}: DraftSessionViewProps): React.JSX.Element {
  const operatorById = useMemo(
    () => new Map(operators.map((operator) => [operator.id, operator] as const)),
    [operators],
  )
  const canStart =
    ready && validationErrors.length === 0 && operators.length >= rulebook.generalRules.offerSize
  const status = resolveDraftStatusPresentation(state, targetSize)
  const draftOngoing = state?.status === 'active'
  const shareResult: SquadShareResult | null =
    state?.status === 'complete'
      ? {
          mode: 'Draft Mode',
          generatedAt: completedAt ?? new Date(),
          members: state.draftedOperatorIds.map((id) => operatorById.get(id) ?? null),
          overflowStart: resolveDraftSquadPresentation(state).permanentCapacity,
        }
      : null
  const confirmationMode = useDraftActionConfirmationPreference()
  const [runConfirmed, setRunConfirmed] = useState(false)
  const needsConfirmation = (): boolean =>
    shouldConfirmDraftAction(confirmationMode, runConfirmed, hasConfirmedDraftAppSession())
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingDraftConfirmation | null>(
    null,
  )

  const requestAction = (action: DraftAction, execute: () => void): void => {
    const preflight =
      state && configuration
        ? evaluateDraftActionPreflight(state, operators, action, {
            configuration,
          })
        : null
    const mandatory = preflight?.terminalAfterAction === true
    if (!needsConfirmation()) {
      execute()
      return
    }
    const operatorName =
      action.type === 'pick' || action.type === 'hold'
        ? operatorById.get(action.operatorId)?.name
        : undefined
    setPendingConfirmation({
      intent: {
        type: 'draft-action',
        action,
        operatorName,
        terminalAfterAction: mandatory,
        pointDelta:
          state && configuration && (action.type === 'forfeit' || action.type === 'slot-expansion')
            ? getDraftActionPointDelta(operators, action, { configuration }, state)
            : undefined,
        capacityEnabled: configuration?.capacityRules.enabled,
      },
      execute,
      mandatory,
    })
  }

  const requestPick = (operatorId: string): void => {
    requestAction({ type: 'pick', operatorId }, () => onPick(operatorId))
  }

  const requestEngineAction = (action: DraftAction): void => {
    if (!onAction) return
    requestAction(action, () => onAction(action))
  }

  const requestStart = (): void => {
    if (!state) {
      setRunConfirmed(false)
      onStart()
      return
    }
    if (!shouldConfirmDraftAction(confirmationMode, false, hasConfirmedDraftAppSession())) {
      setRunConfirmed(false)
      onStart()
      return
    }
    setPendingConfirmation({
      intent: { type: 'new-draft' },
      execute: onStart,
      mandatory: false,
    })
  }

  const requestFinalize = (): void => {
    if (!onFinalize || !draftOngoing) return
    if (!needsConfirmation()) {
      onFinalize()
      return
    }
    setPendingConfirmation({
      intent: { type: 'finalize-draft' },
      execute: onFinalize,
      mandatory: false,
    })
  }

  const cancelPendingConfirmation = (): void => {
    setPendingConfirmation(null)
  }

  const confirmPendingAction = (): void => {
    if (!pendingConfirmation) return
    const { execute } = pendingConfirmation
    setPendingConfirmation(null)
    if (confirmationMode === 'run') setRunConfirmed(true)
    if (confirmationMode === 'session') markDraftAppSessionConfirmed()
    execute()
  }

  const roundLimit = configuration?.maxRounds
  const { effectivePermanent, maximum, overflow } = status.capacity
  const overflowUsed = Math.max(0, status.selectedCount - effectivePermanent)
  const draftProgress = (
    <div className="draft-play-status" role="status" aria-label="Current draft progress">
      <div className="draft-status-item">
        <span>Round</span>
        <strong>
          {status.roundNumber ?? '—'}
          {roundLimit != null && ` / ${roundLimit}`}
        </strong>
      </div>
      <div className="draft-status-item">
        <span>Selected</span>
        <strong>
          {status.selectedCount} / {status.targetSize}
        </strong>
      </div>
      {status.points !== null && (
        <div className="draft-status-item draft-status-points">
          <span>Points</span>
          <strong>{status.points}</strong>
        </div>
      )}
      {state?.capacityRulesEnabled && (
        <div className="draft-status-capacity">
          <div className="draft-status-item">
            <span>Permanent</span>
            <strong>
              {effectivePermanent} / {maximum}
            </strong>
          </div>
          {overflow > 0 && (
            <div className="draft-status-item">
              <span>Overflow</span>
              <strong>
                {overflowUsed} / {overflow}
              </strong>
            </div>
          )}
        </div>
      )}
    </div>
  )

  const preview = previewRulebook ?? rulebook
  const rules =
    previewExecution !== undefined
      ? previewExecution?.configuration
      : validationErrors.length === 0
        ? (configuration ?? resolveDraftConfiguration(preview.generalRules))
        : null
  const economy = rules?.economyRules.enabled ? rules : null
  return (
    <section className="panel squad-panel draft-panel" aria-label="Draft mode">
      <DispatchSetupPanel
        mode="draft"
        extraTabs={[
          {
            label: 'Economy',
            disabled: !economy,
            content: economy && <DraftEconomySummary rules={economy} />,
          },
          {
            label: 'Operator Price',
            disabled: !economy,
            content: economy && (
              <DraftOperatorPrices
                operators={previewExecution?.pool ?? operators}
                rules={economy}
              />
            ),
          },
        ]}
        setup={setup}
        secondaryActions={
          <ClearSquadButton
            label="Clear draft"
            disabled={!state || !onClear}
            onClick={() => onClear?.()}
          />
        }
        summary={{
          heading: rulebook.identifier.name,
          detail: draftSetupSummary(rulebook, operators, configuration),
          hint: 'Base pull rates per candidate, before pity and pool availability adjustments.',
        }}
        actions={
          <div className="mode-primary-actions">
            <button
              className="randomize-button draft-status-new"
              data-finalize={draftOngoing || undefined}
              type="button"
              disabled={draftOngoing ? !onFinalize : !canStart}
              onClick={draftOngoing ? requestFinalize : requestStart}
            >
              {draftOngoing ? 'Finalize' : 'Start Draft'}
            </button>
            <SquadShareButton result={shareResult} />
          </div>
        }
      >
        <div className="preset-toolbar">
          <label className="preset-select">
            <span>Preset</span>
            {rulebookControl ?? <strong>{rulebook.identifier.name}</strong>}
          </label>
        </div>
        {validationErrors.length === 0 && (
          <DraftProbabilitySummary
            distribution={
              previewRulebook?.generalRules.pullDistribution ??
              configuration?.pullDistribution ??
              rulebook.generalRules.pullDistribution
            }
          />
        )}
        {validationErrors.length === 0 && (
          <DraftFeatureSummary rulebook={previewRulebook ?? rulebook} />
        )}
      </DispatchSetupPanel>

      {validationErrors.length > 0 && (
        <div className="validation-box" role="alert">
          <strong>This Draft preset is unavailable.</strong>
          <ul>
            {validationErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      {statusError && <ActionError message={statusError} onDismiss={onDismissError} />}
      {draftOngoing && draftProgress}
      {!state ? (
        <div className="draft-empty-state">
          <strong>
            {!ready
              ? 'Loading Draft presets…'
              : validationErrors.length > 0
                ? 'Preset needs attention'
                : operators.length >= rulebook.generalRules.offerSize
                  ? 'Ready to draft'
                  : 'Not enough eligible operators'}
          </strong>
          <p>
            {!ready
              ? 'Draft will be available after the operator dataset finishes loading.'
              : validationErrors.length > 0
                ? 'Choose another preset in Setup before starting this Draft.'
                : operators.length >= rulebook.generalRules.offerSize
                  ? 'The preset determines eligible operators, point costs, available actions and pull rates.'
                  : `This preset needs at least ${rulebook.generalRules.offerSize} eligible operators. Choose another preset in Setup or review Global Filter and Curate under Operators.${limitedByGarrison ? ' Check assignments on other Garrison stages too.' : ''}`}
          </p>
        </div>
      ) : state.status === 'complete' ? null : configuration && onAction ? (
        <DraftDecisionPlane
          state={state}
          operators={operators}
          rulebook={rulebook}
          configuration={configuration}
          dataset={dataset}
          onPick={requestPick}
          onAction={requestEngineAction}
        />
      ) : (
        <>
          <div className="draft-offer-grid">
            {state.currentOfferIds.map((operatorId) => {
              const operator = operatorById.get(operatorId)
              if (!operator) return null
              return (
                <article className="draft-candidate-card" key={operator.id}>
                  <OperatorCard operator={operator} />
                  <button
                    type="button"
                    className="draft-candidate__action"
                    onClick={() => requestPick(operator.id)}
                  >
                    Draft {operator.name}
                  </button>
                </article>
              )
            })}
          </div>
        </>
      )}
      {state && configuration && onAction && (
        <DraftSquadGrid
          state={state}
          completedAt={completedAt}
          operators={operators}
          configuration={configuration}
          onAction={requestEngineAction}
        />
      )}
      {state?.status === 'complete' && (
        <DraftHistoryTable state={state} operatorById={operatorById} />
      )}
      {pendingConfirmation && (
        <DraftConfirmationDialog
          copy={draftConfirmationCopy(pendingConfirmation.intent)}
          suppressSession={false}
          onSuppressSessionChange={() => {}}
          allowSuppression={false}
          onCancel={cancelPendingConfirmation}
          onConfirm={confirmPendingAction}
        />
      )}
    </section>
  )
}
