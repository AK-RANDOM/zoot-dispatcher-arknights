import { artworkReference } from './artworkManifest.ts'
/** Owned mirror selection for reproducible builds; runtime manifest checks advance independently. */
export const ARTWORK_SOURCE = {
  repository: 'AK-RANDOM/zoot-artwork',
  revision: '7d19837df6e23c1a3fa7beb2bdeee5fb2dbfa30d',
} as const

export function artworkBaseUrl(kind: 'avatar' | 'portrait'): string {
  return `https://raw.githubusercontent.com/${ARTWORK_SOURCE.repository}/main/images/${kind}`
}
export function artworkSourceUrl(kind: 'avatar' | 'portrait', filename: string): string {
  return artworkReference(`${kind}/${filename}`)
}
