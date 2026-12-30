import { useCallback, useEffect, useState } from 'react'
import type { GameLocale, Operator, OperatorDataset } from '../../../shared/operators/operator'
import type { OperatorDataInfo, OperatorUpdateCheck } from '../../../shared/platform/desktop'
import { localizeOperatorDataset } from '../../../shared/operators/gameLocalization'

export interface OperatorDatasetController {
  dataset: OperatorDataset | null
  dataInfo: OperatorDataInfo | null
  updateCheck: OperatorUpdateCheck | null
  loadError: string | null
  dismissError: () => void
  retry: () => void
  updateStatus: string
  busy: boolean
  updateRevision: number
  checkUpdates: () => Promise<void>
  installUpdate: () => Promise<void>
}

export default function useOperatorDataset({
  gameLocale,
  onOperatorsLoaded,
  onMessage,
}: {
  gameLocale: GameLocale
  onOperatorsLoaded: (operators: readonly Operator[]) => void
  onMessage: (message: string) => void
}): OperatorDatasetController {
  const [dataset, setDataset] = useState<OperatorDataset | null>(null)
  const [dataInfo, setDataInfo] = useState<OperatorDataInfo | null>(null)
  const [updateCheck, setUpdateCheck] = useState<OperatorUpdateCheck | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const retry = () => {
    setLoadError(null)
    setAttempt((value) => value + 1)
  }
  const [updateStatus, setUpdateStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [updateRevision, setUpdateRevision] = useState(0)

  const loadData = useCallback(
    async (isActive: () => boolean = () => true): Promise<void> => {
      const [nextDataset, nextInfo] = await Promise.all([
        window.desktop.getOperatorDataset(),
        window.desktop.getOperatorDataInfo(),
      ])
      if (!isActive()) return
      setLoadError(null)
      const localized = localizeOperatorDataset(nextDataset, gameLocale)
      setDataset(localized)
      setDataInfo(nextInfo)
      onOperatorsLoaded(localized.operators)
      onMessage(nextInfo.warning ?? `${localized.operators.length} operators ready.`)
    },
    [gameLocale, onMessage, onOperatorsLoaded],
  )

  useEffect(() => {
    let active = true

    void (async () => {
      try {
        await loadData(() => active)
      } catch (reason: unknown) {
        if (!active) return
        setLoadError(reason instanceof Error ? reason.message : String(reason))
      }
    })()

    return () => {
      active = false
    }
  }, [loadData, attempt])

  const checkUpdates = useCallback(async (): Promise<void> => {
    setUpdateStatus('')
    setBusy(true)
    setLoadError(null)
    try {
      const result = await window.desktop.checkOperatorUpdates()
      setUpdateCheck(result)
      if (!result.online || result.latest === null) setLoadError(result.message)
      else {
        setUpdateStatus(result.message)
        onMessage(result.message)
      }
    } catch (reason) {
      setLoadError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }, [onMessage])

  const installUpdate = useCallback(async (): Promise<void> => {
    setUpdateStatus('')
    setBusy(true)
    setLoadError(null)
    try {
      const result = await window.desktop.updateOperatorData()
      await loadData()
      setUpdateCheck(null)
      setUpdateRevision((current) => current + 1)
      const message = result.updated
        ? `Operator and event data updated. ${result.warnings.length ? `${result.warnings.length} metadata warning(s).` : ''}`
        : 'Operator data was already current.'
      setUpdateStatus(message)
      onMessage(message)
    } catch (reason) {
      setLoadError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }, [loadData, onMessage])

  return {
    dataset,
    dismissError: () => setLoadError(null),
    loadError,
    retry,
    dataInfo,
    updateCheck,
    updateStatus,
    busy,
    updateRevision,
    checkUpdates,
    installUpdate,
  }
}
