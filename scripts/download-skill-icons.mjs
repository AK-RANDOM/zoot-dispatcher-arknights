// Run after rebuilding standard-loadouts.json. Existing valid icons are reused.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { setTimeout as wait } from 'node:timers/promises'
import process from 'node:process'
const { fetch, AbortSignal, console } = globalThis
const assets = new URL('../src/renderer/src/assets/', import.meta.url)
const { forms } = JSON.parse(await readFile(new URL('standard-loadouts.json', assets), 'utf8'))
const ids = [
  ...new Set(Object.values(forms).flatMap((form) => form.skills.map((s) => s.icon || s.id))),
]
const dir = new URL('card-skills/', assets)
await mkdir(dir, { recursive: true })
const signature = Buffer.from('89504e470d0a1a0a', 'hex')
const valid = (b) => b?.subarray(0, 8).equals(signature) && b.subarray(-8, -4).toString() === 'IEND'
let missing = 0
async function download(id) {
  if (!/^[a-z0-9_[\]]+$/i.test(id)) throw Error(id)
  const dest = new URL(id + '.png', dir)
  if (valid(await readFile(dest).catch(() => null))) return
  const url =
    'https://raw.githubusercontent.com/ArknightsAssets/ArknightsAssets2/cn/assets/dyn/arts/skills/skill_icon_' +
    encodeURIComponent(id) +
    '.png'
  for (let i = 0; i < 3; i++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
      if (response.status === 404) break
      if (!response.ok) throw Error(String(response.status))
      const bytes = Buffer.from(await response.arrayBuffer())
      if (!valid(bytes)) throw Error('Invalid PNG')
      await writeFile(dest, bytes)
      return
    } catch (error) {
      if (error.cause?.code === 'ENOTFOUND') throw error
      if (i === 2) console.warn(error.message)
      else await wait(500 * (i + 1))
    }
  }
  missing++
  console.warn('Unavailable', id)
}
const queue = ids.values()
await Promise.all(
  Array.from({ length: 10 }, async () => {
    for (const id of queue) await download(id)
  }),
)
console.log(ids.length - missing, 'of', ids.length, 'icons available')
if (missing) process.exitCode = 1
