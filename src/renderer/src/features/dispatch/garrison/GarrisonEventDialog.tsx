import { type GarrisonEventStageType } from '../../../../../shared/garrison/garrisonEventCatalog'

import EventSelectorDropdown from '../../../components/common/EventSelectorDropdown'

type Props = Pick<
  ReturnType<typeof import('./useGarrisonSession').default>,
  | 'addEvent'
  | 'availableStageTypes'
  | 'conflictDraft'
  | 'eventDialog'
  | 'eventId'
  | 'eventNotice'
  | 'eventOptions'
  | 'eventTitleId'
  | 'events'
  | 'eventsLoading'
  | 'selectedEvent'
  | 'selectedEventStages'
  | 'selectedStageType'
  | 'setEventId'
  | 'setEventNotice'
  | 'setStageType'
  | 'stageEditor'
>
export default function GarrisonEventDialog({
  addEvent,
  availableStageTypes,
  conflictDraft,
  eventDialog,
  eventId,
  eventNotice,
  eventOptions,
  eventTitleId,
  events,
  eventsLoading,
  selectedEvent,
  selectedEventStages,
  selectedStageType,
  setEventId,
  setEventNotice,
  setStageType,
  stageEditor,
}: Props): React.JSX.Element {
  return (
    <dialog
      ref={eventDialog}
      className="setup-dialog garrison-event-dialog"
      aria-labelledby={eventTitleId}
      onClose={(event) => event.currentTarget.querySelector('details')?.removeAttribute('open')}
    >
      <header>
        <h2 id={eventTitleId}>Add Event</h2>
        <button
          className="icon-button"
          type="button"
          aria-label="Close Add Event"
          onClick={() => eventDialog.current?.close()}
        >
          ×
        </button>
      </header>
      <div className="dispatch-setup__body">
        <div className="garrison-event-picker">
          <span>Event</span>
          <EventSelectorDropdown
            label="Event name"
            showLabel={false}
            options={eventOptions}
            value={eventId}
            groups={['Main Story', 'Side Story']}
            placeholder={
              eventsLoading
                ? 'Loading events…'
                : events.length
                  ? 'Quick add event'
                  : 'Events unavailable'
            }
            disabled={
              eventsLoading || !events.length || stageEditor !== null || conflictDraft !== null
            }
            onChange={(id) => {
              setEventNotice('')
              setEventId(id)
              return true
            }}
          />
        </div>
        <label className="garrison-type-selector">
          <span>Stage type</span>
          <select
            aria-label="Stage type"
            value={selectedStageType}
            disabled={
              availableStageTypes.length === 0 || stageEditor !== null || conflictDraft !== null
            }
            onChange={(event) => {
              setEventNotice('')
              setStageType(event.target.value as GarrisonEventStageType)
            }}
          >
            {availableStageTypes.map((type) => (
              <option key={type} value={type}>
                {type === 'standard'
                  ? 'Standard Stage'
                  : type === 'h'
                    ? 'H Stage'
                    : type === 'ex'
                      ? 'EX Stage'
                      : 'S Stage'}
              </option>
            ))}
          </select>
        </label>

        {eventNotice && (
          <p role="status" className="garrison-event-error">
            {eventNotice}
          </p>
        )}
      </div>
      <footer>
        <button
          className="secondary-button"
          type="button"
          onClick={() => eventDialog.current?.close()}
        >
          Cancel
        </button>
        <button
          type="button"
          className="randomize-button"
          disabled={!selectedEventStages.length || stageEditor !== null || conflictDraft !== null}
          onClick={addEvent}
          title={
            selectedEvent
              ? `Add ${selectedEventStages.length} ${selectedStageType.toUpperCase()} stages from ${selectedEvent.name}`
              : 'Select an event first'
          }
        >
          Add Event
        </button>
      </footer>
    </dialog>
  )
}
