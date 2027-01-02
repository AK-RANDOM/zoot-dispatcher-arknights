import type { GameLocale, ReleaseServer } from '../../shared/operators/operator'
import type { GarrisonEvent } from '../../shared/garrison/garrisonEventCatalog'
import { getOperatorDataClient } from './operatorDataService'

/** Catalogs belong to the active package; no separate network/cache revision exists. */
export async function getGarrisonEventCatalog(
  region: ReleaseServer,
  locale: GameLocale,
): Promise<GarrisonEvent[]> {
  return getOperatorDataClient().getCatalog(region, locale)
}
