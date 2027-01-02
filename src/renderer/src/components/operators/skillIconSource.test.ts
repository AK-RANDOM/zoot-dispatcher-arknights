import { expect, it } from 'vitest'
import data from '../../assets/standard-loadouts.json'
import { skillIconSource } from './skillIconSource'

it('resolves every bundled skill locally, including account skills with alternate icon IDs', () => {
  const urls = new Set()
  for (const [operator, form] of Object.entries(data.forms)) {
    for (const skill of form.skills) {
      const local = skillIconSource(skill.id, null, undefined, operator)
      expect(local).toContain('/card-skills/')
      urls.add(local)
    }
  }
  expect(urls.size).toBe(
    new Set(
      Object.values(data.forms).flatMap((form) =>
        form.skills.map((s) => ('icon' in s ? s.icon : s.id)),
      ),
    ).size,
  )
})
it('retries a failed local icon remotely once before the slot fallback', () => {
  const id = 'skcom_quickattack[3]'
  const local = skillIconSource(id, null)
  const remote = skillIconSource(id, local)
  expect(remote).toContain('raw.githubusercontent.com')
  expect(remote).toContain('quickattack%5B3%5D.png')
  expect(skillIconSource(id, remote)).toBeNull()
})
it('uses the remote source directly for new icons', () => {
  const url = skillIconSource('skchr_future_1', null)
  expect(url).toContain('raw.githubusercontent.com')
  expect(skillIconSource('skchr_future_1', url)).toBeNull()
})
