const colors: Record<string, string> = {
  '2': '#C78C4C',
  '3': '#6998E5',
  '4': '#9A92BC',
  '5': '#FF6060',
  '6': '#F685F8',
  '7': '#34A694',
}
export default function ISThemeLabel({ text }: { text: string }) {
  const match = /^(?:IS|Integrated Strategies )([2-7])\b/.exec(text)
  if (!match) return <>{text}</>
  return (
    <>
      <span style={{ color: colors[match[1]], fontWeight: 800 }}>{match[0]}</span>
      {text.slice(match[0].length)}
    </>
  )
}
