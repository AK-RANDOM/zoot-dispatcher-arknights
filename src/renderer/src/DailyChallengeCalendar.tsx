import { useState } from 'react'
import { dailyLogStatus, type DailyChallengeLogEntry } from './dailyChallengeLog'

import {
  challengeAvailable,
  challengeToday,
  dailyChallenges,
  dateKey,
  parseChallengeDate,
  shiftChallengeDate,
} from './dailyChallenges'

const firstDate = dailyChallenges[0].date
const lastDate = dailyChallenges[dailyChallenges.length - 1].date
function monthStart(value: string): number {
  const date = parseChallengeDate(value)
  return new Date(date.getFullYear(), date.getMonth(), 1).getTime()
}
const firstMonth = monthStart(firstDate)
const lastMonth = monthStart(lastDate)

export function calendarMonth(month: number) {
  const date = new Date(month)
  const year = date.getFullYear(),
    index = date.getMonth()
  return {
    label: date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
    offset: (new Date(year, index, 1).getDay() + 6) % 7,
    dates: Array.from(
      { length: new Date(year, index + 1, 0).getDate() },
      (_, i) => new Date(year, index, i + 1, 12),
    ),
    previous: new Date(year, index - 1, 1).getTime(),
    next: new Date(year, index + 1, 1).getTime(),
  }
}

export function challengeWeek(viewedDate: string, today = challengeToday()) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = parseChallengeDate(shiftChallengeDate(viewedDate, index - 3))
    return {
      date,
      day: date.getDate(),
      available: challengeAvailable(dateKey(date), today),
      weekday: date.toLocaleDateString('en-GB', { weekday: 'long' }),
      label: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    }
  })
}

export default function DailyChallengeCalendar({
  date: viewedDate,
  today = challengeToday(),
  availableThrough = today,
  onChange,
  entries = [],
  dates,
}: {
  date: string
  dates?: readonly string[]
  today?: string
  availableThrough?: string
  entries?: readonly DailyChallengeLogEntry[]
  onChange: (date: string) => void
}): React.JSX.Element {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [month, setMonth] = useState(() => monthStart(viewedDate))
  const available = (key: string) =>
    dates
      ? key <= availableThrough && dates.includes(key)
      : challengeAvailable(key, availableThrough)
  const adjacent = (offset: number) =>
    dates ? dates[dates.indexOf(viewedDate) + offset] : shiftChallengeDate(viewedDate, offset)
  const previous = adjacent(-1),
    next = adjacent(1)
  const currentMonth = calendarMonth(month)
  return (
    <div className="daily-challenge-calendar">
      <button
        type="button"
        className="daily-challenge-arrow"
        aria-label="Previous day"
        disabled={!previous || !available(previous)}
        onClick={() => previous && onChange(previous)}
      >
        ‹
      </button>
      <nav className="daily-challenge-week" aria-label="Challenge week">
        {challengeWeek(viewedDate, availableThrough).map((entry, index) => (
          <button
            type="button"
            className={[
              index === 3 ? 'is-selected' : '',
              dailyLogStatus(entries, dateKey(entry.date)) === 'Cleared' ? 'is-completed' : '',
              dateKey(entry.date) === today ? 'is-today' : '',
            ].join(' ')}
            key={entry.date.getTime()}
            disabled={!available(dateKey(entry.date))}
            title={
              dateKey(entry.date) > availableThrough
                ? 'Unlocks at 18:00 Jakarta time on this date'
                : undefined
            }
            aria-current={dateKey(entry.date) === today ? 'date' : undefined}
            aria-pressed={index === 3}
            aria-label={
              entry.date.toLocaleDateString('en-GB', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }) + (dailyLogStatus(entries, dateKey(entry.date)) === 'Cleared' ? ', Completed' : '')
            }
            onClick={() => onChange(dateKey(entry.date))}
          >
            <div className="daily-challenge-weekday">
              <span className="daily-weekday-short">{entry.weekday.slice(0, 3)}</span>
              {dailyLogStatus(entries, dateKey(entry.date)) === 'Cleared' && (
                <span className="daily-challenge-day-check" aria-hidden="true">
                  ✓
                </span>
              )}
              {dateKey(entry.date) === today && (
                <svg
                  className="daily-challenge-today-icon"
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  role="img"
                  aria-label="Today"
                >
                  <title>Today</title>
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M7 3v4M17 3v4M3 11h18m-13 5 3 3 5-5" />
                </svg>
              )}
            </div>
            <strong>{entry.label}</strong>
            {dailyLogStatus(entries, dateKey(entry.date)) === 'Cleared' && (
              <span className="sr-only">Completed</span>
            )}
          </button>
        ))}
      </nav>
      <button
        type="button"
        className="daily-challenge-arrow"
        aria-label="Next day"
        disabled={!next || !available(next)}
        onClick={() => next && onChange(next)}
      >
        ›
      </button>
      <div className="daily-challenge-date-picker">
        <button
          type="button"
          className="daily-challenge-calendar-button"
          aria-label="Choose challenge date"
          aria-expanded={pickerOpen}
          onClick={() => {
            setMonth(monthStart(viewedDate))
            setPickerOpen((open) => !open)
          }}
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
            aria-label={'Choose ' + currentMonth.label + ' challenge'}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setPickerOpen(false)
            }}
          >
            <header>
              <button
                type="button"
                aria-label="Previous month"
                disabled={currentMonth.previous < firstMonth}
                onClick={() => setMonth(currentMonth.previous)}
              >
                ‹
              </button>
              <strong>{currentMonth.label}</strong>
              <button
                type="button"
                aria-label="Next month"
                disabled={currentMonth.next > lastMonth}
                onClick={() => setMonth(currentMonth.next)}
              >
                ›
              </button>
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
              {Array.from({ length: currentMonth.offset }, (_, i) => (
                <span key={'blank-' + i} />
              ))}
              {currentMonth.dates.map((date) => {
                const key = dateKey(date)
                return (
                  <button
                    type="button"
                    key={key}
                    aria-label={
                      date.toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      }) +
                      (key === today ? ', Today' : '') +
                      (dailyLogStatus(entries, key) === 'Cleared' ? ', Completed' : '')
                    }
                    aria-current={key === today ? 'date' : undefined}
                    aria-pressed={key === viewedDate}
                    disabled={!available(key)}
                    title={
                      key > availableThrough
                        ? 'Unlocks at 18:00 Jakarta time on this date'
                        : undefined
                    }
                    className={[
                      key === viewedDate ? 'is-selected' : '',
                      dailyLogStatus(entries, key) === 'Cleared' ? 'is-completed' : '',
                      key === today ? 'is-today' : '',
                    ].join(' ')}
                    onClick={() => {
                      onChange(key)
                      setPickerOpen(false)
                    }}
                  >
                    {date.getDate()}
                    {dailyLogStatus(entries, key) === 'Cleared' && (
                      <span className="daily-challenge-day-check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                    {key === today && (
                      <span className="daily-challenge-today-dot" aria-hidden="true" />
                    )}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              className="daily-challenge-jump-today"
              disabled={!available(today)}
              onClick={() => {
                onChange(today)
                setPickerOpen(false)
              }}
            >
              Jump to today
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
