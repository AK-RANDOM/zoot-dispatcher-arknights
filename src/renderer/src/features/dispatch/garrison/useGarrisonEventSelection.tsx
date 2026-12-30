import { useMemo } from 'react'

import { availableGarrisonEventStageTypes } from '../../../../../shared/garrison/garrisonEventCatalog'
import { garrisonEventHelperOperator } from '../../../../../shared/garrison/garrisonEventHelper'

type Dependencies = {
  eventId: string
  events: import('../../../../../shared/garrison/garrisonEventCatalog').GarrisonEvent[]
  metadataRegion: import('../../../../../shared/operators/operator').ReleaseServer
  operators: readonly import('../../../../../shared/operators/operator').Operator[]
  stageType: import('../../../../../shared/garrison/garrisonEventCatalog').GarrisonEventStageType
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

  return {
    availableStageTypes,
    eventOptions,
    selectedEvent,
    selectedEventStages,
    selectedStageType,
  }
}
