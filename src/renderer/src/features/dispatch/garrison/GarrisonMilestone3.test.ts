import { readComponentSource as readFileSync } from '../../../test-support/readComponentSource'
import { describe, expect, it } from 'vitest'

const read = (name: string): string => readFileSync(new URL(name, import.meta.url), 'utf8')

describe('Garrison Squad M3', () => {
  it('derives Participating Operators from the working stage squads instead of persisting a second copy', () => {
    const feature = read('./GarrisonPage.tsx')
    const model = read('../../../../../shared/garrison/garrison.ts')
    const persistence = read('../../../persistence/rendererPersistence.ts')

    expect(feature).toContain('getGarrisonParticipation(working)')
    expect(feature).toContain('const participation = useMemo')
    expect(model).toContain('export function getGarrisonParticipation')
    expect(model).toContain('stageCount')
    expect(persistence).not.toContain('participatingOperators')
  })

  it('shows each unique participating operator once with its number of participating stages', () => {
    const feature = read('./GarrisonPage.tsx')

    expect(feature).toContain('participation.map(({ operatorId, stageCount }) =>')
    expect(feature).toContain('className="garrison-participant-entry"')
    expect(feature).toContain('className="garrison-participant-count"')
    expect(feature).toContain('×{stageCount}')
  })

  it('wraps stage squad thumbnails so every operator remains visible without horizontal scrolling', () => {
    const feature = read('./GarrisonPage.tsx')
    const css = read('./GarrisonPage.css')

    expect(feature).toContain('className="garrison-stage-squad-icons"')
    expect(read('../../../components/operators/CompactOperatorAvatar.tsx')).toContain(
      'release-representative draft-history__operator-icon',
    )
    const previewRule = css.match(/\.garrison-stage-squad-icons\s*\{([^}]+)\}/)?.[1]
    expect(previewRule).toContain('flex-wrap: wrap')
    expect(previewRule).not.toContain('overflow-x: auto')
  })

  it('uses the latest selected-appearance avatar path for Garrison overview icons', () => {
    const feature = read('./GarrisonPage.tsx')

    expect(feature).toContain('<CompactOperatorAvatar')
    expect(read('../../../components/operators/CompactOperatorAvatar.tsx')).toContain(
      'useOperatorAppearanceAvatar(operator, undefined, ready)',
    )
    expect(feature).not.toContain('.getOperatorImage(operator.id)')
  })
})
