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
    let active = true
    void mirroredImage(src)
      .catch(() => null)
      .then((url) => {
        if (active) setResolved({ source: src, url })
      })
    return () => {
      active = false
    }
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
