import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ImportedArknightsAccount } from '../../../shared/account/arknightsAccount'
import { createDefaultConstraints } from '../../../shared/squad/constraints'
import type { Operator, OperatorDataset } from '../../../shared/operators/operator'
import { createDefaultOperatorPreferences } from '../../../shared/operators/operatorPool'
import SettingsPage from '../features/settings/SettingsPage'
import PoolPanel from '../components/pool/PoolPanel'
import AppearancePicker from '../components/pool/PoolAppearancePicker'
import type { OperatorDatasetController } from '../hooks/useOperatorDataset'
import type { CuratePresentation } from '../features/operators/curate/useCuratePresentation'

const account = vi.hoisted(() => ({
  snapshot: undefined as ImportedArknightsAccount | null | undefined,
}))
vi.mock('../persistence/arknightsAccountState', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../persistence/arknightsAccountState')>()),
  useImportedArknightsAccount: () => account.snapshot,
}))
vi.mock('../components/artwork/ArtworkDownloadStatus', () => ({
  default: () => null,
}))
vi.mock('../features/dispatch/draft/draftConfirmationPreferences', () => ({
  useDraftActionConfirmationPreference: () => 'action',
  setDraftActionConfirmationPreference: vi.fn(),
}))

const operator: Operator = {
  id: 'char_test',
  name: 'Test operator',
  rarity: 6,
  class: 'Vanguard',
  subclass: { id: 'pioneer', name: 'Pioneer' },
  faction: { main: null, affiliations: [] },
  availableOn: { cn: true, global: true },
  release: {
    cn: { date: null, yearGroup: null },
    global: { date: null, yearGroup: null },
  },
  acquisition: { family: 'standard', group: null },
  collaboration: null,
  alterGroup: null,
  mandatoryExclusivityGroup: null,
  imageFile: 'test.png',
  skins: [
    {
      id: 'test-outfit',
      portraitId: 'test-outfit',
      names: { en: 'Test outfit' },
    },
  ],
}
const snapshot: ImportedArknightsAccount = {
  schemaVersion: 1,
  server: 'en',
  fetchedAt: '2026-11-29T00:00:00.000Z',
  operators: [
    {
      operatorId: operator.id,
      level: 90,
      elite: 2,
      equippedSkinId: 'test-outfit',
    },
  ],
  ownedSkinIds: ['test-outfit'],
}
const preferences = {
  ...createDefaultOperatorPreferences(),
  defaultAppearance: 'account' as const,
  operatorAppearances: { [operator.id]: 'account' as const },
}
const dataset = { operators: [operator] } as OperatorDataset
const noop = () => undefined

