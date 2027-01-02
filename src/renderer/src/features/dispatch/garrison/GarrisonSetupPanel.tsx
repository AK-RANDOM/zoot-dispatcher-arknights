import GarrisonActionIcon from './GarrisonActionIcon'
import ClearSquadButton from '../../../components/dispatch/ClearSquadButton'
import DispatchSetupPanel from '../../../components/dispatch/DispatchSetupPanel'

import SquadShareButton from '../../../components/sharing/SquadShareButton'

type Props = Pick<
  ReturnType<typeof import('./useGarrisonSession').default>,
  | 'applySetup'
  | 'beginNewGarrison'
  | 'changeDuplicatePolicy'
  | 'clearEverySquad'
  | 'confirmDiscardIfNeeded'
  | 'conflictDraft'
  | 'deleteSelectedGarrison'
  | 'dirty'
  | 'library'
  | 'loadGarrison'
  | 'operatorById'
  | 'saveGarrison'
  | 'selectedGarrison'
  | 'selectedGarrisonId'
  | 'setNameDialog'
  | 'setup'
  | 'stageCountLabel'
  | 'stageEditor'
  | 'working'
>
export default function GarrisonSetupPanel({
  applySetup,
  beginNewGarrison,
  changeDuplicatePolicy,
  clearEverySquad,
  confirmDiscardIfNeeded,
  conflictDraft,
  deleteSelectedGarrison,
  dirty,
  library,
  loadGarrison,
  operatorById,
  saveGarrison,
  selectedGarrison,
  selectedGarrisonId,
  setNameDialog,
  setup,
  stageCountLabel,
  stageEditor,
  working,
}: Props): React.JSX.Element {
  return (
    <DispatchSetupPanel
      mode="garrison"
      setup={{
        onOpen: setup.onOpen,
        onCancel: setup.onCancel,
        onApply: applySetup,
        disabled: !!stageEditor || !!conflictDraft,
      }}
      secondaryActions={
        <ClearSquadButton
          label="Clear all stage squads"
          disabled={
            stageEditor !== null ||
            conflictDraft !== null ||
            !working.stages.some((stage) => stage.operatorIds.length > 0)
          }
          onClick={clearEverySquad}
        />
      }
      summary={{
        heading: working.name,
        detail: `${stageCountLabel} · Duplicates ${working.duplicateOperatorsAllowed ? 'allowed' : 'off'}`,
      }}
      actions={
        <div className="mode-primary-actions">
          <button
            type="button"
            className="randomize-button garrison-save-button"
            aria-label="Save Garrison"
            aria-describedby="garrison-save-status"
            disabled={
              stageEditor !== null ||
              conflictDraft !== null ||
              (selectedGarrison !== null && !dirty)
            }
            onClick={saveGarrison}
          >
            <span>Save Garrison</span>
            <small id="garrison-save-status" role="status">
              {stageEditor
                ? 'Editing Stage'
                : conflictDraft
                  ? 'Resolve Conflict'
                  : dirty
                    ? 'Unsaved Changes'
                    : selectedGarrison
                      ? 'Saved'
                      : 'New Garrison'}
            </small>
          </button>
          <SquadShareButton
            label="Share Garrison"
            result={
              working.stages.length && !stageEditor && !conflictDraft
                ? {
                    mode: 'Garrison',
                    generatedAt: new Date(),
                    members: [],
                    garrison: {
                      name: working.name,
                      duplicateOperatorsAllowed: working.duplicateOperatorsAllowed,
                      stages: working.stages.map((stage) => ({
                        name: stage.name,
                        members: stage.operatorIds.map(
                          (id) =>
                            operatorById.get(id) ?? {
                              id,
                              name: `Unknown operator (${id})`,
                            },
                        ),
                      })),
                    },
                  }
                : null
            }
          />
        </div>
      }
    >
      <div className="preset-toolbar garrison-toolbar">
        <label className="preset-select">
          <span>Garrison</span>
          <select
            aria-label="Saved Garrison"
            value={selectedGarrisonId ?? 'new'}
            disabled={stageEditor !== null || conflictDraft !== null}
            onChange={async (event) => {
              const select = event.currentTarget
              const id = select.value
              if (id === 'new') {
                if (selectedGarrisonId === null) return
                beginNewGarrison()
                return
              }
              const garrison = library.find((candidate) => candidate.id === id)
              if (garrison && !(await confirmDiscardIfNeeded(() => loadGarrison(garrison)))) {
                select.value = selectedGarrisonId ?? 'new'
              }
            }}
          >
            <option value="new">
              {selectedGarrisonId === null && working.name !== 'Untitled Garrison'
                ? working.name
                : 'New Garrison'}
            </option>
            {library.length > 0 && (
              <optgroup label="Saved">
                {library.map((garrison) => (
                  <option key={garrison.id} value={garrison.id}>
                    {garrison.id === selectedGarrisonId ? working.name : garrison.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
        <div className="preset-actions">
          <button
            type="button"
            className="secondary-button garrison-library-action"
            aria-label="New Garrison"
            title="New Garrison"
            disabled={stageEditor !== null || conflictDraft !== null}
            onClick={beginNewGarrison}
          >
            <GarrisonActionIcon action="new" />
          </button>
          <button
            type="button"
            className="secondary-button garrison-library-action"
            aria-label="Duplicate Garrison"
            title="Duplicate Garrison"
            disabled={stageEditor !== null || conflictDraft !== null}
            onClick={() =>
              setNameDialog({
                mode: 'duplicate',
                initialValue: `${working.name} copy`,
              })
            }
          >
            <GarrisonActionIcon action="duplicate" />
          </button>
          <button
            type="button"
            className="secondary-button garrison-library-action"
            aria-label="Rename Garrison"
            title="Rename Garrison"
            disabled={stageEditor !== null || conflictDraft !== null}
            onClick={() => setNameDialog({ mode: 'rename', initialValue: working.name })}
          >
            <GarrisonActionIcon action="rename" />
          </button>
          <button
            type="button"
            className="secondary-button garrison-library-action garrison-library-action--delete"
            aria-label="Delete Garrison"
            title="Delete Garrison"
            disabled={!selectedGarrison || stageEditor !== null || conflictDraft !== null}
            onClick={deleteSelectedGarrison}
          >
            <GarrisonActionIcon action="delete" />
          </button>
        </div>
      </div>
      <div className="garrison-duplicate-policy">
        <label className="dispatch-setup__checkbox">
          <input
            type="checkbox"
            aria-describedby="garrison-duplicate-help"
            checked={working.duplicateOperatorsAllowed}
            disabled={stageEditor !== null || conflictDraft !== null}
            onChange={(event) => changeDuplicatePolicy(event.target.checked)}
          />
          <span>Allow duplicates</span>
        </label>

        <p id="garrison-duplicate-help">
          Allow the same operator to join squads on multiple stages.
        </p>
      </div>
    </DispatchSetupPanel>
  )
}
