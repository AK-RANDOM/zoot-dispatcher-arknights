export default function DailyChallengeEvidence({
  completed = false,
}: {
  completed?: boolean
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
      <strong>{completed ? 'Stage cleared' : 'Stage clear not verified'}</strong>
    </div>
  )
}
