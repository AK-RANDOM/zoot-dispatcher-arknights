import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import {
  IS_OPENING_STRATEGIES,
  IS_OPENING_THEMES,
} from '../../../../../shared/is-starter/isStarter'
import { OpeningThemeHeading } from './ISStarterDisplay'
import ISStarterPage from './ISStarterPage'

vi.mock('../../../components/sharing/SquadShareButton', () => ({
  default: () => null,
}))

function renderOpening(ready: boolean, region: 'cn' | 'global' = 'cn'): string {
  return renderToStaticMarkup(
    <ISStarterPage
      operators={[]}
      metadataRegion={region}
      alterExclusivity={false}
      ready={ready}
      onMessage={() => {}}
    />,
  )
}

function randomizeAllButton(ready: boolean): string {
  const html = renderOpening(ready)
  return html.match(/<button\b[^>]*>Randomize All<\/button>/)![0]
}

describe('IS Opening Randomize All availability', () => {
  it('can choose an automatic voucher set from the initial empty manual-voucher state', () => {
    expect(randomizeAllButton(true)).not.toContain('disabled')
  })

  it('labels the scoped actions and starts with an unlocked voucher set and nothing to clear', () => {
    const html = renderOpening(true)
    expect(html).toMatch(/aria-label="Keep voucher set" aria-pressed="false"/)
    expect(html).toMatch(/aria-label="Clear IS Starter"[^>]*disabled/)
    expect(html).toContain('aria-label="Randomize operators"')
  })

  it('keeps initial squad and voucher placeholders still', () => {
    const html = renderOpening(true)
    expect(html.match(/class="roll-slot"/g)).toHaveLength(4)
    expect(html).not.toContain('locked-card-wipe')
  })

  it('waits until operator data is ready', () => {
    expect(randomizeAllButton(false)).toContain('disabled')
  })
})

it.each(IS_OPENING_THEMES)('keeps the full IS$number heading in shared images', (theme) => {
  const html = renderToStaticMarkup(<OpeningThemeHeading theme={theme} forImage />)
  expect(html).toContain(`Integrated Strategies ${theme.number}`)
})

describe('IS Starter setup defaults', () => {
  it.each(['global', 'cn'] as const)('starts on IS7 with the default setup for %s', (region) => {
    const html = renderOpening(true, region)
    expect(html).toContain('IS7: The Black Flow of the Drowning Seekers')
    expect(html).toContain(
      'Security Clearance 0: Default Cost · Exhaust Hope · Starting Hope: 6 · Upscale on',
    )
  })
  it('lists True Random last', () => {
    expect(IS_OPENING_STRATEGIES.at(-1)?.id).toBe('true-random')
  })
})
