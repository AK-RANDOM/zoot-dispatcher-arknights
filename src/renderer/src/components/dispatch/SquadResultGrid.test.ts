import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Operator } from '../../../../shared/operators/operator'
import SquadResultGrid from './SquadResultGrid'
import type { SquadShareResult } from '../sharing/squadShare'

vi.mock('../operators/OperatorCard', () => ({
  default: ({
    forceCompact,
    operator,
    showPersonalProgression,
    scrollName,
  }: {
    forceCompact: boolean
    operator: Operator
    showPersonalProgression: boolean
    scrollName: boolean
  }) =>
    createElement('article', {
      'data-compact': String(forceCompact),
      'data-operator': operator.id,
      'data-progression': String(showPersonalProgression),
      'data-scroll-name': String(scrollName),
    }),
}))

const member = (id: string) => ({ id, name: id }) as Operator
const result = (members: Operator[]): SquadShareResult => ({
  mode: 'Draft Mode',
  generatedAt: new Date('2026-11-21T00:00:00Z'),
  members,
})

describe('shared finalized squad grid', () => {
  it('keeps drafted members in order before empty slots', () => {
    const html = renderToStaticMarkup(
      createElement(SquadResultGrid, { result: result([member('First'), member('Second')]) }),
    )
    expect(html).toContain('Squad slot 2: Second')
    expect(html).toContain('Squad slot 12: empty')
  })
  it('shows account progression on screen while preserving the image export privacy behavior', () => {
    const squad = result([member('Permanent')])
    const screen = renderToStaticMarkup(createElement(SquadResultGrid, { result: squad }))
    const image = renderToStaticMarkup(
      createElement(SquadResultGrid, { result: squad, forImage: true }),
    )
    expect(screen).toContain('data-compact="true"')
    expect(image).toContain('data-compact="false"')
    expect(screen).toContain('data-progression="true"')
    expect(screen).toContain('data-scroll-name="true"')
    expect(image).toContain('data-progression="false"')
    expect(image).toContain('data-scroll-name="false"')
    expect(image).toContain('squad-share-grid')
  })
})
