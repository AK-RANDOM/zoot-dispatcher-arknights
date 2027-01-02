import DraftEmptyOffer from '../../features/dispatch/draft/DraftEmptyOffer'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import RollSlot from './RollSlot'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { joinRoll, type RollMember } from './rollBatch'
import { preloadArtwork } from '../artwork/preloadArtwork'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function card(ready = false, covered = false) {
  const member: RollMember = { ready, covered, release: vi.fn() }
  const remove = joinRoll(member)
  return { member, remove }
}

it('releases cached cards together as soon as the last closing wipe finishes', async () => {
  const a = card(true).member
  const b = card(true).member
  await Promise.resolve()
  vi.advanceTimersByTime(200)
  a.covered = true
  a.check?.()
  expect(a.release).not.toHaveBeenCalled()
  b.covered = true
  b.check?.()
  expect(a.release).toHaveBeenCalledOnce()
  expect(b.release).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
})
it('caps the whole group at 300 ms from registration even if an image stalls', async () => {
  const a = card(true, true).member
  const b = card(false, true).member
  await Promise.resolve()
  vi.advanceTimersByTime(299)
  expect(a.release).not.toHaveBeenCalled()
  expect(b.release).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  b.ready = true
  b.check?.()
  expect(a.release).toHaveBeenCalledOnce()
  expect(b.release).toHaveBeenCalledOnce()
})
it('lets a reveal-only batch start early and drops removed cards', async () => {
  const a = card(true, true).member
  const b = card(false, true).member
  const c = card()
  await Promise.resolve()
  c.remove()
  vi.advanceTimersByTime(50)
  expect(a.release).not.toHaveBeenCalled()
  b.ready = true
  b.check?.()
  expect(a.release).toHaveBeenCalledOnce()
  expect(b.release).toHaveBeenCalledOnce()
  expect(c.member.release).not.toHaveBeenCalled()
})
it('starts decoding the selected URL at high priority', () => {
  const decode = vi.fn().mockResolvedValue(undefined)
  const image = { src: '', fetchPriority: '', decode }
  vi.stubGlobal(
    'Image',
    class {
      constructor() {
        return image
      }
    },
  )
  preloadArtwork('blob:incoming')
  expect(image).toMatchObject({ src: 'blob:incoming', fetchPriority: 'high' })
  expect(decode).toHaveBeenCalledOnce()
})

it('covers the empty offer with a full closing wipe while the operator loads', () => {
  const render = (initialContent?: React.ReactNode) =>
    renderToStaticMarkup(
      createElement(RollSlot, { roll: '1:2:op', initialContent, children: 'Incoming' }),
    )
  const first = render(createElement(DraftEmptyOffer))
  expect(first).toContain('roll-previous')
  expect(first).toContain('<div class="squad-result-empty" aria-hidden="true"></div>')
  expect(first).not.toContain('ZOOT')
  expect(first).not.toContain('<img')
  expect(first).toContain('data-phase="fill"')
  expect(first).not.toContain('data-phase="reveal"')
  expect(render()).not.toContain('roll-overlay')
})
