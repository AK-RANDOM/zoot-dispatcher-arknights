import { useInterfaceLanguage } from './interfaceLanguage'
import { StageLanguage } from '../features/daily-challenge/stageLanguage'
import { ActionError } from '../components/common/ActionError'
import DispatchModeIcon, { isStarterTabLabel } from '../components/dispatch/DispatchModeIcon'

import zootIcon from '../assets/zoot.png'

import DailyChallengePage from '../features/daily-challenge/DailyChallengePage'
import HistoryPage from '../features/history/HistoryPage'
import { createHistoryContext } from '../../../shared/history/squadHistory'

import DraftPage from '../features/dispatch/draft/DraftPage'
import DraftConfirmationDialog from '../features/dispatch/draft/DraftConfirmationDialog'
import RetainedDispatchPage from './RetainedDispatchPage'
import GarrisonPage from '../features/dispatch/garrison/GarrisonPage'

import ISStarterPage from '../features/dispatch/is-starter/ISStarterPage'
import OperatorsPage from '../features/operators/OperatorsPage'

import SettingsPage from '../features/settings/SettingsPage'
import StandardPage from '../features/dispatch/standard/StandardPage'

import { accountProgressionRank } from '../../../shared/operators/operatorPool'

import { saveOperatorPreferences } from '../persistence/operatorPreferencesStorage'

import { dismissWarning } from '../persistence/rendererPersistence'
import { notifyOperatorAppearanceChanged } from '../components/common/operatorAppearance'

import {
  DEFAULT_DRAFT_TARGET_SIZE,
  WINDOWS_DOWNLOAD_NOTICE,
  tabIcons,
  displayDate,
} from './AppSupport'
import useDispatcherApp from './useDispatcherApp'

export default function App(): React.JSX.Element {
  const { t } = useInterfaceLanguage()
  const {
    activeTab,
    changeTheme,
    confirmInterimExit,
    constraints,
    curatePresentation,
    data,
    dispatchAllowedIds,
    dispatchControls,
    draftRevision,
    finalOperatorPool,
    garrisonDispatch,
    garrisonManualEditRevision,
    leavingGarrisonAttempt,
    leavingManualGarrison,
    link,
    markPoolChanged,
    message,
    operatorPreferences,
    pendingNavigation,
    poolRevision,
    selectMainTab,
    selectSquadMode,
    setActiveTab,
    setBulkAppearance,
    setDraftActive,
    setGameLocale,
    setGarrisonDraftActive,
    setGarrisonManualEditing,
    setMessage,
    setMetadataRegion,
    setOperatorPreferences,
    setPendingNavigation,
    setShowWindowsDownloadNotice,
    setSquadMode,
    setUserPresets,
    showNotice,
    showWindowsDownloadNotice,
    squadMode,
    startGarrisonDispatch,
    theme,
    updateConstraints,
    updateDispatchConstraints,
    userPresets,
  } = useDispatcherApp()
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
                <strong>{t('load.unavailable')}</strong>
                <p>{window.desktop.platform === 'browser' ? t('load.hint') : data.loadError}</p>
              </div>
              <button type="button" className="randomize-button" onClick={data.retry}>
                {t('load.retry')}
              </button>
            </>
          ) : (
            <strong role="status">{t('load.progress')}</strong>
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
            <strong>{t('windows.title')}</strong> {t('windows.hint')}
          </p>
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              dismissWarning(WINDOWS_DOWNLOAD_NOTICE)
              setShowWindowsDownloadNotice(false)
            }}
          >
            {t('action.dismiss')}
          </button>
        </aside>
      )}

      <nav className="main-tabs" aria-label={t('nav.main')}>
        {(
          [
            ['squads', t('nav.squads')],
            ['daily', t('nav.daily')],
            ['history', t('nav.history')],
            ['setup', t('nav.setup')],
            ['options', t('nav.options')],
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
        <StageLanguage locale={operatorPreferences.gameLocale}>
          <DailyChallengePage
            link={link?.tab === 'daily' ? link : null}
            operators={data.dataset?.operators ?? []}
          />
        </StageLanguage>
      </RetainedDispatchPage>

      {activeTab === 'squads' && (
        <nav className="squad-mode-tabs dispatch-mode-tabs" aria-label={t('nav.modes')}>
          {(
            [
              ['standard', t('mode.standard')],
              ['draft', t('mode.draft')],
              ['is-opening', isStarterTabLabel],
              ['garrison', t('mode.garrison')],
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
