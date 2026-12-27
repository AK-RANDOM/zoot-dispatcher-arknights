import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const source = (name: string): string => readFileSync(new URL(name, import.meta.url), 'utf8')

describe('Garrison event quick-add toolbar', () => {
  it('appears directly after participating operators, before the stage table', () => {
    const code = source('./GarrisonSquadFeature.tsx')
    const overview = code.indexOf('aria-labelledby="garrison-participants-heading"')
    const toolbar = code.indexOf('className="garrison-stage-quickadd"')
    const table = code.indexOf('className="garrison-stage-table"')
    const setupEnd = code.indexOf('</DispatchSetupPanel>')
    expect(setupEnd).toBeGreaterThan(-1)
    expect(overview).toBeGreaterThan(setupEnd)
    expect(toolbar).toBeGreaterThan(overview)
    expect(table).toBeGreaterThan(toolbar)
  })
  it('keeps the event and stage type in a dialog with a separate history toggle', () => {
    const code = source('./GarrisonSquadFeature.tsx')
    expect(code).toContain('label="Event name"')
    expect(code).toContain('aria-label="Stage type"')
    expect(code).toContain('Standard Stage')
    expect(code).toContain('EX Stage')
    expect(code).toContain('S Stage')
    expect(code).toContain('Add Event')
    expect(code).toContain('eventDialog.current?.showModal()')
    const modal = code.slice(code.indexOf('<dialog'), code.indexOf('</dialog>'))
    expect(modal).toContain('<EventSelectorDropdown')
    expect(modal).toContain('aria-label="Stage type"')
    expect(modal).toContain('onClick={addEvent}')
    expect(modal).not.toContain('garrison-history-toggle')
    expect(code).toContain("{canUndo ? 'Undo Edit' : 'Redo Edit'}")
    expect(code).toContain("onClick={() => restoreEdit(canUndo ? 'undo' : 'redo')}")
    expect(code).not.toContain('onClick={undoEdit}')
    expect(code).not.toContain('onClick={redoEdit}')
  })
  it('preserves Main Story and Side Story groups in the shared dropdown', () => {
    const code = source('./GarrisonSquadFeature.tsx')
    expect(code).toContain("groups={['Main Story', 'Side Story']}")
    expect(code).toContain("group: event.group === 'main' ? 'Main Story' : 'Side Story'")
  })

  it('appends the selected event as one transactional Garrison edit, preserving existing stages', () => {
    const code = source('./GarrisonSquadFeature.tsx')
    expect(code).toContain('appendEventStages(working.stages, selectedEvent, selectedStageType)')
    expect(code).toContain('next.stages.push(...names.map((name) => createGarrisonStage(name)))')
    expect(code).toContain('applyWorkingEdit(next)')
  })
  it('shows story-appropriate stage types only when populated, and resets missing choices', () => {
    const code = source('./GarrisonSquadFeature.tsx')
    expect(code).toContain('availableGarrisonEventStageTypes(selectedEvent)')
    expect(code).toContain('availableStageTypes.includes(stageType)')
    expect(code).toContain('availableStageTypes.map((type) => (')
    expect(code).toContain("? 'H Stage'")
    expect(code).toContain("? 'EX Stage'")
    expect(code).toContain(": 'S Stage'")
    expect(code).toContain('value={selectedStageType}')
  })
  it('loads the catalog through the desktop API', () => {
    expect(source('./GarrisonSquadFeature.tsx')).toContain(
      'window.desktop.getGarrisonEvents(metadataRegion, gameLocale)',
    )
  })
})
