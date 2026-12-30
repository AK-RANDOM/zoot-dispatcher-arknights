import { useActionError } from '../../../components/common/ActionError'
import type { SetupActions } from '../../../components/dispatch/DispatchSetupPanel'
import { useAppDialogs } from '../../../app/AppDialogs'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { DraftConfigurationInput } from '../../../../../shared/draft/draft'
import type { Operator, OperatorDataset } from '../../../../../shared/operators/operator'
import {
  BUILT_IN_DRAFT_RULEBOOKS,
  STANDARD_DRAFT_RULEBOOK,
  type DraftRulebook,
} from '../../../../../shared/draft/draftRulebook'
import { resolveDraftRulebookExecution } from '../../../../../shared/draft/draftRulebookExecution'
import {
  BUILT_IN_DRAFT_PRICING_PROFILES,
  type DraftPricingProfile,
} from '../../../../../shared/draft/draftPricingProfile'
import DraftSessionView from './DraftSessionView'
import GarrisonDispatchRibbon from '../garrison/GarrisonDispatchRibbon'
import type { GarrisonDispatchControls } from '../garrison/garrisonDispatch'
import {
  loadSelectedDraftRulebookId,
  saveSelectedDraftRulebookId,
} from '../../../persistence/rendererPersistence'
import useDraftSession from './useDraftSession'
import { createHistoryContext } from '../../../../../shared/history/squadHistory'
import type { OperatorPreferences } from '../../../../../shared/operators/operatorPool'
import type { DraftHistorySetup } from './draftSquadHistory'

interface DraftPanelProps {
  onMessage: (message: string) => void
  dataset: OperatorDataset | null
  operators: readonly Operator[]
  targetSize: number
  ready: boolean
  onActiveDraftChange?: (active: boolean) => void
  garrisonDispatch?: GarrisonDispatchControls
  allowedOperatorIds?: ReadonlySet<string>
  historyPreferences?: OperatorPreferences
  dataPackageId?: string
}

function ConfiguredRulebookDraft({
  rulebook,
  dataset,
  globalPool,
  targetSize,
  ready,
  pricingProfiles,
  rulebookControl,
  setup,
  previewRulebook,
  onActiveDraftChange,
  garrisonDispatch,
  allowedOperatorIds,
  historySetup,
  onMessage,
}: {
  rulebook: DraftRulebook
  dataset: OperatorDataset | null
  globalPool: readonly Operator[]
  targetSize: number
  ready: boolean
  pricingProfiles: readonly DraftPricingProfile[]
  rulebookControl?: React.ReactNode
  setup: SetupActions
  previewRulebook: DraftRulebook
  onActiveDraftChange?: (active: boolean) => void
  garrisonDispatch?: GarrisonDispatchControls
  allowedOperatorIds?: ReadonlySet<string>
  onMessage: (message: string) => void
  historySetup?: DraftHistorySetup
}): React.JSX.Element {
  const [error, setError] = useActionError()

  const resolvePreset = useCallback(
    (preset: DraftRulebook) => {
      if (!dataset) return null
      const resolved = resolveDraftRulebookExecution(
        preset,
        dataset.operators,
        globalPool,
        pricingProfiles,
      )
      // Apply the Garrison restriction after resolving every Rulebook pool source.
      const pool = allowedOperatorIds
        ? resolved.pool.filter((operator) => allowedOperatorIds.has(operator.id))
        : resolved.pool
      return {
        ...resolved,
        pool,
        limitedByGarrison: pool.length < resolved.pool.length,
      }
    },
    [dataset, globalPool, pricingProfiles, allowedOperatorIds],
  )
  const execution = useMemo(() => resolvePreset(rulebook), [rulebook, resolvePreset])
  const previewExecution = useMemo(
    () => (previewRulebook === rulebook ? execution : resolvePreset(previewRulebook)),
    [previewRulebook, rulebook, execution, resolvePreset],
  )
  const configuration = execution?.configuration ?? undefined
  const pool = execution?.pool ?? []
  const { confirmAction } = useAppDialogs()
  const session = useDraftSession({
    pool,
    targetSize,
    ready: ready && dataset !== null && execution?.valid === true,
    configuration: configuration as DraftConfigurationInput | undefined,
    sessionKey: execution?.identityKey ?? `${rulebook.identifier.id}:loading`,
    historySetup,
    onMessage,
    onError: setError,
  })

  useEffect(() => {
    onActiveDraftChange?.(session.state?.status === 'active')
    return () => onActiveDraftChange?.(false)
  }, [onActiveDraftChange, session.state?.status])

  return (
    <>
      {garrisonDispatch && (
        <GarrisonDispatchRibbon
          controls={garrisonDispatch}
          operatorIds={session.state?.draftedOperatorIds ?? []}
          ready={
            session.state?.status === 'complete' && session.state.draftedOperatorIds.length > 0
          }
          hint="Finish or finalize the Draft"
        />
      )}
      <DraftSessionView
        state={session.state}
        completedAt={session.completedAt}
        operators={pool}
        limitedByGarrison={execution?.limitedByGarrison}
        previewExecution={previewExecution}
        targetSize={targetSize}
        ready={ready && dataset !== null}
        rulebook={rulebook}
        dataset={dataset ?? undefined}
        configuration={configuration}
        validationErrors={execution?.validation.errors ?? []}
        statusError={error}
        onDismissError={() => setError(null)}
        onStart={session.start}
        onPick={session.pick}
        onAction={session.act}
        onFinalize={session.finalize}
        setup={setup}
        previewRulebook={previewRulebook}
        rulebookControl={rulebookControl}
        onClear={async () => {
          if (
            session.state?.status === 'active' &&
            !(await confirmAction({
              confirmLabel: 'Discard',
              title: 'Discard this Draft?',
              message: 'This clears the unfinished Draft. Completed squads in History are kept.',
            }))
          )
            return
          session.reset()
          setError(null)
          onMessage('Draft cleared.')
        }}
      />
    </>
  )
}

