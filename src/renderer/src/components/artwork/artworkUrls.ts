type Entry = { hash: string; url: string; size: number; consumers: number }

// Only idle blobs count against the budget. Visible cards and shares may still need their URLs.
export class ArtworkUrls {
  private readonly pending = new Map<string, Promise<string | null>>()
  private readonly entries = new Map<string, Entry>()
  private readonly byUrl = new Map<string, Entry>()
  private readonly idle = new Map<string, Entry>()
  private idleBytes = 0
  private scheduled = false

  constructor(
    private readonly maxCount = 32,
    private readonly maxBytes = 32 * 1024 * 1024,
  ) {}

  load(hash: string, read: () => Promise<Blob | null>): Promise<string | null> {
    const entry = this.entries.get(hash)
    if (entry) {
      if (!entry.consumers) this.markIdle(entry)
      return Promise.resolve(entry.url)
    }
    const existing = this.pending.get(hash)
    if (existing) return existing
    const task = Promise.resolve()
      .then(read)
      .then((blob) => {
        if (!blob) return null
        const url = URL.createObjectURL(blob)
        const created = { hash, url, size: blob.size, consumers: 0 }
        this.entries.set(hash, created)
        this.byUrl.set(url, created)
        this.markIdle(created)
        return url
      })
      .catch(() => null)
      .finally(() => this.pending.delete(hash))
    this.pending.set(hash, task)
    return task
  }

  retain(url: string | null): () => void {
    const entry = url && this.byUrl.get(url)
    if (!entry) return () => {}
    if (this.idle.delete(entry.hash)) this.idleBytes -= entry.size
    entry.consumers++
    let released = false
    return () => {
      if (released) return
      released = true
      if (--entry.consumers === 0) this.markIdle(entry)
    }
  }

  private markIdle(entry: Entry) {
    if (!this.idle.delete(entry.hash)) this.idleBytes += entry.size
    this.idle.set(entry.hash, entry)
    if (this.scheduled || (this.idle.size <= this.maxCount && this.idleBytes <= this.maxBytes))
      return
    // Allow every waiting Promise continuation to claim its URL, including after a cache hit.
    this.scheduled = true
    setTimeout(() => {
      this.scheduled = false
      for (const [hash, item] of this.idle) {
        if (this.idle.size <= this.maxCount && this.idleBytes <= this.maxBytes) break
        this.idle.delete(hash)
        this.idleBytes -= item.size
        this.entries.delete(hash)
        this.byUrl.delete(item.url)
        URL.revokeObjectURL(item.url)
      }
    }, 0)
  }
}

export const artworkUrls = new ArtworkUrls()

/** One owner per mounted effect. Disconnected pages release their images and reacquire on resume. */
export function watchArtwork(request: Promise<string | null>, show: (url: string | null) => void) {
  let cancelled = false
  let release: (() => void) | undefined
  void request
    .catch(() => null)
    .then((url) => {
      if (cancelled) return
      release = artworkUrls.retain(url)
      show(url)
    })
  return () => {
    cancelled = true
    release?.()
  }
}
