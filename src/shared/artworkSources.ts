import { artworkReference } from './artworkManifest.ts'
/** Owned mirror selection for reproducible builds; runtime manifest checks advance independently. */
export const ARTWORK_SOURCE = {
  repository: 'AK-RANDOM/zoot-artwork',
  revision: 'bec9db98a780e4abf4f82584d5820f39c279d969',
} as const

export function artworkBaseUrl(kind: 'avatar' | 'portrait'): string {
  return `https://raw.githubusercontent.com/${ARTWORK_SOURCE.repository}/main/images/${kind}`
}
export function artworkSourceUrl(kind: 'avatar' | 'portrait', filename: string): string {
  return artworkReference(`${kind}/${filename}`)
}
