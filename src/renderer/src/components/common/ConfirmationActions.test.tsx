import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import ConfirmationActions from './ConfirmationActions'

describe('shared confirmation actions', () => {
  it('preserves the cancel focus and enabled confirmation used by Draft', () => {
    const html = renderToStaticMarkup(
      <ConfirmationActions
        onCancel={() => {}}
        onConfirm={() => {}}
        confirmLabel="Pick"
        cancelAutoFocus
      />,
    )
    expect(html).toMatch(/autofocus=""[^>]*>Cancel/)
    expect(html).toContain('>Pick</button>')
    expect(html).not.toContain('disabled')
  })
  it('disables an invalid named save without disabling cancellation', () => {
    const html = renderToStaticMarkup(
      <ConfirmationActions
        onCancel={() => {}}
        onConfirm={() => {}}
        confirmLabel="Save"
        confirmDisabled
      />,
    )
    expect(html).toMatch(/class="secondary-button">Cancel/)
    expect(html).toMatch(/disabled=""[^>]*>Save/)
    expect(html).not.toContain('autofocus')
  })
})
