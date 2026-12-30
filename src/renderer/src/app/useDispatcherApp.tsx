import useAppNavigation from './useAppNavigation'

import { parseShareLink } from '../components/sharing/shareLinks'

import { useAppDialogs } from './AppDialogs'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { initializeCompactCardViewport } from '../hooks/useCompactDispatchViewport'

import {
  garrisonDispatchPool,
  type GarrisonDispatchRequest,
  type GarrisonDispatchControls,
} from '../features/dispatch/garrison/garrisonDispatch'

import useCuratePresentation from '../features/operators/curate/useCuratePresentation'

import useOperatorDataset from '../hooks/useOperatorDataset'
import {
  createDefaultConstraints,
  type RandomizerConstraints,
} from '../../../shared/squad/constraints'
import type { GameLocale, Operator, ReleaseServer } from '../../../shared/operators/operator'
import {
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
import {
  INVALID_RELEASE_RANGE_MESSAGE,
  WINDOWS_DOWNLOAD_NOTICE,
  AppTab,
  SquadMode,
  PendingNavigation,
  GarrisonDispatchSession,
} from './AppSupport'

export default function useDispatcherApp() {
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

  const {
    confirmInterimExit,
    leavingGarrisonAttempt,
    leavingManualGarrison,
    selectMainTab,
    selectSquadMode,
  } = useAppNavigation({
    activeTab,
    draftActive,
    garrisonDispatch,
    garrisonDraftActive,
    garrisonManualEditing,
    pendingNavigation,
    setActiveTab,
    setDraftActive,
    setDraftRevision,
    setGarrisonDispatch,
    setGarrisonDraftActive,
    setGarrisonManualEditRevision,
    setGarrisonManualEditing,
    setLink,
    setPendingNavigation,
    setSquadMode,
    squadMode,
  })

  return {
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
  }
}
