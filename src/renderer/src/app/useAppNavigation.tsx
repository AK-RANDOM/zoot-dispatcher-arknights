import { parseShareLink, type ShareRoute } from '../components/sharing/shareLinks'

import { useCallback, useEffect } from 'react'

import { AppTab, SquadMode } from './AppSupport'

type Dependencies = {
  activeTab: import('./AppSupport').AppTab
  draftActive: boolean
  garrisonDispatch: import('./AppSupport').GarrisonDispatchSession | null
  garrisonDraftActive: boolean
  garrisonManualEditing: boolean
  pendingNavigation: import('./AppSupport').PendingNavigation | null
  setActiveTab: React.Dispatch<React.SetStateAction<import('./AppSupport').AppTab>>
  setDraftActive: React.Dispatch<React.SetStateAction<boolean>>
  setDraftRevision: React.Dispatch<React.SetStateAction<number>>
  setGarrisonDispatch: React.Dispatch<
    React.SetStateAction<import('./AppSupport').GarrisonDispatchSession | null>
  >
  setGarrisonDraftActive: React.Dispatch<React.SetStateAction<boolean>>
  setGarrisonManualEditRevision: React.Dispatch<React.SetStateAction<number>>
  setGarrisonManualEditing: React.Dispatch<React.SetStateAction<boolean>>
  setLink: React.Dispatch<
    React.SetStateAction<import('../components/sharing/shareLinks').ShareRoute | null>
  >
  setPendingNavigation: React.Dispatch<
    React.SetStateAction<import('./AppSupport').PendingNavigation | null>
  >
  setSquadMode: React.Dispatch<React.SetStateAction<import('./AppSupport').SquadMode>>
  squadMode: import('./AppSupport').SquadMode
}
export default function useAppNavigation({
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
}: Dependencies) {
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
  return {
    confirmInterimExit,
    leavingGarrisonAttempt,
    leavingManualGarrison,
    selectMainTab,
    selectSquadMode,
  }
}
