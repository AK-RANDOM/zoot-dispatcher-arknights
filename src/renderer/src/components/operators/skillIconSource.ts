import data from '../../assets/standard-loadouts.json'

const icons = import.meta.glob<string>('../../assets/card-skills/*.png', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})
const forms: Record<string, { skills: { id: string; icon?: string }[] }> = data.forms

export function skillIconSource(
  id: string,
  failed: string | null,
  icon?: string,
  operatorId?: string,
) {
  const key =
    icon ??
    (operatorId ? forms[operatorId]?.skills.find((skill) => skill.id === id)?.icon : undefined) ??
    id
  const local = icons['../../assets/card-skills/' + key + '.png']
  const remote =
    'https://raw.githubusercontent.com/ArknightsAssets/ArknightsAssets2/cn/assets/dyn/arts/skills/skill_icon_' +
    encodeURIComponent(key) +
    '.png'
  if (failed === remote) return null
  return local && failed !== local ? local : remote
}
