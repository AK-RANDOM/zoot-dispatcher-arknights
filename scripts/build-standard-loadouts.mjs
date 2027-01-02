// Run with node scripts/build-standard-loadouts.mjs <CN excel directory> [filename prefix]
// Use the gamedataCnCommit pinned by the bundled operator dataset.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { URL } from 'node:url'
import process from 'node:process'
const read = (name) =>
  JSON.parse(readFileSync(join(process.argv[2], (process.argv[3] ?? '') + name + '.json'), 'utf8'))
const roster = JSON.parse(
  readFileSync(
    new URL('../resources/bundled-data/operators/operators.json', import.meta.url),
    'utf8',
  ),
)
const characters = { ...read('character_table'), ...read('char_patch_table').patchChars }
const skills = read('skill_table')
const modules = Object.values(read('uniequip_table').equipDict)
const forms = {}
for (const { id } of roster.operators) {
  const entries = modules.filter((m) => (m.tmplId || m.charId) === id)
  forms[id] = {
    skills: Object.values(characters[id].skills).flatMap(({ skillId }, i) =>
      skillId ? [{ id: skillId, slot: i + 1, icon: skills[skillId]?.iconId || undefined }] : [],
    ),
    modules: entries.map((m) => ({
      id: m.uniEquipId,
      type: m.typeIcon.toLowerCase(),
      special: m.isSpecialEquip === true,
    })),
  }
}
writeFileSync(
  new URL('../src/renderer/src/assets/standard-loadouts.json', import.meta.url),
  JSON.stringify({ revision: roster.sources.gamedataCnCommit, forms }) + '\n',
)
