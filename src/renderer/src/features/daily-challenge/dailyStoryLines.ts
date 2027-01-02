// Story-line icon snapshot in AK-RANDOM/zoot-artwork.
export const DAILY_STORY_LINE_ARTWORK_REVISION = 'c181ff2802a58fdb5768c3155c26aaaa3529c90e'

import data from './dailyStoryLines.json'

const icons = import.meta.glob('../../assets/story-lines/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function dailyStoryLine(eventTitle: string) {
  const line = (data.events as Record<string, { code: string; name: string; icon: string }>)[
    eventTitle
  ]
  if (!line) return undefined
  return { ...line, icon: icons[`../../assets/story-lines/${line.icon}`] }
}
