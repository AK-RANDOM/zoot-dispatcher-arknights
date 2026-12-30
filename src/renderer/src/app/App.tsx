import { ActionError } from '../components/common/ActionError'
import DispatchModeIcon, { isStarterTabLabel } from '../components/dispatch/DispatchModeIcon'
import { parseShareLink, type ShareRoute } from '../components/sharing/shareLinks'
import zootIcon from '../assets/zoot.png'
import { slidersIconPath } from '../components/common/slidersIcon'
import DailyChallengePage from '../features/daily-challenge/DailyChallengePage'
import HistoryPage from '../features/history/HistoryPage'
import { createHistoryContext } from '../../../shared/history/squadHistory'
import { useAppDialogs } from './AppDialogs'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { initializeCompactCardViewport } from '../hooks/useCompactDispatchViewport'
import DraftPage from '../features/dispatch/draft/DraftPage'
import DraftConfirmationDialog from '../features/dispatch/draft/DraftConfirmationDialog'
import RetainedDispatchPage from './RetainedDispatchPage'
import GarrisonPage from '../features/dispatch/garrison/GarrisonPage'
import {
  garrisonDispatchPool,
  type GarrisonDispatchRequest,
  type GarrisonDispatchControls,
} from '../features/dispatch/garrison/garrisonDispatch'
import ISStarterPage from '../features/dispatch/is-starter/ISStarterPage'
import OperatorsPage from '../features/operators/OperatorsPage'
import useCuratePresentation from '../features/operators/curate/useCuratePresentation'
import SettingsPage from '../features/settings/SettingsPage'
import StandardPage from '../features/dispatch/standard/StandardPage'
import useOperatorDataset from '../hooks/useOperatorDataset'
import {
  createDefaultConstraints,
  type RandomizerConstraints,
} from '../../../shared/squad/constraints'
import type { GameLocale, Operator, ReleaseServer } from '../../../shared/operator'
import {
  accountProgressionRank,
  buildFinalOperatorPool,
  reconcileOperatorPreferences,
  type OperatorAppearanceChoice,
  type OperatorPreferences,
} from '../../../shared/operators/operatorPool'
import {
  releaseRangeIsValid,
  remapReleaseConstraintServer,
} from '../../../shared/operators/releaseBounds'
import {
  loadOperatorPreferences,
  saveOperatorPreferences,
} from '../persistence/operatorPreferencesStorage'
import type { StoredSquadPreset } from '../../../shared/squad/presets'
import {
  dismissWarning,
  loadGenderExclusions,
  loadRaceExclusions,
  loadAppTheme,
  loadUserSquadPresets,
  saveUserSquadPresets,
  saveOperatorArtwork,
  saveAppTheme,
  warningIsDismissed,
  type AppTheme,
} from '../persistence/rendererPersistence'
import {
  notifyOperatorAppearanceChanged,
  changeAppearanceRegion,
} from '../components/common/operatorAppearance'
import { useImportedArknightsAccount } from '../persistence/arknightsAccountState'
import { importedAccountOwnedOperatorIds } from '../../../shared/account/arknightsAccountReconciliation'

const INVALID_RELEASE_RANGE_MESSAGE =
  'Invalid operator release range\n\nThe maximum release bound cannot be earlier than the minimum release bound.\nPlease adjust one of the release bounds.'
const DEFAULT_DRAFT_TARGET_SIZE = 12
const WINDOWS_DOWNLOAD_NOTICE = 'web-windows-download-banner'

type AppTab = 'daily' | 'history' | 'squads' | 'setup' | 'options'
type SquadMode = 'standard' | 'garrison' | 'draft' | 'is-opening'
const tabIcons: Record<AppTab, string> = {
  squads: 'M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3',
  daily:
    'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M9 15l2 2 4-4',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2',
  setup:
    'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2M17 4a4 4 0 0 1 0 8m2 3a5 5 0 0 1 3 4.6V21',
  options: slidersIconPath,
}

type PendingNavigation = { route: ShareRoute } | { tab: AppTab } | { mode: SquadMode }
interface GarrisonDispatchSession {
  request: GarrisonDispatchRequest
  constraints: RandomizerConstraints
  pool: Operator[]
}

