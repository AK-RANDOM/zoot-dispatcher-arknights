import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { applyDraftAction, startDraft } from '../../../../shared/draft/draft'
import {
  historyOperators,
  type SquadHistoryEntry,
  type ISOpeningHistoryEntry,
} from '../../../../shared/history/squadHistory'
import { SquadHistoryBrowser } from './HistoryPage'
import { DraftHistoryTable } from '../dispatch/draft/DraftSessionView'
import { historyTestPool, savedDraft } from '../../test-support/squadHistoryFixtures'

vi.mock('../../components/operators/OperatorCard', () => ({
  default: ({ operator }: { operator: { name: string } }) => <span>{operator.name}</span>,
}))
vi.mock('../../components/operators/CompactOperatorAvatar', () => ({
  default: ({ operator }: { operator: { name: string } }) => <span>{operator.name}</span>,
}))
vi.mock('../../components/sharing/SquadShareButton', () => ({
  default: ({ label }: { label: string }) => <button>{label}</button>,
}))

function entry(): SquadHistoryEntry {
  const active = startDraft(historyTestPool, 12)
  const picked = applyDraftAction(active, historyTestPool, {
    type: 'pick',
    operatorId: active.currentOfferIds[0],
  })
  return savedDraft({
    ...picked,
    status: 'complete',
    completionReason: 'finalized',
    currentOfferIds: [],
    heldOperatorId: null,
  })
}

