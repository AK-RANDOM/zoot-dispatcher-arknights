import { readComponentSource as readFileSync } from '../../../test-support/readComponentSource'
import { describe, expect, it } from 'vitest'
import {
  createEventStage,
  createGarrison,
  cloneGarrison,
} from '../../../../../shared/garrison/garrison'
import {
  normalizeRendererPersistence,
  saveRendererPersistence,
  loadRendererPersistence,
} from '../../../persistence/rendererPersistence'
const read = (name: string): string => readFileSync(new URL(name, import.meta.url), 'utf8')

describe('Garrison Squad M5 persistence and polish', () => {
  it('retains event identity across edits and restores older and unknown rows without guessing', () => {
    const garrison = createGarrison()
    const stage = createEventStage('act18d3', 'SV-1')
    garrison.stages.push(stage, createEventStage('future', 'SV-1'))
    const copy = cloneGarrison(garrison)
    copy.stages[0].name = 'Custom label'
    const restored = normalizeRendererPersistence({ version: 1, garrisons: [copy] }).garrisons[0]
    expect(restored.stages[0]).toMatchObject({
      id: stage.id,
      name: 'Custom label',
      baseStageId: 'act18d3_01',
    })
    expect(restored.stages[1]).not.toHaveProperty('baseStageId')
  })
  it('keeps saved Garrisons in the renderer persistence envelope with structural normalization', () => {
    const input = {
      version: 1,
      theme: 'zoot',
      garrisons: [
        {
          id: 'saved',
          name: 'Historical assignment',
          duplicateOperatorsAllowed: false,
          stages: [
            {
              id: 'stage',
              name: 'Stage',
              operatorIds: ['historical-a', 'historical-a', 'historical-b'],
            },
          ],
        },
        { id: 'broken' },
      ],
    }
    let raw: string | null = null
    const storage = {
      getItem: () => raw,
      setItem: (_key: string, value: string) => {
        raw = value
      },
    }
    saveRendererPersistence(normalizeRendererPersistence(input), storage)
    const restored = loadRendererPersistence(storage)
    expect(restored.theme).toBe('zoot')
    expect(restored.garrisons).toHaveLength(1)
    expect(restored.garrisons[0].duplicateOperatorsAllowed).toBe(false)
    expect(restored.garrisons[0].stages[0].operatorIds).toEqual(['historical-a', 'historical-b'])
    restored.garrisons[0].stages[0].operatorIds.push('mutated-read')
    expect(loadRendererPersistence(storage).garrisons[0].stages[0].operatorIds).toEqual([
      'historical-a',
      'historical-b',
    ])
  })

  it('confirms deletion before removing a populated stage', () => {
    const feature = read('./GarrisonPage.tsx')
    expect(feature).toContain('stage.operatorIds.length > 0')
    expect(feature).toContain('title: `Delete stage “${stage.name}”?`')
    expect(feature).toContain(
      'This removes the stage and its ${stage.operatorIds.length} operator assignment',
    )
    expect(feature).toContain('Deleted stage “${stage.name}” from the working Garrison')
  })

  it('keeps historical assignments renderable even when they are outside the current eligible pool', () => {
    const feature = read('./GarrisonPage.tsx')
    expect(feature).toContain('const operatorById = operatorIndex(operators).byId')
    expect(feature).toContain('eligibleOperators={eligibleOperators}')
    expect(feature).toContain('operatorById.get(operatorId)')
  })

  it('keeps stage confirmation explicit and separate from top-level Save Garrison', () => {
    const feature = read('./GarrisonPage.tsx')
    const editor = read('./GarrisonStageEditor.tsx')
    expect(editor).toContain('aria-label="Confirm squad"')
    expect(editor).toContain('Cancel')
    expect(feature).toContain('Save Garrison to keep the change.')
    expect(feature).toContain('Save Garrison')
  })

  it('preserves Garrison as a non-randomized mode and reuses existing Draft/Standard surfaces', () => {
    const feature = read('./GarrisonPage.tsx')
    const editor = read('./GarrisonStageEditor.tsx')
    expect(feature).not.toContain('generateSquad')
    expect(feature).not.toContain('useDraftSession')
    expect(editor).toContain('DraftEmptySlotFrame')
    expect(editor).toContain('DraftRosterAvatar')
    expect(editor).toContain('<OperatorSelector')
  })

  it('contains responsive and long-name polish for dense Garrison documents', () => {
    const css = read('./GarrisonPage.css')
    expect(css).toContain('text-overflow: ellipsis')
    expect(css).toContain('@media (max-width: 960px)')
    expect(css).toContain('flex-wrap: wrap')
    expect(css).toContain('.garrison-conflict-summary-row')
  })
})