function displayDate(value: string | null | undefined): string {
  if (!value) return 'unknown'
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? 'unknown' : date.toLocaleDateString()
}

export default function App(): React.JSX.Element {
  const { showNotice, confirmAction } = useAppDialogs()
  const curatePresentation = useCuratePresentation()
  const [theme, setTheme] = useState(loadAppTheme)
  const [operatorPreferences, setOperatorPreferences] = useState<OperatorPreferences>(() =>
    loadOperatorPreferences(),
  )
  const [constraints, setConstraints] = useState<RandomizerConstraints>(() => {
    const next = createDefaultConstraints()
    next.release.server = operatorPreferences.metadataRegion
    next.race = { excludedIds: loadRaceExclusions() }
    next.gender = { excludedIds: loadGenderExclusions() }
    return next
  })
  const [message, setMessage] = useState('Loading operator data…')
  const [link, setLink] = useState(() =>
    parseShareLink(typeof window === 'undefined' ? '' : window.location.hash),
  )
  const [activeTab, setActiveTab] = useState<AppTab>(link?.tab ?? 'squads')
  const [squadMode, setSquadMode] = useState<SquadMode>(
    link?.tab === 'squads' ? link.mode : 'standard',
  )
  const viewingDraft = activeTab === 'squads' && squadMode === 'draft'
  useLayoutEffect(() => initializeCompactCardViewport(viewingDraft), [viewingDraft])
  const [poolRevision, setPoolRevision] = useState(0)
  const [draftActive, setDraftActive] = useState(false)
  const [garrisonDraftActive, setGarrisonDraftActive] = useState(false)
  const [draftRevision, setDraftRevision] = useState(0)
  const [garrisonManualEditing, setGarrisonManualEditing] = useState(false)
  const [garrisonManualEditRevision, setGarrisonManualEditRevision] = useState(0)
  const [pendingNavigation, setPendingNavigation] = useState<PendingNavigation | null>(null)
  const [garrisonDispatch, setGarrisonDispatch] = useState<GarrisonDispatchSession | null>(null)
  const [userPresets, setUserPresets] = useState<StoredSquadPreset[]>(loadUserSquadPresets)
  useEffect(() => {
    saveUserSquadPresets(userPresets)
  }, [userPresets])
  const [showWindowsDownloadNotice, setShowWindowsDownloadNotice] = useState(
    () => window.desktop.platform === 'browser' && !warningIsDismissed(WINDOWS_DOWNLOAD_NOTICE),
  )
  const markPoolChanged = useCallback(() => setPoolRevision((current) => current + 1), [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const changeTheme = (next: AppTheme): void => {
    setTheme(next)
    saveAppTheme(next)
  }

  useEffect(() => {
    saveOperatorPreferences(operatorPreferences)
  }, [operatorPreferences])

  const onOperatorsLoaded = useCallback((operators: readonly Operator[]) => {
    setOperatorPreferences((current) => reconcileOperatorPreferences(current, operators))
  }, [])

  const data = useOperatorDataset({
    gameLocale: operatorPreferences.gameLocale,
    onOperatorsLoaded,
    onMessage: setMessage,
  })

  const importedAccount = useImportedArknightsAccount()
  useEffect(() => {
    if (importedAccount !== null || operatorPreferences.accountFilterMode === 'ignore') return
    setOperatorPreferences((current) => ({
      ...current,
      accountFilterMode: 'ignore',
    }))
    markPoolChanged()
    setMessage('Account filtering was disabled because imported account data was cleared.')
  }, [importedAccount, operatorPreferences.accountFilterMode, markPoolChanged])

  const finalOperatorPool = useMemo(
    () =>
      data.dataset
        ? buildFinalOperatorPool(
            data.dataset.operators,
            constraints,
            operatorPreferences.excludedOperatorIds,
            {
              snapshot: importedAccount,
              mode: operatorPreferences.accountFilterMode,
              minimum: operatorPreferences.accountProgressionMin,
              maximum: operatorPreferences.accountProgressionMax,
              includeCappedLowRarity: operatorPreferences.accountIncludeCappedLowRarity,
            },
          )
        : [],
    [
      constraints,
      data.dataset,
      operatorPreferences.excludedOperatorIds,
      operatorPreferences.accountFilterMode,
      operatorPreferences.accountProgressionMin,
      operatorPreferences.accountProgressionMax,
      operatorPreferences.accountIncludeCappedLowRarity,
      importedAccount,
    ],
  )

  const updateConstraints = useCallback(
    (update: (current: RandomizerConstraints) => RandomizerConstraints): void =>
      setConstraints(update),
    [],
  )
  const updateDispatchConstraints = useCallback(
    (update: (current: RandomizerConstraints) => RandomizerConstraints): void => {
      setGarrisonDispatch((current) =>
        current ? { ...current, constraints: update(current.constraints) } : null,
      )
    },
    [],
  )
  const dispatchAllowedIds = useMemo(
    () =>
      garrisonDispatch ? new Set(garrisonDispatch.pool.map((operator) => operator.id)) : undefined,
    [garrisonDispatch?.pool],
  )
  const startGarrisonDispatch = useCallback(
    (request: GarrisonDispatchRequest): void => {
      setGarrisonDispatch({
        request,
        constraints: structuredClone(constraints),
        pool: garrisonDispatchPool(finalOperatorPool, request.excludedOperatorIds),
      })
      setSquadMode(request.mode)
    },
    [constraints, finalOperatorPool],
  )
  const cancelGarrisonDispatch = async (): Promise<void> => {
    if (!garrisonDispatch) return
    if (
      !(await confirmAction({
        title: 'Discard this Garrison squad attempt?',
        confirmLabel: 'Discard',
        message: `Discard the unconfirmed squad for “${garrisonDispatch.request.stageName}”? The Garrison stage will stay unchanged.`,
      }))
    )
      return
    garrisonDispatch.request.onCancel?.()
    setGarrisonDispatch(null)
    setSquadMode('garrison')
    setMessage('Squad generation discarded; the Garrison stage was not changed.')
  }
  const dispatchControls: GarrisonDispatchControls | undefined = garrisonDispatch
    ? {
        stageName: garrisonDispatch.request.stageName,
        onCancel: cancelGarrisonDispatch,
        onConfirm: (operatorIds) => {
          if (!garrisonDispatch.request.onConfirm(operatorIds)) return
          setGarrisonDispatch(null)
          setSquadMode('garrison')
        },
      }
    : undefined
  const setMetadataRegion = (server: ReleaseServer): void => {
    if (!data.dataset || server === constraints.release.server) return
    const nextRelease = remapReleaseConstraintServer(
      constraints.release,
      server,
      data.dataset.operators,
    )
    if (!releaseRangeIsValid(nextRelease)) {
      showNotice(INVALID_RELEASE_RANGE_MESSAGE)
      return
    }
    const nextPreferences = changeAppearanceRegion(
      operatorPreferences,
      data.dataset.operators,
      server,
      importedAccount,
    )
    saveOperatorPreferences(nextPreferences)
    setOperatorPreferences(nextPreferences)
    notifyOperatorAppearanceChanged()
    setConstraints((current) => ({ ...current, release: nextRelease }))
    markPoolChanged()
    setMessage(`Metadata region changed to ${server === 'global' ? 'EN / Global' : 'CN'}.`)
  }
  const setGameLocale = (gameLocale: GameLocale): void =>
    setOperatorPreferences((current) => ({ ...current, gameLocale }))
  const setBulkAppearance = (choice: 'e1' | 'e2' | 'random' | 'account'): void => {
    if (!data.dataset) return
    if (choice === 'account' && !importedAccount) {
      setMessage('Sync an Arknights account before syncing equipped outfits.')
      return
    }
    const ownedForAppearance = importedAccount
      ? new Set(importedAccountOwnedOperatorIds(importedAccount))
      : null
    const operatorAppearances =
      choice === 'account'
        ? {
            ...operatorPreferences.operatorAppearances,
            ...Object.fromEntries(
              data.dataset.operators
                .filter((operator) => ownedForAppearance?.has(operator.id))
                .map((operator) => [operator.id, 'account' as OperatorAppearanceChoice]),
            ),
          }
        : Object.fromEntries(
            data.dataset.operators.map((operator) => [
              operator.id,
              choice as OperatorAppearanceChoice,
            ]),
          )
    const nextPreferences: OperatorPreferences = {
      ...operatorPreferences,
      operatorAppearances,
      defaultAppearance: choice,
      appearanceRandomSeed:
        choice === 'random' ? Date.now() : operatorPreferences.appearanceRandomSeed,
    }
    saveOperatorPreferences(nextPreferences)
    setOperatorPreferences(nextPreferences)
    if (choice === 'e1' || choice === 'e2') saveOperatorArtwork(choice)
    notifyOperatorAppearanceChanged()
    setMessage(
      choice === 'random'
        ? 'Random appearances applied to all operators.'
        : choice === 'account'
          ? `${ownedForAppearance?.size ?? 0} imported operators now follow their equipped account outfits.`
          : `${choice.toUpperCase()} artwork applied to all operators.`,
    )
  }

  const leavingActiveDraft =
    activeTab === 'squads' &&
    squadMode === 'draft' &&
    (garrisonDispatch?.request.mode === 'draft' ? garrisonDraftActive : draftActive)
  const leavingGarrisonAttempt =
    activeTab === 'squads' &&
    garrisonDispatch !== null &&
    squadMode === garrisonDispatch.request.mode
  const leavingManualGarrison =
    activeTab === 'squads' && squadMode === 'garrison' && garrisonManualEditing
  const needsDiscardConfirmation =
    leavingActiveDraft || leavingGarrisonAttempt || leavingManualGarrison
  const openLink = useCallback((route: ShareRoute) => {
    setLink(route)
    setActiveTab(route.tab)
    if (route.tab === 'squads') setSquadMode(route.mode)
  }, [])
  useEffect(() => {
    function navigate() {
      const route = parseShareLink(window.location.hash)
      if (!route) return
      if (needsDiscardConfirmation) setPendingNavigation({ route })
      else openLink(route)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [needsDiscardConfirmation, openLink])
  const confirmInterimExit = (): void => {
    if (!pendingNavigation) return
    if (leavingGarrisonAttempt) {
      garrisonDispatch?.request.onCancel?.()
      setGarrisonDispatch(null)
      setGarrisonDraftActive(false)
    } else if (leavingManualGarrison) {
      setGarrisonManualEditRevision((current) => current + 1)
      setGarrisonManualEditing(false)
    } else {
      setDraftRevision((current) => current + 1)
      setDraftActive(false)
    }
    if ('route' in pendingNavigation) openLink(pendingNavigation.route)
    else if ('tab' in pendingNavigation) setActiveTab(pendingNavigation.tab)
    else setSquadMode(pendingNavigation.mode)
    setPendingNavigation(null)
  }
  const selectMainTab = (tab: AppTab): void => {
    if (tab === activeTab) return
    if (needsDiscardConfirmation) {
      setPendingNavigation({ tab })
      return
    }
    setActiveTab(tab)
  }
  const selectSquadMode = (mode: SquadMode): void => {
    if (mode === squadMode) return
    if (needsDiscardConfirmation) {
      setPendingNavigation({ mode })
      return
    }
    setSquadMode(mode)
  }

  const header = (
    <header className="hero">
      <div className="hero-brand">
        <img src={zootIcon} alt="" />
        <div>
          <p className="eyebrow">Arknights</p>
          <h1>ZOOT Squad Dispatcher</h1>
        </div>
      </div>
    </header>
  )
  if (!data.dataset) {
    return (
      <main className="app-shell">
        {header}
        <section className="panel status-panel">
          {data.loadError ? (
            <>
              <div role="alert">
                <strong>Operator data unavailable</strong>
                <p>
                  {window.desktop.platform === 'browser'
                    ? 'Check your connection and try loading the operator data again.'
                    : data.loadError}
                </p>
              </div>
              <button type="button" className="randomize-button" onClick={data.retry}>
                Retry
              </button>
            </>
          ) : (
            <strong role="status">Loading operator data…</strong>
          )}
        </section>
      </main>
    )
  }

  return (
    <main className="app-shell">
      {header}

      {showWindowsDownloadNotice && (
        <aside className="windows-download-notice" aria-label="Windows app available">
          <p>
            <strong>Windows app available.</strong> Download the standalone app from Settings.
          </p>
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              dismissWarning(WINDOWS_DOWNLOAD_NOTICE)
              setShowWindowsDownloadNotice(false)
            }}
          >
            Dismiss
          </button>
        </aside>
      )}

      <nav className="main-tabs" aria-label="Main navigation">
        {(
          [
            ['squads', 'Dispatch'],
            ['daily', 'Daily Challenge'],
            ['history', 'History'],
            ['setup', 'Operators'],
            ['options', 'Settings'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? 'is-active' : ''}
            aria-selected={activeTab === tab}
            onClick={() => selectMainTab(tab)}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={tabIcons[tab]} />
            </svg>
            {label}
          </button>
        ))}
      </nav>

      <RetainedDispatchPage active={activeTab === 'daily'}>
        <DailyChallengePage
          link={link?.tab === 'daily' ? link : null}
          operators={data.dataset?.operators ?? []}
        />
      </RetainedDispatchPage>

      {activeTab === 'squads' && (
        <nav className="squad-mode-tabs dispatch-mode-tabs" aria-label="Squad construction mode">
          {(
            [
              ['standard', 'Standard'],
              ['draft', 'Draft'],
              ['is-opening', isStarterTabLabel],
              ['garrison', 'Garrison'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              className={squadMode === mode ? 'is-active' : ''}
              aria-selected={squadMode === mode}
              onClick={() => selectSquadMode(mode)}
            >
              <DispatchModeIcon mode={mode} />
              {label}
            </button>
          ))}
        </nav>
      )}

      <RetainedDispatchPage
        active={
          activeTab === 'squads' &&
          squadMode === 'standard' &&
          garrisonDispatch?.request.mode !== 'standard'
        }
      >
        <StandardPage
          userPresets={userPresets}
          setUserPresets={setUserPresets}
          dataset={data.dataset}
          constraints={constraints}
          historyPreferences={operatorPreferences}
          dataPackageId={data.dataInfo?.packageId}
          finalOperatorPool={finalOperatorPool}
          resetRevision={poolRevision + data.updateRevision}
          onConstraintsChange={updateConstraints}
          onMessage={setMessage}
        />
      </RetainedDispatchPage>

      <RetainedDispatchPage
        active={activeTab === 'squads' && squadMode === 'garrison'}
        suspendEffects={false}
      >
        <GarrisonPage
          active={activeTab === 'squads' && squadMode === 'garrison'}
          onManualEditChange={setGarrisonManualEditing}
          manualEditResetRevision={garrisonManualEditRevision}
          operators={data.dataset?.operators ?? []}
          eligibleOperators={finalOperatorPool}
          alterExclusivity={constraints.alterExclusivity}
          metadataRegion={operatorPreferences.metadataRegion}
          gameLocale={operatorPreferences.gameLocale}
          onMessage={setMessage}
          onDispatch={startGarrisonDispatch}
        />
      </RetainedDispatchPage>

      <RetainedDispatchPage active={activeTab === 'history'}>
        <HistoryPage
          onOpen={(mode) => {
            setSquadMode(mode)
            setActiveTab('squads')
          }}
          active={activeTab === 'history'}
          operators={data.dataset?.operators ?? []}
        />
      </RetainedDispatchPage>

      <RetainedDispatchPage active={activeTab === 'squads' && squadMode === 'is-opening'}>
        <ISStarterPage
          key={operatorPreferences.metadataRegion}
          historyContext={
            data.dataset
              ? createHistoryContext(
                  data.dataset,
                  operatorPreferences,
                  __APP_VERSION__,
                  data.dataInfo?.packageId,
                )
              : null
          }
          operators={finalOperatorPool}
          metadataRegion={operatorPreferences.metadataRegion}
          alterExclusivity={constraints.alterExclusivity}
          ready={data.dataset !== null}
          onMessage={setMessage}
        />
      </RetainedDispatchPage>

      <RetainedDispatchPage
        active={
          activeTab === 'squads' &&
          squadMode === 'draft' &&
          garrisonDispatch?.request.mode !== 'draft'
        }
      >
        <DraftPage
          onMessage={setMessage}
          key={draftRevision}
          onActiveDraftChange={setDraftActive}
          dataset={data.dataset}
          historyPreferences={operatorPreferences}
          dataPackageId={data.dataInfo?.packageId}
          operators={finalOperatorPool}
          targetSize={DEFAULT_DRAFT_TARGET_SIZE}
          ready={data.dataset !== null}
        />
      </RetainedDispatchPage>

      {garrisonDispatch && (
        <div hidden={activeTab !== 'squads' || squadMode !== garrisonDispatch.request.mode}>
          {garrisonDispatch.request.mode === 'standard' ? (
            <StandardPage
              userPresets={userPresets}
              setUserPresets={setUserPresets}
              dataset={data.dataset}
              constraints={garrisonDispatch.constraints}
              historyPreferences={operatorPreferences}
              dataPackageId={data.dataInfo?.packageId}
              finalOperatorPool={garrisonDispatch.pool}
              resetRevision={data.updateRevision}
              onConstraintsChange={updateDispatchConstraints}
              garrisonDispatch={dispatchControls}
              onMessage={setMessage}
            />
          ) : (
            <DraftPage
              onMessage={setMessage}
              onActiveDraftChange={setGarrisonDraftActive}
              dataset={data.dataset}
              operators={garrisonDispatch.pool}
              allowedOperatorIds={dispatchAllowedIds}
              garrisonDispatch={dispatchControls}
              targetSize={DEFAULT_DRAFT_TARGET_SIZE}
              ready={data.dataset !== null}
            />
          )}
        </div>
      )}

      {activeTab === 'setup' && (
        <>
          <OperatorsPage
            curatePresentation={curatePresentation}
            dataset={data.dataset}
            constraints={constraints}
            finalOperatorPool={finalOperatorPool}
            preferences={operatorPreferences}
            onConstraintsChange={updateConstraints}
            onPreferencesChange={(next) => {
              if (
                accountProgressionRank(next.accountProgressionMax) <
                accountProgressionRank(next.accountProgressionMin)
              ) {
                showNotice(
                  'Invalid account progression range\n\nEnd progression cannot be lower than Start progression.',
                )
                return
              }
              saveOperatorPreferences(next)
              setOperatorPreferences(next)
              notifyOperatorAppearanceChanged()
            }}
            onPoolChanged={markPoolChanged}
            onMessage={setMessage}
          />
        </>
      )}

      {activeTab === 'options' && (
        <SettingsPage
          version={__APP_VERSION__}
          operatorData={data}
          preferences={operatorPreferences}
          theme={theme}
          onThemeChange={changeTheme}
          onMetadataRegionChange={setMetadataRegion}
          onGameLocaleChange={setGameLocale}
          onBulkAppearanceChange={setBulkAppearance}
        />
      )}

      {pendingNavigation && (
        <DraftConfirmationDialog
          copy={{
            title: leavingGarrisonAttempt
              ? 'Discard this Garrison squad attempt?'
              : leavingManualGarrison
                ? 'Discard Garrison squad edits?'
                : 'Discard this Draft?',
            body: leavingGarrisonAttempt
              ? `Leaving this page will discard the unconfirmed squad for “${garrisonDispatch?.request.stageName}”. The Garrison stage will stay unchanged.`
              : leavingManualGarrison
                ? 'Leaving this page will discard the unconfirmed manual squad edits. The working Garrison will stay unchanged.'
                : 'Leaving now will discard this Draft and all your picks.',
            confirmLabel: 'Discard',
            suppressionLabel: '',
          }}
          allowSuppression={false}
          suppressSession={false}
          onSuppressSessionChange={() => {}}
          onCancel={() => setPendingNavigation(null)}
          onConfirm={confirmInterimExit}
        />
      )}

      <footer className="app-footer">
        <div className="status-line">
          <span role="status">{message}</span>
          {data.loadError && (
            <ActionError floating message={data.loadError} onDismiss={data.dismissError} />
          )}
        </div>
        <div className="data-summary">
          <span>App v{__APP_VERSION__}</span>
          <span>{data.dataInfo?.operatorCount ?? '—'} operators</span>
          <span>Data {displayDate(data.dataInfo?.generatedAt)}</span>
        </div>
      </footer>
    </main>
  )
}
