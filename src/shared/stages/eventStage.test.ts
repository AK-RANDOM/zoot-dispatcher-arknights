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

it('resolves CN side stories while keeping repeated codes distinct and unknown stages unbound', () => {
  expect(createEventStage('act18d3', 'SV-1').baseStageId).toBe('act18d3_01')
  expect(createEventStage('act10d5', 'SV-1').baseStageId).toBe('act10d5_01')
  expect(createEventStage('act53side', 'TO-EX-1')).toMatchObject({
    name: 'TO-EX-1',
    baseStageId: 'act53side_ex01',
    operatorIds: [],
  })
  expect(eventBaseStageId('act52side', 'YW-1')).toBe('act52side_01')
  expect(eventBaseStageId('act54side', 'SR-1')).toBe('act54side_01')
  expect(eventBaseStageId('act55side', 'TL-S-4')).toBe('act55side_s04')
  expect(eventBaseStageId('act56side', 'DS-1')).toBe('act56side_01')
  expect(eventBaseStageId('act1dp', 'DS-1')).toBe('act1dp_s01')
  expect(createEventStage('future', 'SV-1').baseStageId).toBeUndefined()
  expect(createGarrisonStage('SV-1').baseStageId).toBeUndefined()
  expect(eventBaseStageId('main:8', 'constructor')).toBeUndefined()
})
