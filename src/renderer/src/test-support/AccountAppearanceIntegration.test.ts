import { readComponentSource as readFileSync } from './readComponentSource'
import { describe, expect, it } from 'vitest'

const poolPanelSource = [
  readFileSync(new URL('../components/pool/PoolPanel.tsx', import.meta.url), 'utf8'),
  readFileSync(new URL('../components/pool/PoolAppearancePicker.tsx', import.meta.url), 'utf8'),
  readFileSync(new URL('../components/pool/PoolPanelPresentation.tsx', import.meta.url), 'utf8'),
].join('\n')

describe('Issue #78 M5 account appearance UI', () => {
  it('marks the equipped art directly without a separate imported-account section', () => {
    expect(poolPanelSource).not.toContain('pool-account-art-heading')
    expect(poolPanelSource).toContain("savedChoice === 'account'")
    expect(poolPanelSource).toContain('resolveAccountAppearance')
    expect(poolPanelSource).toContain('aria-pressed={selected === choice}')
  })

  it('shows imported owned and unowned skin state without inferring ownership from equipped state', () => {
    expect(poolPanelSource).toContain("? 'Owned'")
    expect(poolPanelSource).toContain(": 'Not Owned'")
    expect(poolPanelSource).not.toContain('Owned on imported account')
    expect(poolPanelSource).not.toContain('Not owned on imported account')
    expect(poolPanelSource).not.toContain('is not inferred from the equipped skin')
    expect(poolPanelSource).toContain('importedAccountOwnsSkin(importedAccount, skin.id)')
  })

  it('automatically scrolls overflowing outfit names at a fixed speed', () => {
    expect(poolPanelSource).toContain('ScrollingOutfitName')
    expect(poolPanelSource).toContain('label.scrollWidth - viewport.clientWidth')
    expect(poolPanelSource).toContain('overflow / SCROLL_PIXELS_PER_SECOND')
    expect(poolPanelCss).toContain('.pool-appearance-outfit-name.is-overflowing strong {')
    expect(poolPanelCss).toContain('animation-timing-function: linear(')
    expect(poolPanelCss).toContain('animation: pool-appearance-text-scroll')
  })
})

const poolPanelCss = readFileSync(
  new URL('../components/pool/PoolPanel.css', import.meta.url),
  'utf8',
)

const optionsSource = readFileSync(
  new URL('../features/settings/SettingsPage.tsx', import.meta.url),
  'utf8',
)
const globalFilterSource = readFileSync(
  new URL('../features/operators/OperatorsPage.tsx', import.meta.url),
  'utf8',
)
const globalFilterCss = readFileSync(
  new URL('../features/operators/OperatorsPage.css', import.meta.url),
  'utf8',
)
const appSource = readFileSync(new URL('../app/App.tsx', import.meta.url), 'utf8')
const operatorCardSource = readFileSync(
  new URL('../components/operators/OperatorCard.tsx', import.meta.url),
  'utf8',
)

describe('Issue #78 follow-up account UX', () => {
  it('places compact account management at the top of Options without an Account subtab', () => {
    expect(optionsSource).toContain(
      '<ArknightsAccountPanel dataset={dataset} previewOnly={!accountSyncAvailable} />',
    )
    expect(optionsSource).not.toContain("['preferences', 'Preferences']")
    expect(optionsSource).not.toContain("['account', 'Account']")
    expect(optionsSource).not.toContain("activeSection === 'account'")
  })

  it('uses a dropdown plus Apply button for bulk appearance actions', () => {
    expect(optionsSource).toContain('bulkAppearanceChoice')
    expect(optionsSource).toContain(`<option value="account">{t('settings.sync')}</option>`)
    expect(optionsSource).toContain('onBulkAppearanceChange(bulkAppearanceChoice)')
    expect(optionsSource).toContain("t('action.apply')")
    expect(optionsSource).toContain('className="secondary-button"')
    expect(optionsSource).not.toContain('artwork-choice-group')
    expect(appSource).toContain("choice === 'account'")
    expect(appSource).toContain("'account' as OperatorAppearanceChoice")
  })

  it('rejects an account progression End bound lower than Start', () => {
    expect(appSource).toContain('accountProgressionRank(next.accountProgressionMax)')
    expect(appSource).toContain('accountProgressionRank(next.accountProgressionMin)')
    expect(appSource).toContain('End progression cannot be lower than Start progression.')
    expect(appSource).toContain('showNotice(')
  })

  it('moves the synced progression toggle into the Account row of Global Filter', () => {
    expect(globalFilterSource).toContain('Show synced progression on cards')
    expect(globalFilterSource).toContain('preferences.showAccountProgression')
    expect(globalFilterSource).toContain('account-global-filter__controls')
    expect(optionsSource).not.toContain('Show synced progression on cards')
    expect(operatorCardSource).not.toContain(
      "variant === 'standard' && preferences.showAccountProgression",
    )
    expect(operatorCardSource).toContain(
      'importedAccountOperatorState(importedAccount, operator.id)',
    )
    expect(operatorCardSource).toContain('operator-card__account-progression')
    expect(operatorCardSource).toContain('E${progression.elite} L${progression.level}')
    expect(operatorCardSource).toContain(": 'Not Owned'")
    expect(globalFilterSource).not.toContain('Progression filtering includes only')
    expect(globalFilterCss).toMatch(
      /\.release-group > \.option-toggle,\s*\.account-global-filter__controls > \.option-toggle \{/,
    )
    expect(globalFilterCss).toContain('border: 0')
    expect(globalFilterCss).toContain('background: transparent')
  })
})
