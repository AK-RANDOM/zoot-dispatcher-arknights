export const isStarterTabLabel = 'IS Starter'

const modeIcons = {
  standard:
    'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1',
  draft:
    'M6 18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2M10 7h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM14.5 11l2.5 3-2.5 3-2.5-3Z',
  garrison: 'M3 4h4v4h3V4h4v4h3V4h4v7l-2 2 1 8h-6v-4a2 2 0 0 0-4 0v4H4l1-8-2-2Z',
}

export default function DispatchModeIcon({
  mode,
}: {
  mode: keyof typeof modeIcons | 'is-opening'
}): React.JSX.Element {
  if (mode === 'is-opening') {
    return <span className="dispatch-is-icon" aria-hidden="true" />
  }
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={modeIcons[mode]} />
    </svg>
  )
}