function renderOptions() {
  return renderToStaticMarkup(
    <SettingsPage
      version="1.9.0"
      operatorData={{ dataset, busy: false, updateCheck: null } as OperatorDatasetController}
      preferences={preferences}
      theme="rhodes"
      onThemeChange={noop}
      onMetadataRegionChange={noop}
      onGameLocaleChange={noop}
      onBulkAppearanceChange={noop}
    />,
  )
}
function renderCurate() {
  const presentation: CuratePresentation = {
    groupBy: 'accountState',
    setGroupBy: noop,
    groupDirection: 'asc',
    setGroupDirection: noop,
    operatorSort: 'default',
    setOperatorSort: noop,
    collapsedGroups: new Set(),
    setCollapsedGroups: noop,
    reversedGroups: new Set(),
    setReversedGroups: noop,
  }
  return renderToStaticMarkup(
    <PoolPanel
      dataset={dataset}
      constraints={createDefaultConstraints()}
      preferences={preferences}
      onPreferencesChange={noop}
      presentation={presentation}
    />,
  )
}
function renderPicker(artOperator = operator) {
  return renderToStaticMarkup(
    <AppearancePicker
      operator={artOperator}
      preferences={preferences}
      importedAccount={account.snapshot}
      onChoose={noop}
      onClose={noop}
    />,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it.each([
  [true, '', 'preview'],
  [false, '', 'hidden'],
  [true, 'https://example.test', 'enabled'],
  [false, 'https://example.test', 'enabled'],
] as const)(
  'shows browser account controls in dev=%s with origin "%s" as %s',
  (dev, origin, mode) => {
    vi.stubGlobal('window', { desktop: { platform: 'browser' } })
    vi.stubEnv('DEV', dev)
    vi.stubEnv('VITE_WEB_ACCOUNT_API_ORIGIN', origin)
    account.snapshot = null
    const html = renderOptions()
    expect(html).not.toContain('Import account')
    expect(html.includes('popoverTarget="account-info"')).toBe(mode !== 'hidden')
    expect(html.includes('popover="auto"')).toBe(mode !== 'hidden')
    expect(html.includes('Preview only')).toBe(mode === 'preview')
    expect(/<input[^>]*type="email"[^>]*disabled/.test(html)).toBe(mode === 'preview')
  },
)

it('groups desktop settings on one page with account first and About last', () => {
  vi.stubGlobal('window', { desktop: { platform: 'win32' } })
  account.snapshot = null
  const html = renderOptions()
  const headings = Array.from(html.matchAll(/<h2 class="settings-heading">.*?<\/svg>(.*?)<\/h2>/g))
  expect(headings.map((match) => match[1])).toEqual([
    'Account',
    'Region &amp; Language',
    'Appearance',
    'Gameplay',
    'Data &amp; Updates',
    'About',
  ])
  expect(html).toContain('Version 1.9.0')
})

describe('account-dependent controls', () => {
  it.each([undefined, null])('hides account controls while the snapshot is %s', (state) => {
    vi.stubGlobal('window', { desktop: { platform: 'win32' } })
    account.snapshot = state
    const options = renderOptions()
    expect(options).toContain('YoStar email')
    expect(options).not.toContain('Sync account outfits')
    expect(options).toContain('<option value="e2" selected="">')
    const curate = renderCurate()
    expect(curate).not.toContain('Account State')
    expect(curate).not.toContain('Not Owned')
    expect(curate).not.toContain('Account equipped')
    expect(curate).toContain('<option value="none" selected="">')
    const picker = renderPicker()
    expect(picker).not.toContain('Account equipped')
    expect(picker).not.toContain('Not Owned')
    expect(picker).toMatch(/pool-appearance-tile is-selected[^]*?Elite 2/)
    expect(preferences.operatorAppearances[operator.id]).toBe('account')
  })

  it('restores account choices with a cached imported account', () => {
    vi.stubGlobal('window', { desktop: { platform: 'win32' } })
    account.snapshot = snapshot
    expect(renderOptions()).toContain('<option value="account" selected="">Sync account outfits')
    expect(renderCurate()).toContain('<option value="accountState" selected="">Account State')
    const picker = renderPicker()
    expect(picker).not.toContain('Account equipped')
    const selected = picker
      .split('</button>')
      .find((tile) => tile.includes('pool-appearance-tile is-selected'))
    expect(selected).toContain('pool-appearance-equipped')
    expect(selected).toContain('Test outfit')
    expect(picker).toContain('Owned')
  })
})

it.each([
  ['char_test', [0, 2], [1, 2]],
  ['char_002_amiya', [0, 1, 2], [0, 1, 2]],
  ['char_1001_amiya2', [2], [2]],
  ['char_1037_amiya3', [2], [2]],
] as const)('pairs default art labels with elite icons for %s', (id, phases, expected) => {
  vi.stubGlobal('window', { desktop: { platform: 'win32' } })
  account.snapshot = null
  const html = renderPicker({
    ...operator,
    id,
    defaultArts: phases.map((phase) => ({
      phase,
      id: id + '#' + phase,
      avatarId: id,
      portraitId: id,
      label: 'Default',
    })),
  })
  const tiles = html.split('</button>').filter((t) => t.includes('pool-skin-label'))
  expected.forEach((elite, index) => {
    expect(tiles[index]).toContain('alt="E' + elite + '"')
    expect(tiles[index]).toContain('>Elite ' + elite + '<')
  })
})
