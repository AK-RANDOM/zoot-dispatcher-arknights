import { useState } from 'react'

export function challengeWeek(day: number) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2026, 11, day + index - 3, 12)
    return {
      date,
      day: date.getDate(),
      available: date.getFullYear() === 2026 && date.getMonth() === 11,
      weekday: date.toLocaleDateString('en-GB', { weekday: 'long' }),
      label: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    }
  })
}

export default function DailyChallengeCalendar({
  day,
  onChange,
}: {
  day: number
  onChange: (day: number) => void
}): React.JSX.Element {
  const [pickerOpen, setPickerOpen] = useState(false)
  return (
    <div className="daily-challenge-calendar">
      <button
        type="button"
        className="daily-challenge-arrow"
        aria-label="Previous day"
        disabled={day === 1}
        onClick={() => onChange(day - 1)}
      >
        ‹
      </button>
      <nav className="daily-challenge-week" aria-label="Challenge week">
        {challengeWeek(day).map((entry, index) => (
          <button
            type="button"
            className={index === 3 ? 'is-selected' : ''}
            key={entry.date.getTime()}
            disabled={!entry.available}
            aria-current={index === 3 ? 'date' : undefined}
            aria-label={entry.date.toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            onClick={() => onChange(entry.day)}
          >
            <span>{entry.weekday}</span>
            <strong>{entry.label}</strong>
          </button>
        ))}
      </nav>
      <button
        type="button"
        className="daily-challenge-arrow"
        aria-label="Next day"
        disabled={day === 31}
        onClick={() => onChange(day + 1)}
      >
        ›
      </button>
      <div className="daily-challenge-date-picker">
        <button
          type="button"
          className="daily-challenge-calendar-button"
          aria-label="Choose challenge date"
          aria-expanded={pickerOpen}
          onClick={() => setPickerOpen((open) => !open)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M7 3v4M17 3v4M3 11h18M7 15h2M11 15h2M15 15h2" />
          </svg>
        </button>
        {pickerOpen && (
          <div
            className="daily-challenge-month"
            role="dialog"
            aria-label="Choose December 2026 challenge"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setPickerOpen(false)
            }}
          >
            <header>
              <strong>December 2026</strong>
              <button
                type="button"
                aria-label="Close calendar"
                onClick={() => setPickerOpen(false)}
              >
                ×
              </button>
            </header>
            <div className="daily-challenge-month-grid">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => (
                <span key={label}>{label}</span>
              ))}
              <span />
              {Array.from({ length: 31 }, (_, index) => (
                <button
                  type="button"
                  key={index}
                  aria-label={'December ' + (index + 1)}
                  aria-current={day === index + 1 ? 'date' : undefined}
                  className={day === index + 1 ? 'is-selected' : ''}
                  onClick={() => {
                    onChange(index + 1)
                    setPickerOpen(false)
                  }}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
