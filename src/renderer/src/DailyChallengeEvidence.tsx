export default function DailyChallengeEvidence({
  completed = false,
  opening = false,
}: {
  completed?: boolean
  opening?: boolean
}): React.JSX.Element {
  return (
    <div
      className={
        'validation-box daily-challenge-warning' + (completed ? ' daily-challenge-cleared' : '')
      }
      role="note"
    >
      <span className="daily-challenge-warning-icon" aria-hidden="true">
        {completed ? '✓' : '!'}
      </span>
      <strong>
        {opening
          ? completed
            ? 'Run completed'
            : 'Run completion not verified'
          : completed
            ? 'Stage cleared'
            : 'Stage clear not verified'}
      </strong>
    </div>
  )
}
