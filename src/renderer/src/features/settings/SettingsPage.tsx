import { ActionError } from '../../components/common/ActionError'
import { downloadChallenges } from '../daily-challenge/challengeDownloads'
import type { DraftConfirmationMode } from '../dispatch/draft/draftConfirmationPolicy'
import { useState } from 'react'
import type { OperatorPreferences } from '../../../../shared/operators/operatorPool'
import {
  gameLocales,
  type GameLocale,
  type ReleaseServer,
} from '../../../../shared/operators/operator'
import ArknightsAccountPanel from './ArknightsAccountPanel'
import { useImportedArknightsAccount } from '../../persistence/arknightsAccountState'
import ArtworkDownloadStatus from '../../components/artwork/ArtworkDownloadStatus'
import type { OperatorDatasetController } from '../../hooks/useOperatorDataset'
import type { AppTheme } from '../../persistence/rendererPersistence'
import { GAME_LOCALE_LABELS } from '../../../../shared/operators/gameLocalization'
import {
  setDraftActionConfirmationPreference,
  useDraftActionConfirmationPreference,
} from '../dispatch/draft/draftConfirmationPreferences'

const REPOSITORY = 'https://github.com/AK-RANDOM/zoot-dispatcher-arknights'
const WINDOWS_DOWNLOAD = REPOSITORY + '/releases/latest'

const icons = {
  account: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  region: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-5 5-5 15 0 20 5-5 5-15 0-20Z',
  appearance:
    'M12 2a10 10 0 1 0 0 20c4 0-1-6 4-6h2c6 0 5-14-6-14ZM7 11h.5M10 7h.5M15 7h.5M18 11h.5',
  gameplay:
    'M7 5h10c3 0 4 4 5 11 1 6-4 4-7 0H9c-3 4-8 6-7 0C3 9 4 5 7 5ZM6 11h4M8 9v4m7-1h.5M18 10h.5',
  updates: 'M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
  about: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.3',
}

function SettingsHeading({ icon, children }: { icon: keyof typeof icons; children: string }) {
  return (
    <h2 className="settings-heading">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icons[icon]} />
      </svg>
      {children}
    </h2>
  )
}

