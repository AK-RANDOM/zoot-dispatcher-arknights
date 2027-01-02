import { type ShareRoute } from '../components/sharing/shareLinks'

import { slidersIconPath } from '../components/common/slidersIcon'

import { type GarrisonDispatchRequest } from '../features/dispatch/garrison/garrisonDispatch'

import { type RandomizerConstraints } from '../../../shared/squad/constraints'
import type { Operator } from '../../../shared/operators/operator'

export const INVALID_RELEASE_RANGE_MESSAGE =
  'Invalid operator release range\n\nThe maximum release bound cannot be earlier than the minimum release bound.\nPlease adjust one of the release bounds.'

export const DEFAULT_DRAFT_TARGET_SIZE = 12

export const WINDOWS_DOWNLOAD_NOTICE = 'web-windows-download-banner'

export type AppTab = 'daily' | 'history' | 'squads' | 'setup' | 'options'

export type SquadMode = 'standard' | 'garrison' | 'draft' | 'is-opening'

export const tabIcons: Record<AppTab, string> = {
  squads: 'M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3',
  daily:
    'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M9 15l2 2 4-4',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2',
  setup:
    'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2M17 4a4 4 0 0 1 0 8m2 3a5 5 0 0 1 3 4.6V21',
  options: slidersIconPath,
}

export type PendingNavigation = { route: ShareRoute } | { tab: AppTab } | { mode: SquadMode }

export interface GarrisonDispatchSession {
  request: GarrisonDispatchRequest
  constraints: RandomizerConstraints
  pool: Operator[]
}

export function displayDate(value: string | null | undefined): string {
  if (!value) return 'unknown'
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? 'unknown' : date.toLocaleDateString()
}
