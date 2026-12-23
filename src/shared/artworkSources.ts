import { artworkReference } from './artworkManifest.ts'
/** Owned mirror selection for reproducible builds; runtime manifest checks advance independently. */
export const ARTWORK_SOURCE = {
  repository: 'AK-RANDOM/zoot-artwork',
  revision: '8b2983f7055e4c7b1084e5a01571e7613b614ad9',
} as const

export function artworkBaseUrl(kind: 'avatar' | 'portrait'): string {
  return `https://raw.githubusercontent.com/${ARTWORK_SOURCE.repository}/main/images/${kind}`
}
export function artworkSourceUrl(kind: 'avatar' | 'portrait', filename: string): string {
  return artworkReference(`${kind}/${filename}`)
}
