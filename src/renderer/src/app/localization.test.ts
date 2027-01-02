import { describe, expect, it } from 'vitest'
import {
  interfaceLanguages,
  interfaceLocale,
  translator,
} from '../../../shared/localization/interfaceText'
import {
  displayEvents,
  displayOperators,
  regionalText,
} from '../../../shared/localization/gameText'
import type { OperatorDataset } from '../../../shared/operators/operator'
import type { GarrisonEvent } from '../../../shared/garrison/garrisonEventCatalog'
import { normalizeRendererPersistence } from '../persistence/rendererPersistenceMigration'
import { localizeStage } from '../features/daily-challenge/stageLanguage'
import { dailyChallenges } from '../features/daily-challenge/dailyChallenges'
import jp from '../../../shared/localization/data/jp.json'
import dataset from '../../../../resources/bundled-data/operators/operators.json'

describe('Display-only localization', () => {
  it('keeps UI language, client language and metadata independent across migration', () => {
    const saved = normalizeRendererPersistence({
      version: 1,
      interfaceLocale: 'id',
      operatorPreferences: { version: 7, gameLocale: 'jp', metadataRegion: 'cn' },
    })
    expect(interfaceLanguages.map(({ id }) => id)).not.toContain('id')
    expect(saved).toMatchObject({
      interfaceLocale: 'en',
      operatorPreferences: { gameLocale: 'jp', metadataRegion: 'cn' },
    })
    expect(normalizeRendererPersistence({ version: 1 }).interfaceLocale).toBe('en')
    expect(interfaceLocale('__proto__')).toBe('en')
    expect(translator('id')('daily.side', { event: '潮汐の下', code: 'SS' })).toBe(
      'Side Story SS: 潮汐の下',
    )
    expect(translator('missing')('mode.garrison')).toBe('Garrison')
    expect(translator('en')('settings.sync')).toBe('Sync account outfits')
  })
  it('keeps stage identity, IDs, images and canonical text while translating display fields', () => {
    const stage = {
      ...dailyChallenges[0],
      map: 'main_15-09.webp',
      name: 'Dissociated Space',
      mode: 'Adverse',
      condition: 'base',
      modifiers: [{ id: '1a', text: 'original', label: 'Level 1 A' }],
    }
    const display = localizeStage(stage, jp)
    expect(display).toMatchObject({
      name: jp.stages['main_15-09'].name,
      eventTitle: jp.events['main:15'],
      condition: jp.stages['main_15-09'].adverse,
      modifiers: [{ id: '1a', text: jp.stages['main_15-09'].modifiers['1a'] }],
    })
    expect(display.squad).toBe(stage.squad)
    expect(stage.modifiers[0].text).toBe('original')
    expect(localizeStage(stage, { stages: {}, events: {}, bosses: {} })).toBe(stage)
  })
  it('only fills a matching CN source without a client translation', () => {
    const source = structuredClone(dataset) as unknown as OperatorDataset
    const op = source.operators[0]
    op.availableOn = { cn: true, global: false }
    const catalogs = source.localizations!
    delete catalogs.en.operatorNames[op.id]
    delete catalogs.jp.operatorNames[op.id]
    catalogs.cn.operatorNames[op.id] = '原名'
    const entry = { original: '原名', text: 'Reference' }
    const sources = {
      jp: { operators: { [op.id]: entry }, events: { act: entry }, stages: { act_01: entry } },
    }
    expect(displayOperators(source, 'jp', sources).operators[0].name).toBe('Reference')
    catalogs.jp.operatorNames[op.id] = '公式'
    expect(displayOperators(source, 'jp', sources).operators[0].name).toBe('公式')
    const events = [{ id: 'act', name: '原名' }] as GarrisonEvent[]
    expect(displayEvents(events, 'cn', 'jp', sources)[0].name).toBe('Reference')
    expect(displayEvents(events, 'global', 'jp', sources)).toBe(events)
    expect(displayEvents([{ ...events[0], name: '公式' }], 'cn', 'jp', sources)[0].name).toBe(
      '公式',
    )
    expect(regionalText('jp', 'stages', 'act_01', 'changed', sources)).toBeUndefined()
    expect(regionalText('jp', 'stages', 'act_01', '原名', sources)).toBe('Reference')
  })
})
