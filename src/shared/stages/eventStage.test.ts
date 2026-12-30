import { expect, it } from 'vitest'
import { eventBaseStageId } from './eventStage'
import { createEventStage, createGarrisonStage } from '../garrison/garrison'
import { resolveStage } from './stageCatalog'

it('resolves base IDs independently of translated titles, mode, and artwork eligibility', () => {
  expect(eventBaseStageId('act13d2', 'GT-1')).toBe('a001_01')
  expect(eventBaseStageId('act11d7', 'OF-EX1')).toBe('a003_ex01')
  expect(eventBaseStageId('main:8', 'JT8-3')).toBe('main_08-17')
  expect(eventBaseStageId('main:8', 'H8-1')).toBe('hard_08-01')
  const daily = resolveStage('main_15-09:adverse', ['1a', '2b'])
  expect(eventBaseStageId('main:15', daily.stage)).toBe('main_15-09')
  expect(daily.modifiers.map((choice) => choice.id)).toEqual(['1a', '2b'])
  expect(() => resolveStage('main_15-09:adverse', ['1a', '1b'])).toThrow('Invalid modifier')
})

it('keeps repeated codes distinct and leaves CN-only, unknown and manual stages unbound', () => {
  expect(createEventStage('act18d3', 'SV-1').baseStageId).toBe('act18d3_01')
  expect(createEventStage('act10d5', 'SV-1').baseStageId).toBe('act10d5_01')
  expect(createEventStage('act53side', 'TO-EX-1')).toMatchObject({
    name: 'TO-EX-1',
    operatorIds: [],
  })
  expect(createEventStage('future', 'SV-1').baseStageId).toBeUndefined()
  expect(createGarrisonStage('SV-1').baseStageId).toBeUndefined()
  expect(eventBaseStageId('main:8', 'constructor')).toBeUndefined()
})
