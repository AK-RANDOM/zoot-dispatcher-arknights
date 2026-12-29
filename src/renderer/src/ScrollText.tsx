import ISThemeLabel from './ISThemeLabel'
import './ScrollText.css'
import { useState } from 'react'
import useOverflowScroll from './useOverflowScroll'

export default function ScrollText({
  text,
  forImage = false,
  isTheme = false,
}: {
  text: string
  forImage?: boolean
  isTheme?: boolean
}) {
  const [manual, setManual] = useState(false)
  const { viewportRef, textRef } = useOverflowScroll<HTMLSpanElement>(text, !forImage && !manual)
  const content = isTheme ? <ISThemeLabel text={text} /> : text
  if (forImage) return <span>{content}</span>
  return (
    <span
      className="scroll-text-line"
      ref={viewportRef}
      onPointerDown={() => setManual(true)}
      onFocus={() => setManual(true)}
    >
      <span ref={textRef}>{content}</span>
    </span>
  )
}