export default function SettingsPage({
  version,
  operatorData,
  preferences,
  theme,
  onThemeChange,
  onMetadataRegionChange,
  onGameLocaleChange,
  onBulkAppearanceChange,
}: {
  version: string
  operatorData: OperatorDatasetController
  preferences: OperatorPreferences
  theme: AppTheme
  onThemeChange: (theme: AppTheme) => void
  onMetadataRegionChange: (region: ReleaseServer) => void
  onGameLocaleChange: (locale: GameLocale) => void
  onBulkAppearanceChange: (choice: 'e1' | 'e2' | 'random' | 'account') => void
}): React.JSX.Element {
  const confirmDraftActions = useDraftActionConfirmationPreference()
  const importedAccount = useImportedArknightsAccount()
  const [selectedBulkAppearance, setBulkAppearanceChoice] = useState<
    'e1' | 'e2' | 'random' | 'account'
  >(preferences.defaultAppearance)

  const isBrowser = window.desktop.platform === 'browser'
  const accountSyncAvailable = !isBrowser || Boolean(import.meta.env.VITE_WEB_ACCOUNT_API_ORIGIN)
  const hasAccount = Boolean(importedAccount)
  const bulkAppearanceChoice =
    selectedBulkAppearance === 'account' && !hasAccount ? 'e2' : selectedBulkAppearance
  const { dataset, busy, updateCheck, checkUpdates, installUpdate } = operatorData
  const [downloading, setDownloading] = useState(false)
  const [downloadStatus, setDownloadStatus] = useState('')
  const [downloadError, setDownloadError] = useState<string | null>(null)
  async function updateChallenges() {
    if (!dataset) return
    setDownloadError(null)
    setDownloadStatus('')
    setDownloading(true)
    try {
      const count = await downloadChallenges(dataset.operators)
      setDownloadStatus(count ? 'Challenge calendar updated.' : 'Challenges are up to date.')
    } catch (e) {
      setDownloadError(
        e instanceof Error && !(e instanceof SyntaxError) && e.name !== 'ZodError'
          ? e.message
          : 'Invalid challenge download. Existing challenges are still available.',
      )
    } finally {
      setDownloading(false)
    }
  }
  const updateAvailable = updateCheck?.updateAvailable

  return (
    <section className="panel options-panel" aria-label="Settings">
      {(accountSyncAvailable || import.meta.env.DEV) && (
        <>
          <div className="account-heading">
            <SettingsHeading icon="account">Account</SettingsHeading>
            <button
              className="account-info-button"
              type="button"
              popoverTarget="account-info"
              aria-label="Account information"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d={icons.about} />
              </svg>
            </button>
            {!accountSyncAvailable && <small>Preview only</small>}
          </div>
          <ArknightsAccountPanel dataset={dataset} previewOnly={!accountSyncAvailable} />
        </>
      )}
      <SettingsHeading icon="region">Region &amp; Language</SettingsHeading>
      <div className="settings-group">
        <div className="option-setting">
          <div className="option-setting__copy">
            <strong id="metadata-region-heading">Metadata region</strong>
            <p>Sets operator and event availability, release dates and the Kernel pool.</p>
          </div>
          <label className="field">
            <span className="sr-only">Metadata region</span>
            <select
              value={preferences.metadataRegion}
              onChange={(event) => onMetadataRegionChange(event.target.value as ReleaseServer)}
            >
              <option value="global">EN / Global</option>
              <option value="cn">CN</option>
            </select>
          </label>
        </div>

        <div className="option-setting">
          <div className="option-setting__copy">
            <strong id="app-localization-heading">App Localization</strong>
            <p>Changes names and game terms. Menus stay in English.</p>
          </div>
          <label className="field">
            <span className="sr-only">App Localization</span>
            <select
              value={preferences.gameLocale}
              onChange={(event) => onGameLocaleChange(event.target.value as GameLocale)}
            >
              {gameLocales.map((locale) => (
                <option key={locale} value={locale}>
                  {GAME_LOCALE_LABELS[locale]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <SettingsHeading icon="appearance">Appearance</SettingsHeading>
      <div className="settings-group">
        <div className="option-setting">
          <div className="option-setting__copy">
            <strong>Theme</strong>
          </div>
          <label className="field">
            <span className="sr-only">Theme</span>
            <select
              value={theme}
              onChange={(event) => onThemeChange(event.target.value as AppTheme)}
            >
              <option value="rhodes">Rhodes</option>
              <option value="zoot">ZOOT</option>
              <option value="stronghold">Stronghold</option>
            </select>
          </label>
        </div>

        <div className="option-setting">
          <div className="option-setting__copy">
            <strong>Bulk operator appearance</strong>
            <p>
              Changes artwork for all loaded operators. Customize outfits in Operators → Curate.
            </p>
          </div>
          <div className="bulk-appearance-control">
            <label className="field">
              <span>Appearance</span>
              <select
                value={bulkAppearanceChoice}
                onChange={(event) =>
                  setBulkAppearanceChoice(event.target.value as 'e1' | 'e2' | 'random' | 'account')
                }
              >
                <option value="e1">Elite 1 for all</option>
                <option value="e2">Elite 2 for all</option>
                <option value="random">Randomize all</option>
                {hasAccount && <option value="account">Sync account outfits</option>}
              </select>
            </label>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onBulkAppearanceChange(bulkAppearanceChoice)}
            >
              Apply
            </button>
          </div>
        </div>
      </div>
      <SettingsHeading icon="gameplay">Gameplay</SettingsHeading>
      <div className="settings-group">
        <div className="option-setting">
          <div className="option-setting__copy">
            <strong>Draft action confirmations</strong>
            <p>
              A run ends when you finalize or discard it. A session ends when you close or reload
              the app.
            </p>
          </div>
          <label className="field">
            <span>Confirmation frequency</span>
            <select
              value={confirmDraftActions}
              onChange={(event) =>
                setDraftActionConfirmationPreference(event.target.value as DraftConfirmationMode)
              }
            >
              <option value="action">Confirm every action</option>
              <option value="run">Confirm every Draft run</option>
              <option value="session">Confirm every app session</option>
              <option value="never">Never</option>
            </select>
          </label>
        </div>
      </div>
      <>
        <SettingsHeading icon="updates">Data &amp; Updates</SettingsHeading>
        <div className="settings-group data-updates">
          <div className="option-setting">
            <div className="option-setting__copy">
              <strong>Operator data</strong>
              <p>Includes Garrison events.</p>
              <p className="data-update-status" role="status">
                {busy
                  ? updateAvailable
                    ? 'Updating operator and event data…'
                    : 'Checking for operator and event updates…'
                  : operatorData.updateStatus}
              </p>
            </div>
            <button
              type="button"
              className="secondary-button"
              disabled={downloading || busy || !dataset}
              onClick={() => void (updateAvailable ? installUpdate() : checkUpdates())}
            >
              {busy
                ? updateAvailable
                  ? 'Updating…'
                  : 'Checking…'
                : updateAvailable
                  ? 'Update data'
                  : 'Check data updates'}
            </button>
          </div>
          <div className="option-setting">
            <div className="option-setting__copy">
              <strong>Daily challenges</strong>
              <p>Update operator data before downloading monthly challenges.</p>
              <p role="status">{downloading ? 'Checking for new challenges…' : downloadStatus}</p>
              {downloadError && (
                <ActionError message={downloadError} onDismiss={() => setDownloadError(null)} />
              )}
            </div>
            <button
              className="secondary-button"
              type="button"
              disabled={busy || downloading || !dataset}
              onClick={() => void updateChallenges()}
            >
              {downloading ? 'Checking…' : 'Download challenges'}
            </button>
          </div>
        </div>
        {!isBrowser && <ArtworkDownloadStatus />}
      </>

      <SettingsHeading icon="about">About</SettingsHeading>
      <div className="settings-group">
        <div className="option-setting">
          <div className="option-setting__copy">
            <strong>ZOOT Squad Dispatcher</strong>
            <p>Version {version}</p>
          </div>
          <div className="settings-links">
            <a href={REPOSITORY} target="_blank" rel="noreferrer">
              GitHub repository
            </a>
            <a href={REPOSITORY + '/blob/main/LICENSE'} target="_blank" rel="noreferrer">
              MIT license
            </a>
            <a
              href={REPOSITORY + '/blob/main/THIRD_PARTY_NOTICES.md'}
              target="_blank"
              rel="noreferrer"
            >
              Credits &amp; notices
            </a>
          </div>
        </div>
        {isBrowser && (
          <div className="option-setting">
            <div className="option-setting__copy">
              <strong>Windows app</strong>
            </div>
            <a className="secondary-button options-windows-download" href={WINDOWS_DOWNLOAD}>
              Windows downloads (x64)
            </a>
          </div>
        )}
      </div>
    </section>
  )
}
