import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ImportedAccountOperatorState } from '../../../../shared/account/arknightsAccountReconciliation'
import AccountCardLoadout from './AccountCardLoadout'

const progress: ImportedAccountOperatorState = {
  operatorId: 'char_222_bpipe',
  level: 70,
  elite: 2,
  source: 'operator',
}
const render = (extra: Partial<ImportedAccountOperatorState>) =>
  renderToStaticMarkup(createElement(AccountCardLoadout, { progress: { ...progress, ...extra } }))

describe('account-only card loadouts', () => {
  it('does not invent a skill or module when the account fields are missing', () => {
    expect(render({})).toBe('')
  })
  it('shows a gray original square for explicitly unequipped modules without a level', () => {
    const html = render({ equippedModule: null })
    expect(html).toContain('data-original="true"')
    expect(html).not.toContain('locked-card-module-level')
  })
  it("does not show a different operator's module", () => {
    const html = render({ equippedModule: { id: 'uniequip_002_chen', level: 3 } })
    expect(html).toBe('')
  })
  it('preserves imported mastery and module level without inferring missing values', () => {
    const html = render({
      selectedSkill: { id: 'skchr_bpipe_3', mastery: 2 },
      equippedModule: { id: 'uniequip_002_bpipe', level: 3 },
    })
    expect(html).toContain('Mastery 2')
    expect(html.match(/<circle/g)).toHaveLength(2)
    expect(html).toContain('locked-card-module-level')
    expect(html).toContain('>3</span>')
  })
})