describe('read-only history browser', () => {
  it('starts every round collapsed with results and bulk controls visible', () => {
    const saved = entry()
    if (saved.mode !== 'draft') throw new Error('Expected Draft fixture')
    const html = renderToStaticMarkup(
      <DraftHistoryTable state={saved.finalState} operatorById={new Map()} />,
    )
    const rounds = new Set(saved.finalState.history.map((event) => event.roundNumber))
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(rounds.size)
    expect(html).toContain('Expand All')
    expect(html).toContain('Collapse All')
    expect(html).toContain('Pick')
    expect(html).toContain('char_test_')
    expect(html).not.toContain('draft-history__details')
  })

  it('gives the live and saved Draft histories independent accessible headings', () => {
    const saved = entry()
    if (saved.mode !== 'draft') throw new Error('Expected Draft fixture')
    const html = renderToStaticMarkup(
      <>
        <DraftHistoryTable state={saved.finalState} operatorById={new Map()} />
        <DraftHistoryTable state={saved.finalState} operatorById={new Map()} />
      </>,
    )
    const ids = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map((match) => match[1])
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
    for (const id of ids) expect(html).toContain(`id="${id}"`)
  })
  it('shows a useful empty state for each mode', () => {
    for (const mode of ['standard', 'draft', 'is-opening'] as const) {
      const html = renderToStaticMarkup(
        <SquadHistoryBrowser
          onOpen={() => {}}
          entries={[]}
          mode={mode}
          onModeChange={() => {}}
          operators={[]}
        />,
      )
      expect(html).toContain(
        mode === 'standard'
          ? 'No Standard squads yet'
          : mode === 'draft'
            ? 'Finish or finalize a Draft'
            : 'No IS Starter runs yet',
      )
      expect(html).toContain(
        'Open ' + { standard: 'Standard', draft: 'Draft', 'is-opening': 'IS Starter' }[mode],
      )
      expect(html).not.toContain('IS Opening')
      expect(html).not.toContain('Saved squad details')
    }
  })

  it('shows each squad with its own share button and no extra details', () => {
    const saved = entry()
    const html = renderToStaticMarkup(
      <SquadHistoryBrowser
        onOpen={() => {}}
        entries={[saved, { ...saved, id: 'older-run', updatedAt: '2026-11-28T00:00:00.000Z' }]}
        mode="draft"
        onModeChange={() => {}}
        operators={[]}
      />,
    )
    expect(html.match(/<time [^>]*><span class="scroll-text-line"/g)).toHaveLength(2)
    expect(html.match(/<\/time><h3><span class="scroll-text-line"/g)).toHaveLength(2)
    expect(html.match(/Share saved squad/g)).toHaveLength(2)
    expect(html).not.toContain('Draft configuration')
    expect(html).not.toContain('Rules used')
    expect(html).not.toContain('Draft History')
    expect(html).toContain(saved.members[0].name)
    expect(html).toContain('Share saved squad')
    expect(html).not.toContain('Start Draft')
    expect(html).not.toMatch(/<button[^>]*>Reroll/)
    expect(html).not.toContain('Restore')
  })

  it.each([0, 1, 7, 12])('fills the remaining history slots for %i operators', (count) => {
    const saved = entry()
    const members = Array.from({ length: count }, (_, index) => ({
      ...saved.members[0],
      id: `member-${index}`,
    }))
    const html = renderToStaticMarkup(
      <SquadHistoryBrowser
        onOpen={() => {}}
        entries={[{ ...saved, members }]}
        mode="draft"
        onModeChange={() => {}}
        operators={[]}
      />,
    )
    expect(html.match(/squad-history-empty-slot/g) ?? []).toHaveLength(12 - count)
  })

  it('does not display Draft entries in the Standard list', () => {
    const html = renderToStaticMarkup(
      <SquadHistoryBrowser
        onOpen={() => {}}
        entries={[entry()]}
        mode="standard"
        onModeChange={() => {}}
        operators={[]}
      />,
    )
    expect(html).toContain('No Standard squads yet')
    expect(html).not.toContain('Saved squad details')
  })

  it('shows the squad and voucher set before operators, with starting Hope and saved difficulty', () => {
    const saved: ISOpeningHistoryEntry = {
      ...entry(),
      mode: 'is-opening',
      members: historyOperators(historyTestPool.slice(0, 3)),
      opening: {
        theme: 'IS2: Phantom',
        squad: 'Tactical Destruction Squad',
        squadIconUrl: 'rolled-squad.png',
        voucherSet: 'First Move',
        voucherSetIconUrl: 'voucher.png',
        startingHope: 8,
        difficultyLabel: 'Formal Investigation 13: Gaul Mantle (Reforged), 4–6★ +2 Hope',
      },
    }
    const render = () =>
      renderToStaticMarkup(
        <SquadHistoryBrowser
          onOpen={() => {}}
          entries={[saved]}
          mode="is-opening"
          onModeChange={() => {}}
          operators={[]}
        />,
      )
    const html = render()
    expect(html).toContain('src="rolled-squad.png"')
    expect(html).toContain('src="voucher.png"')
    expect(html).toContain('<span>Tactical Destruction Squad</span>')
    expect(html).toContain('<span>First Move</span>')
    expect(html.indexOf('Tactical Destruction Squad')).toBeLessThan(html.indexOf('First Move'))
    expect(html.indexOf('First Move')).toBeLessThan(html.indexOf(saved.members[0].name))
    expect(html).toContain('Formal Investigation 13 · 8 starting Hope')
    expect(html).not.toContain('Gaul Mantle')
    expect(html).not.toContain('squad-history-empty-slot')
    delete saved.opening.difficultyLabel
    expect(render()).toContain('class="squad-history-opening-info">8 starting Hope</div>')
  })

  it('uses saved squad names when the current dataset changes', () => {
    const saved = entry()
    const html = renderToStaticMarkup(
      <SquadHistoryBrowser
        onOpen={() => {}}
        entries={[saved, { ...saved, id: 'older-run', updatedAt: '2026-11-28T00:00:00.000Z' }]}
        mode="draft"
        onModeChange={() => {}}
        operators={historyTestPool.map((operator) => ({
          ...operator,
          name: 'Changed upstream name',
        }))}
      />,
    )
    expect(html).toContain(saved.members[0].name)
    expect(html).not.toContain('Changed upstream name')
  })
})
