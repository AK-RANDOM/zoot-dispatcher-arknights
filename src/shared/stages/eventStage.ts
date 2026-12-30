import snapshot from './eventStages.json'

const events: Readonly<Record<string, Readonly<Record<string, string>>>> = snapshot

/** Only qualify codes already present in the selected regional catalog.
 * Never infer an identity from a translated title, display code or Daily mode.
 */
export function eventBaseStageId(eventId: string, code: string): string | undefined {
  if (!Object.hasOwn(events, eventId)) return undefined
  const stages = events[eventId]
  return Object.hasOwn(stages, code) ? stages[code] : undefined
}
