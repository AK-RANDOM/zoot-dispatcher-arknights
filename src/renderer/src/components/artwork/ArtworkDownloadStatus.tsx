import { ActionError } from '../common/ActionError'
import { useAppDialogs } from '../../app/AppDialogs'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ArtworkStorageInfo, PortraitSyncProgress } from '../../../../shared/platform/desktop'

export function artworkAction(progress: PortraitSyncProgress): string {
  switch (progress.status) {
    case 'idle':
      return 'Download All'
    case 'downloading':
      return 'Pause'
    case 'cancelled':
      return 'Resume'
    case 'failed':
      return 'Retry'
    case 'complete':
      return progress.failed || progress.unavailable ? 'Retry' : 'Check Artwork'
  }
}

export default function ArtworkDownloadStatus(): React.JSX.Element {
  const { confirmAction } = useAppDialogs()
  const [progress, setProgress] = useState<PortraitSyncProgress | null>(null)
  const [storage, setStorage] = useState<ArtworkStorageInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const storageRequest = useRef<Promise<void> | null>(null)
  const refreshAfterRequest = useRef(false)
  const mounted = useRef(false)
  const refreshStorage = useCallback(function refreshStorage(invalidate = false): void {
    if (storageRequest.current) {
      // A terminal download/clear may change files after the current scan began.
      if (invalidate) refreshAfterRequest.current = true
      return
    }
    refreshAfterRequest.current = false
    const request = window.desktop
      .getArtworkStorageInfo()
      .then((next) => {
        if (mounted.current) setStorage(next)
      })
      .catch((e: unknown) => {
        if (mounted.current) setError(String(e))
      })
      .finally(() => {
        if (storageRequest.current === request) {
          storageRequest.current = null
          if (refreshAfterRequest.current && mounted.current) refreshStorage()
        }
      })
    storageRequest.current = request
  }, [])
  const [pending, setPending] = useState<'Starting…' | 'Pausing…' | 'Clearing…' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    let receivedEvent = false
    mounted.current = true
    refreshStorage()
    const unsubscribe = window.desktop.onPortraitSyncProgress((next) => {
      if (!active) return
      receivedEvent = true
      setProgress(next)
      if (next.status !== 'downloading') refreshStorage(true)
      if (next.status === 'downloading')
        setPending((current) => (current === 'Starting…' ? null : current))
    })
    void window.desktop.getPortraitSyncProgress().then(
      (next) => {
        if (active && !receivedEvent) setProgress(next)
      },
      (reason) => {
        if (active && !receivedEvent) setError(String(reason))
      },
    )
    return () => {
      active = false
      mounted.current = false
      unsubscribe()
    }
  }, [refreshStorage, attempt])

  if (!progress) {
    return (
      <div className="artwork-download-status">
        {error ? (
          <>
            <span role="alert">{error}</span>
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setError(null)
                setAttempt((value) => value + 1)
              }}
            >
              Retry
            </button>
          </>
        ) : (
          <span role="status">Checking artwork cache…</span>
        )}
      </div>
    )
  }

  const downloading = progress.status === 'downloading'
  const showProgress =
    progress.total > 0 &&
    (downloading || progress.status === 'cancelled' || progress.status === 'failed')
  const run = async (action: 'clear' | 'pause' | 'start') => {
    if (
      action === 'clear' &&
      !(await confirmAction({
        confirmLabel: 'Delete',
        title: 'Delete downloaded artwork?',
        message: 'Bundled assets and personal data will be preserved.',
      }))
    )
      return
    setPending(action === 'clear' ? 'Clearing…' : action === 'pause' ? 'Pausing…' : 'Starting…')
    setError(null)
    try {
      if (action === 'clear') setStorage(await window.desktop.clearDownloadedArtwork())
      else if (action === 'pause') await window.desktop.cancelPortraitSync()
      else await window.desktop.startCompleteArtworkDownload()
    } catch (reason) {
      setError(String(reason))
    } finally {
      // Start stays pending only until the first progress event. Its promise
      // may settle while the separate pause request is still in flight.
      setPending((current) => (action === 'start' && current !== 'Starting…' ? current : null))
    }
  }

  return (
    <div className="artwork-download-status">
      <div className="artwork-download-status__heading">
        <div>
          <strong>Offline artwork</strong>
          <small>
            {storage
              ? storage.totalFiles.toLocaleString() +
                ' cached images · ' +
                (storage.totalBytes >= 1024 ** 3
                  ? (storage.totalBytes / 1024 ** 3).toFixed(2) + ' GiB'
                  : (storage.totalBytes / 1024 ** 2).toFixed(1) + ' MiB')
              : 'Checking cache…'}
          </small>
        </div>
        <div className="artwork-download-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() =>
              void window.desktop
                .openArtworkStorageFolder()
                .catch((reason) => setError(String(reason)))
            }
          >
            Open Folder
          </button>
          <button
            type="button"
            className="danger-button"
            disabled={downloading || !!pending}
            onClick={() => void run('clear')}
          >
            {pending === 'Clearing…' ? pending : 'Clear Cache'}
          </button>
          <button
            type="button"
            className={downloading ? 'secondary-button' : 'randomize-button'}
            disabled={!!pending}
            onClick={() => void run(downloading ? 'pause' : 'start')}
          >
            {pending && pending !== 'Clearing…' ? pending : artworkAction(progress)}
          </button>
        </div>
      </div>
      <div className="artwork-download-status__heading">
        <span role="status">{progress.message}</span>
        {showProgress && (
          <span>
            {progress.completed.toLocaleString()} / {progress.total.toLocaleString()} assets ·{' '}
            {Math.round((100 * progress.completed) / progress.total)}%
          </span>
        )}
      </div>
      {showProgress && (
        <progress aria-label="Artwork download" value={progress.completed} max={progress.total} />
      )}
      {progress.cached !== undefined && (
        <small>
          {progress.cached.toLocaleString()} reused · {(progress.downloaded ?? 0).toLocaleString()}{' '}
          downloaded · {progress.unavailable ?? 0} unavailable · {progress.failed ?? 0} failed
        </small>
      )}
      <details>
        <summary>Storage details</summary>
        <small>Location: {storage?.path ?? 'Loading…'}</small>
        {storage?.categories.map((category) => (
          <div key={category.name}>
            <small>
              {{
                images: 'Operator avatars',
                portraits: 'Promotion portraits',
                'appearance-avatars': 'Appearance avatars',
                'skin-portraits': 'Outfit portraits',
                'skin-avatars': 'Outfit avatars',
                'shared-artwork': 'Shared artwork',
              }[category.name] ?? 'Artwork'}
              : {category.files.toLocaleString()} files · {(category.bytes / 1024 ** 2).toFixed(1)}{' '}
              MiB
            </small>
          </div>
        ))}
      </details>
      {storage?.warning && <p role="alert">{storage.warning}</p>}
      {error && <ActionError message={error} onDismiss={() => setError(null)} />}
    </div>
  )
}
