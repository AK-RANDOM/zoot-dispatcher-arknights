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
      <strong>
        {opening
          ? completed
            ? 'Run completed'
            : 'Run not completed'
          : completed
            ? 'Stage cleared'
            : 'Stage not cleared'}
      </strong>
    </div>
  )
}
