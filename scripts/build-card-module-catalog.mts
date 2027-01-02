// Generate the card's ID-to-type lookup from a locally supplied game uniequip_table.json.
// Usage: node scripts/build-card-module-catalog.mts /path/to/uniequip_table.json [colors.json]
import fs from 'node:fs'
import process from 'node:process'
const source: { equipDict: Record<string, { charId?: string; typeIcon?: string }> } = JSON.parse(
  fs.readFileSync(process.argv[2], 'utf8'),
)
const modules: Record<string, { operatorId: string; type: string; tint: number[] }> = {}
const colors: Record<string, number[]> = process.argv[3]
  ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))
  : {}
for (const [id, value] of Object.entries(source.equipDict)) {
  if (typeof value.charId !== 'string' || typeof value.typeIcon !== 'string') continue
  const type = value.typeIcon.toLowerCase()
  modules[id] = { operatorId: value.charId, type, tint: colors[type] ?? [128, 128, 128] }
}
fs.writeFileSync(
  new URL('../src/renderer/src/assets/card-modules/catalog.json', import.meta.url),
  JSON.stringify(modules),
)
