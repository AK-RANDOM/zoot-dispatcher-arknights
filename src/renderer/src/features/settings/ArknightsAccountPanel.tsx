import { operatorIndex } from '../../../../shared/operators/operatorIndex'
import {
  accountEmailFor,
  forgetAccountEmail,
  rememberAccountEmail,
} from '../../components/common/accountEmail'
import { useEffect, useState } from 'react'
import type {
  ArknightsAccountServer,
  ImportedArknightsAccount,
} from '../../../../shared/account/arknightsAccount'
import { resolveArknightsSkinIdentity } from '../../../../shared/account/arknightsAccountReconciliation'
import type { OperatorDataset } from '../../../../shared/operators/operator'
import {
  notifyImportedArknightsAccountChanged,
  loadImportedArknightsAccount,
  useImportedArknightsAccount,
} from '../../persistence/arknightsAccountState'
import './ArknightsAccountPanel.css'

const SERVER_LABELS: Record<ArknightsAccountServer, string> = {
  en: 'EN / Global',
  jp: 'JP',
  kr: 'KR',
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function resolveAvatarImage(
  snapshot: ImportedArknightsAccount,
  dataset: OperatorDataset | null,
): Promise<string | null> {
  const avatar = snapshot.avatar
  if (!avatar?.id) return null

  if (avatar.id.startsWith('avatar_')) {
    return window.desktop.getArknightsProfileAvatar(avatar.id)
  }
  if (avatar.type !== 'ASSISTANT' || !dataset) return null

  const nativeSkin = resolveArknightsSkinIdentity(dataset, avatar.id)
  if (nativeSkin) {
    const operator = operatorIndex(dataset.operators).byId.get(nativeSkin.operatorId)
    const defaultArt = operator?.defaultArts?.find((art) => art.id === nativeSkin.skinId)
    if (defaultArt?.avatarId) return window.desktop.getOperatorAvatarAsset(defaultArt.avatarId)
    const skin = operator?.skins?.find((candidate) => candidate.id === nativeSkin.skinId)
    if (skin?.avatarId) return window.desktop.getOperatorAvatarAsset(skin.avatarId)
    return nativeSkin.appearance === 'default'
      ? window.desktop.getOperatorImage(nativeSkin.operatorId)
      : window.desktop.getOperatorSkinAvatar(nativeSkin.operatorId, nativeSkin.skinId)
  }

  if (/^char_[a-z0-9_]+$/i.test(avatar.id)) {
    return window.desktop.getOperatorImage(avatar.id)
  }
  return null
}

export default function ArknightsAccountPanel({
  dataset,
  previewOnly = false,
}: {
  previewOnly?: boolean
  dataset: OperatorDataset | null
}): React.JSX.Element {
  const [server, setServer] = useState<ArknightsAccountServer>('en')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const importedAccount = useImportedArknightsAccount()
  const snapshot = previewOnly ? null : (importedAccount ?? null)
  const [avatarImageUrl, setAvatarImageUrl] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [busy, setBusy] = useState<'code' | 'sync' | 'clear' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshOpen, setRefreshOpen] = useState(false)

  useEffect(() => {
    if (previewOnly) return
    let active = true
    void loadImportedArknightsAccount().catch((nextError) => {
      if (!active) return
      setError(formatError(nextError))
    })
    return () => {
      active = false
    }
  }, [previewOnly])

  useEffect(() => {
    if (snapshot) setServer(snapshot.server)
    setRefreshOpen(false)
    setEmail('')
    setCode('')
  }, [snapshot])

  useEffect(() => {
    let active = true
    setAvatarImageUrl(null)
    if (snapshot) {
      void resolveAvatarImage(snapshot, dataset)
        .then((image) => {
          if (active) setAvatarImageUrl(image)
        })
        .catch(() => {
          if (active) setAvatarImageUrl(null)
        })
    }
    return () => {
      active = false
    }
  }, [dataset, snapshot])

  const requestCode = async (): Promise<void> => {
    setBusy('code')
    setError(null)
    try {
      await window.desktop.requestArknightsLoginCode(server, email)
    } catch (nextError) {
      setError(formatError(nextError))
    } finally {
      setBusy(null)
    }
  }

  const syncAccount = async (): Promise<void> => {
    setBusy('sync')
    setError(null)
    try {
      const result = await window.desktop.syncArknightsAccount(server, email, code)
      rememberAccountEmail(result.snapshot, email)
      notifyImportedArknightsAccountChanged(result.snapshot)
      setServer(result.snapshot.server)
      setWarnings(result.warnings)
      setCode('')
      setRefreshOpen(false)
    } catch (nextError) {
      setError(formatError(nextError))
    } finally {
      setBusy(null)
    }
  }

  const clearSnapshot = async (): Promise<void> => {
    setBusy('clear')
    setError(null)
    try {
      await window.desktop.clearImportedArknightsAccount()
      forgetAccountEmail()
      notifyImportedArknightsAccountChanged(null)
      setWarnings([])
      setEmail('')
      setCode('')
      setRefreshOpen(false)
    } catch (nextError) {
      setError(formatError(nextError))
    } finally {
      setBusy(null)
    }
  }

  const authOpen = snapshot === null || refreshOpen

  return (
    <div className="arknights-account" aria-label="Arknights account">
      {snapshot && (
        <div className="arknights-account__compact">
          <div className="arknights-account__account-info">
            {avatarImageUrl && (
              <img
                className="arknights-account__avatar"
                src={avatarImageUrl}
                alt="Profile avatar"
                draggable={false}
              />
            )}
            <div className="arknights-account__account-copy">
              <small className="arknights-account__server">
                {SERVER_LABELS[snapshot.server]} Server
              </small>
              <span>
                {snapshot.accountName ?? 'Imported account'} (UID: {snapshot.uid ?? '—'})
              </span>
              <small>Last sync: {new Date(snapshot.fetchedAt).toLocaleString()}</small>
            </div>
          </div>

          <div className="arknights-account__operator-info">
            <span>
              <small>Operators Owned</small>
              <strong>{snapshot.operators.length}</strong>
            </span>
            <span>
              <small>Outfits Owned</small>
              <strong>{snapshot.ownedSkinIds.length}</strong>
            </span>
          </div>

          <button
            type="button"
            className="danger-button"
            disabled={busy !== null}
            onClick={() => void clearSnapshot()}
          >
            {busy === 'clear' ? 'Unlinking…' : 'Unlink'}
          </button>

          <button
            type="button"
            className="secondary-button"
            disabled={busy !== null || refreshOpen}
            onClick={() => {
              setServer(snapshot.server)
              setEmail(accountEmailFor(snapshot))
              setCode('')
              setError(null)
              setRefreshOpen(true)
            }}
          >
            Sync account
          </button>
        </div>
      )}

      <div
        id="account-info"
        className="account-info-popup"
        popover="auto"
        role="note"
        aria-label="Account information"
      >
        Unofficial read-only integration. Signing in may disconnect an active Arknights game
        session. After a successful sync, your email is saved on this device for the next sync.
        Unlink removes it. Verification codes and login tokens are not saved.
      </div>
      {authOpen && (
        <div className="arknights-account__auth settings-group option-setting">
          {snapshot && (
            <div className="arknights-account__auth-heading">
              <strong>Sync account</strong>
              <button
                type="button"
                className="secondary-button"
                disabled={busy !== null}
                onClick={() => {
                  setEmail('')
                  setCode('')
                  setError(null)
                  setRefreshOpen(false)
                }}
              >
                Cancel
              </button>
            </div>
          )}
          <div className="arknights-account__fields">
            <label className="field">
              <span>Server</span>
              <select
                value={server}
                disabled={previewOnly || busy !== null}
                onChange={(event) => setServer(event.target.value as ArknightsAccountServer)}
              >
                {(Object.entries(SERVER_LABELS) as Array<[ArknightsAccountServer, string]>).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label className="field">
              <span>YoStar email</span>
              <input
                type="email"
                value={email}
                autoComplete="email"
                disabled={previewOnly || busy !== null}
                placeholder="dr@example.com"
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="secondary-button"
              disabled={previewOnly || busy !== null || email.trim().length === 0}
              onClick={() => void requestCode()}
            >
              {busy === 'code' ? 'Sending…' : 'Send code'}
            </button>
            <label className="field">
              <span>Verification code</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                maxLength={6}
                disabled={previewOnly || busy !== null}
                placeholder="123456"
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </label>
            <button
              type="button"
              className="secondary-button"
              disabled={
                previewOnly || busy !== null || email.trim().length === 0 || code.length !== 6
              }
              onClick={() => void syncAccount()}
            >
              {busy === 'sync' ? 'Syncing…' : 'Sync account'}
            </button>
          </div>
        </div>
      )}

      {error && (
        <strong className="status-error arknights-account__error" aria-live="assertive">
          {error}
        </strong>
      )}

      {warnings.length > 0 && (
        <div className="arknights-account__warnings">
          <strong>Sync warnings</strong>
          {warnings.map((warning) => (
            <span key={warning}>{warning}</span>
          ))}
        </div>
      )}
    </div>
  )
}
