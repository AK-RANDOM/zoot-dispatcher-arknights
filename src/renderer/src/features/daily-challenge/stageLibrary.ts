import { artworkHash } from '../../../../shared/artwork/artworkManifest'
import type { StageDefinition } from '../../../../shared/stages/stageCatalog'

interface ImageReference {
  source: string
  path: string
  bytes: number
  sha256: string
}
interface LibraryData {
  stages: Record<string, StageDefinition & { availableFrom?: string }>
  images: Record<string, ImageReference>
  sources: Record<string, { repository: string; revision: string }>
}
export type StageLibrary = Awaited<ReturnType<typeof parseLibrary>>
let cached: StageLibrary | undefined

function parseLibrary(text: string) {
  const { stages, images, sources } = JSON.parse(text) as LibraryData
  const archiveDates = new Map<string, string>()
  const definitions = new Map<string, StageDefinition>()
  for (const [key, { availableFrom, ...stage }] of Object.entries(stages)) {
    if (availableFrom) archiveDates.set(key, availableFrom)
    definitions.set(key, stage)
  }
  return {
    stages: definitions,
    images: new Map(Object.entries(images)),
    sources,
    archiveDates,
  }
}

export async function loadStageLibrary() {
  if (!cached)
    cached = parseLibrary((await import('../../../../shared/stages/library.json?raw')).default)
  return cached
}

export async function downloadStageImage(library: StageLibrary, file: string, inline?: string) {
  const asset = library.images.get(file)
  if (!asset) throw Error('Unknown stage artwork: ' + file)
  let bytes: Uint8Array
  if (inline) {
    bytes = Uint8Array.from(atob(inline.split(',')[1]), (char) => char.charCodeAt(0))
  } else {
    const { repository, revision } = library.sources[asset.source]
    const path = asset.path.split('/').map(encodeURIComponent).join('/')
    const response = await fetch(
      'https://raw.githubusercontent.com/' + repository + '/' + revision + '/' + path,
      { signal: AbortSignal.timeout(20000) },
    )
    if (!response.ok) throw Error('Stage artwork unavailable: ' + file)
    bytes = new Uint8Array(await response.arrayBuffer())
  }
  if (bytes.length !== asset.bytes || (await artworkHash(bytes)) !== asset.sha256)
    throw Error('Stage artwork mismatch: ' + file)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return 'data:image/' + (file.endsWith('.webp') ? 'webp' : 'png') + ';base64,' + btoa(binary)
}
