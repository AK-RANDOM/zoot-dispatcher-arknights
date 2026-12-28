import { useState } from 'react'
import useOverflowScroll from './useOverflowScroll'

export default function DailyChallengeText({
  text,
  forImage,
}: {
  text: string
  forImage: boolean
}) {
  const [manual, setManual] = useState(false)
  const { viewportRef, textRef } = useOverflowScroll<HTMLSpanElement>(text, !forImage && !manual)
  if (forImage) return <span>{text}</span>
  return (
    <span
      className="daily-challenge-scroll-text"
      ref={viewportRef}
      onPointerDown={() => setManual(true)}
      onFocus={() => setManual(true)}
    >
      <span ref={textRef}>{text}</span>
    </span>
  )
}
