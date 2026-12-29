import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import DispatchSetupPanel from './DispatchSetupPanel'

describe('Dispatch setup panel', () => {
  it('renders summaries and primary actions outside the setup dialog', () => {
    const html = renderToStaticMarkup(
      <DispatchSetupPanel
        mode="standard"
        summary={{ heading: 'No constraint', detail: 'Chain Mode off' }}
        actions={<button>Randomize</button>}
        secondaryActions={<button>Clear squad</button>}
        submenu={<span>Constraints</span>}
      >
        <select aria-label="Squad preset">
          <option>No constraint</option>
        </select>
      </DispatchSetupPanel>,
    )
    expect(html).toContain('aria-haspopup="dialog"')
    expect(html).not.toContain('Hide setup')
    expect(html.indexOf('Randomize')).toBeLessThan(html.indexOf('<dialog'))
    const modal = html.slice(html.indexOf('<dialog'))
    expect(modal).toContain('Standard setup')
    expect(modal).toContain('Squad preset')
    expect(modal).toContain('>Cancel</button>')
    expect(modal).toContain('>Apply</button>')
    expect(html.indexOf('Clear squad')).toBeLessThan(html.indexOf('>Setup</button>'))
    expect(html.indexOf('>Setup</button>')).toBeLessThan(html.indexOf('Randomize'))
    expect(html.match(/class="scroll-text-line"/g)).toHaveLength(2)
    expect(html).toContain('No constraint')
    expect(html).toContain('Chain Mode off')
    const controlledIds = html.match(/aria-controls="([^"]+)"/)![1].split(' ')
    for (const id of controlledIds) expect(html).toContain(`id="${id}"`)
  })

  it('starts on General and keeps an unavailable Economy tab visible', () => {
    const html = renderToStaticMarkup(
      <DispatchSetupPanel
        mode="draft"
        summary={{ heading: 'Draft', detail: 'Simple' }}
        actions={null}
        extraTabs={[
          { label: 'Economy', disabled: true, content: null },
          { label: 'Operator Price', disabled: true, content: null },
        ]}
      >
        Preset
      </DispatchSetupPanel>,
    )
    expect(html).toMatch(/role="tab"[^>]+aria-selected="true"[^>]*>General</)
    expect(html).toMatch(/role="tab"[^>]+disabled=""[^>]*>Economy</)
    expect(html).toMatch(/role="tab"[^>]+disabled=""[^>]*>Operator Price</)
    expect(html.match(/role="tabpanel"/g)).toHaveLength(3)
  })
  it('keeps disabled primary actions visible without adding a duplicate attention notice', () => {
    const html = renderToStaticMarkup(
      <DispatchSetupPanel
        mode="draft"
        summary={{ heading: 'Draft', detail: 'Simple' }}
        actions={<button disabled>Start Draft</button>}
      >
        <span>Rulebook settings</span>
      </DispatchSetupPanel>,
    )
    expect(html).not.toContain('Setup needs attention')
    expect(html).toContain('<button disabled="">Start Draft</button>')
  })
})
