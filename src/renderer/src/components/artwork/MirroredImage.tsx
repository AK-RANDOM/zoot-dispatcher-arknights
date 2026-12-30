import { watchArtwork } from './artworkUrls'
import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import { mirroredImage } from './mirroredArtwork'

export default function MirroredImage({ src, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [resolved, setResolved] = useState<{
    source: string
    url: string | null
  }>()
  const remote = typeof src === 'string' && src.startsWith('https://raw.githubusercontent.com/')
  useEffect(() => {
    if (!src || !remote) return
    return watchArtwork(mirroredImage(src), (url) => setResolved({ source: src, url }))
  }, [src, remote])
  const url = remote ? (resolved?.source === src ? resolved.url : null) : src
  return url ? (
    <img {...props} src={url} />
  ) : (
    <span
      data-artwork-loading={(remote && resolved?.source !== src) || undefined}
      aria-label={props.alt || 'Artwork unavailable'}
    />
  )
}
