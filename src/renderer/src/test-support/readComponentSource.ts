import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

// Wiring checks follow a page's owned modules. Runtime behavior is covered separately.
export function readComponentSource(path: string | URL, encoding: 'utf8'): string {
  const file = path instanceof URL ? fileURLToPath(path) : path
  if (!/^(App|StandardPage|GarrisonPage|ISStarterPage)\.tsx$/.test(basename(file)))
    return readFileSync(path, encoding)
  const owner = dirname(file)
  const visited = new Set<string>()
  const read = (entry: string): string => {
    if (visited.has(entry)) return ''
    visited.add(entry)
    const text = readFileSync(entry, encoding)
    const children = [...text.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g)].flatMap(
      (match) => {
        const stem = resolve(dirname(entry), match[1])
        const found = [stem, stem + '.ts', stem + '.tsx'].find(
          (candidate) => /\.tsx?$/.test(candidate) && existsSync(candidate),
        )
        return found && !relative(owner, found).startsWith('..') ? [read(found)] : []
      },
    )
    return [text, ...children].join('\n')
  }
  return read(file)
}
