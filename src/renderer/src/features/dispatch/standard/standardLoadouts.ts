import data from '../../../assets/standard-loadouts.json'
import type { RendererPersistenceState } from '../../../persistence/rendererPersistence'
import type { Operator } from '../../../../../shared/operators/operator'

type Options = RendererPersistenceState['standardLoadout']
type Skill = { id: string; slot: number; icon?: string }
type Module = { id: string; type: string; special: boolean }
const forms: Record<string, { skills: Skill[]; modules: Module[] }> = data.forms
export type RolledLoadout = { selectedSkill?: Skill; equippedModule?: { id: string; type: string } }
type Slots = (RolledLoadout | undefined)[]

// Independent batches of entropy. Never consume the operator generator.
function stream() {
  const words = new Uint32Array(16)
  let index = words.length
  return () => {
    if (index === words.length) {
      crypto.getRandomValues(words)
      index = 0
    }
    return words[index++] / 0x100000000
  }
}
function pick<T>(values: T[], random: () => number) {
  return values.length < 2 ? values[0] : values[Math.floor(random() * values.length)]
}
export function rollLoadouts(
  squad: Pick<Operator, 'id' | 'rarity'>[],
  options: Options,
  previous: Slots = [],
  targets?: number[],
  random?: { skill: () => number; module: () => number },
): Slots {
  if (!options.skills && !options.modules && !previous.length) return []
  const skillRandom = options.skills ? (random?.skill ?? stream()) : undefined
  const moduleRandom = options.modules ? (random?.module ?? stream()) : undefined
  return squad.map((operator, index) => {
    if (!operator) return undefined
    if (targets && !targets.includes(index)) return previous[index]
    if (!skillRandom && !moduleRandom) return undefined
    const form = forms[operator.id]
    const result: RolledLoadout = {}
    if (skillRandom) result.selectedSkill = pick(form?.skills ?? [], skillRandom)
    if (moduleRandom && operator.rarity >= 4) {
      const modules = form?.modules ?? []
      const advanced = modules.filter((m) => m.type !== 'original')
      const standard = advanced.filter((m) => !m.special)
      const chosen =
        pick(options.special || !standard.length ? advanced : standard, moduleRandom) ??
        modules.find((m) => m.type === 'original')
      // Some forms have no game record even for Original.
      result.equippedModule = chosen
        ? { id: chosen.id, type: chosen.type }
        : { id: 'original', type: 'original' }
    }
    return result
  })
}
