import { artworkReference } from './artwork/artworkManifest.ts'
/** Owned mirror selection for reproducible builds; runtime manifest checks advance independently. */
export const ARTWORK_SOURCE = {
  repository: 'AK-RANDOM/zoot-artwork',
  revision: 'a372e2f289cf0455590cbda2061ff039b732c0c6',
} as const

export function artworkBaseUrl(kind: 'avatar' | 'portrait'): string {
  return `https://raw.githubusercontent.com/${ARTWORK_SOURCE.repository}/main/images/${kind}`
}
export function artworkSourceUrl(kind: 'avatar' | 'portrait', filename: string): string {
  return artworkReference(`${kind}/${filename}`)
}
