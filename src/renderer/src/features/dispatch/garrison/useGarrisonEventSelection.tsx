import { useMemo, useRef } from 'react'

import type { Operator } from '../../../../../shared/operator'
import { availableGarrisonEventStageTypes } from '../../../../../shared/garrisonEventCatalog'

import { garrisonEventHelperOperator } from '../../../../../shared/garrisonEventHelper'

type Dependencies = {
  eventId: string
  events: import('../../../../../shared/garrisonEventCatalog').GarrisonEvent[]
  metadataRegion: import('../../../../../shared/operator').ReleaseServer
  operators: readonly import('../../../../../shared/operator').Operator[]
  stageType: import('../../../../../shared/garrisonEventCatalog').GarrisonEventStageType
}
export default function useGarrisonEventSelection({
  eventId,
  events,
  metadataRegion,
  operators,
  stageType,
}: Dependencies) {
  const selectedEvent = events.find((event) => event.id === eventId)
  const eventOptions = useMemo(
    () =>
      events.map((event) => ({
        id: event.id,
        name: event.name,
        representative: garrisonEventHelperOperator(event, operators, metadataRegion),
        group: event.group === 'main' ? 'Main Story' : 'Side Story',
      })),
    [events, operators, metadataRegion],
  )
  const availableStageTypes = selectedEvent ? availableGarrisonEventStageTypes(selectedEvent) : []
  // The selected type may not exist for the next event. Always use a valid option.
  const selectedStageType = availableStageTypes.includes(stageType)
    ? stageType
    : (availableStageTypes[0] ?? 'standard')
  const selectedEventStages = selectedEvent?.stages[selectedStageType] ?? []

  const loadedEventCatalog = useRef<{
    key: string
    operators: readonly Operator[]
  } | null>(null)
  return {
    availableStageTypes,
    eventOptions,
    loadedEventCatalog,
    selectedEvent,
    selectedEventStages,
    selectedStageType,
  }
}
