import './KeepToggle.css'

export default function KeepToggle({
  target,
  kept,
  disabled,
  onClick,
}: {
  target: 'squad' | 'voucher set' | 'All'
  kept: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className="keep-toggle"
      aria-label={`Keep ${target}`}
      aria-pressed={kept}
      title={`${kept ? 'Turn off Keep' : 'Keep'} ${target}`}
      disabled={disabled}
      onClick={onClick}
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <rect x="4" y="10" width="16" height="12" rx="2" />
        <path d={kept ? 'M7 10V7a5 5 0 0 1 10 0v3' : 'M7 10V6a4 4 0 0 1 8 0'} />
        <path d="M12 15v2" />
      </svg>
    </button>
  )
}