export default function DraftPage({
  onMessage,
  dataset,
  operators,
  targetSize,
  ready,
  onActiveDraftChange,
  garrisonDispatch,
  allowedOperatorIds,
  historyPreferences,
  dataPackageId,
}: DraftPanelProps): React.JSX.Element {
  const { confirmAction } = useAppDialogs()
  const [selectedId, setSelectedId] = useState(() => loadSelectedDraftRulebookId())
  const [draftActive, setDraftActive] = useState(false)
  const selected =
    BUILT_IN_DRAFT_RULEBOOKS.find((rulebook) => rulebook.identifier.id === selectedId) ??
    STANDARD_DRAFT_RULEBOOK

  const [pendingId, setPendingId] = useState<string | null>(null)
  const previewRulebook =
    BUILT_IN_DRAFT_RULEBOOKS.find((r) => r.identifier.id === pendingId) ?? selected
  const selectRulebook = async (): Promise<boolean> => {
    const rulebookId = previewRulebook.identifier.id
    if (rulebookId === selected.identifier.id) return true
    if (
      draftActive &&
      !(await confirmAction({
        confirmLabel: 'Change preset',
        title: 'Change Draft preset?',
        message: 'Changing the preset will discard your current Draft and all your picks.',
      }))
    )
      return false
    setSelectedId(rulebookId)
    saveSelectedDraftRulebookId(rulebookId)
    setPendingId(null)
    return true
  }

  const builtInOptions = BUILT_IN_DRAFT_RULEBOOKS.map((rulebook) => (
    <option key={rulebook.identifier.id} value={rulebook.identifier.id}>
      {rulebook.identifier.name}
    </option>
  ))
  const rulebookControl = (
    <select
      className="draft-rulebook-select"
      value={previewRulebook.identifier.id}
      aria-label="Draft preset"
      onChange={(event) => setPendingId(event.target.value)}
    >
      {builtInOptions}
    </select>
  )

  const handleActiveDraftChange = (active: boolean): void => {
    setDraftActive(active)
    onActiveDraftChange?.(active)
  }

  return (
    <>
      <ConfiguredRulebookDraft
        onMessage={onMessage}
        key={selected.identifier.id}
        rulebook={selected}
        dataset={dataset}
        globalPool={operators}
        targetSize={targetSize}
        ready={ready}
        pricingProfiles={BUILT_IN_DRAFT_PRICING_PROFILES}
        setup={{
          onOpen: () => setPendingId(null),
          onCancel: () => setPendingId(null),
          onApply: selectRulebook,
        }}
        previewRulebook={previewRulebook}
        rulebookControl={rulebookControl}
        onActiveDraftChange={handleActiveDraftChange}
        garrisonDispatch={garrisonDispatch}
        allowedOperatorIds={allowedOperatorIds}
        historySetup={
          dataset && historyPreferences
            ? {
                context: createHistoryContext(
                  dataset,
                  historyPreferences,
                  __APP_VERSION__,
                  dataPackageId,
                ),
                rulebook: selected,
              }
            : undefined
        }
      />
    </>
  )
}
