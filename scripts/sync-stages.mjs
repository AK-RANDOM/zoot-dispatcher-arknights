import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { argv, env } from 'node:process'
import { log } from 'node:console'
import assert from 'node:assert/strict'

const app = resolve(import.meta.dirname, '..')
const sibling = join(app, '../zoot-stages')
const source = resolve(
  env.ZOOT_STAGES_ROOT || (existsSync(sibling) ? sibling : join(app, '../zoot-suite/zoot-stages')),
)
const output = join(app, 'src/shared/stages')
const renderer = join(app, 'src/renderer/src')
const pin = JSON.parse(readFileSync(join(output, 'pin.json'), 'utf8'))
function verified(path, digest) {
  const bytes = readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, path)
  return bytes
}
const manifest = JSON.parse(verified(join(source, 'manifest.json'), pin.manifestSha256))
assert.equal(manifest.schemaVersion, 1)
assert.equal(manifest.region, 'en')
const load = (key) => JSON.parse(verified(join(source, 'data', key + '.json'), manifest.files[key]))
const records = load('stages'),
  assets = load('assets')
const months = join(renderer, 'features/daily-challenge/months')
const entries = readdirSync(months)
  .filter((name) => name.endsWith('.json'))
  .flatMap((name) => JSON.parse(readFileSync(join(months, name), 'utf8')).standard)
const selected = new Set(entries.map((entry) => entry.stageId))
const bundled = {},
  extra = {},
  images = {}
const localImages = new Set()
const pending = new Map()
function image(name, folder, bundle) {
  const asset = assets[name]
  assert(asset && /^[\w.-]+\.(webp|png)$/.test(name), name)
  if (!bundle) {
    images[name] = asset
    return
  }
  localImages.add(name)
  const target = join(renderer, 'assets', folder, name)
  if (existsSync(target)) verified(target, asset.sha256)
  else {
    assert(!argv.includes('--check'), 'Missing bundled file ' + target)
    const root =
      asset.source === 'artwork'
        ? resolve(env.ZOOT_ARTWORK_ROOT || join(source, '../zoot-artwork'))
        : app
    pending.set(target, verified(join(root, asset.path), asset.sha256))
  }
}
for (const [id, record] of Object.entries(records)) {
  const { stage, name, eventTitle, map, bosses, availableFrom } = record
  if (!map || record.bossReview || record.availability === 'unverified') continue
  for (const [suffix, mode] of Object.entries(record.modes)) {
    const key = id + ':' + suffix
    const bundle = selected.has(key)
    const { modifiers, ...fields } = mode
    const value = {
      stage,
      name,
      mode: fields.mode,
      eventTitle,
      condition: fields.condition,
      map,
      bosses,
      ...(modifiers ? { modifiers } : {}),
    }
    if (bundle) bundled[key] = value
    else extra[key] = { ...value, ...(availableFrom ? { availableFrom } : {}) }
    image(map, 'maps', bundle)
    for (const boss of bosses) image(boss.artwork, 'bosses', bundle)
  }
}
for (const entry of entries) {
  const stage = bundled[entry.stageId]
  assert(stage, 'Stage unavailable: ' + entry.stageId)
  const from = records[entry.stageId.split(':')[0]].availableFrom
  assert(!from || Date.parse(from) <= Date.parse(entry.date + 'T11:00:00Z'), entry.date)
  const groups = new Set()
  for (const id of entry.modifierIds ?? []) {
    const option = stage.modifiers?.find((m) => m.id === id)
    assert(option && !groups.has(option.group), entry.date)
    groups.add(option.group)
  }
  assert(!groups.has('2') || groups.has('1'), entry.date)
}
for (const file of localImages) delete images[file]
pending.set(join(output, 'catalog.json'), JSON.stringify(bundled, null, 2) + '\n')
pending.set(
  join(output, 'library.json'),
  JSON.stringify({ stages: extra, images, sources: manifest.sources }) + '\n',
)
for (const [path, bytes] of pending) {
  if (argv.includes('--check')) assert(readFileSync(path, 'utf8') === bytes, 'Out of date: ' + path)
  else writeFileSync(path, bytes)
}
log('Stage snapshot', pin.commit, 'bundled', selected.size, 'additional', Object.keys(extra).length)
