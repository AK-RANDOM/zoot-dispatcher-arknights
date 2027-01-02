import { useInterfaceLanguage } from '../../app/interfaceLanguage'
import { useStageText } from './stageLanguage'
import { operatorIndex } from '../../../../shared/operators/operatorIndex'
import DispatchModeIcon, { isStarterTabLabel } from '../../components/dispatch/DispatchModeIcon'
import DailyChallengeCalendar from './DailyChallengeCalendar'
import { useEffect, useState, useRef } from 'react'
import type { Operator } from '../../../../shared/operators/operator'
import DailyChallengeSquad from './DailyChallengeSquad'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'
import {
  challengeByDate,
  firstChallengeDate,
  lastChallengeDate,
  initialChallengeDate,
  challengeToday,
  challengeAvailable,
  untilChallengeReset,
} from './dailyChallenges'
import DailyChallengeStage from './DailyChallengeStage'
import SquadShareButton from '../../components/sharing/SquadShareButton'
import type { SquadShareResult } from '../../components/sharing/squadShare'
import { dailyLogStatus } from './dailyChallengeLog'
import DailyChallengeEvidence from './DailyChallengeEvidence'
import { useDailyChallengeLog } from './useDailyChallengeLog'
import { dailyOpening, isDailyDates } from './dailyISStarter'
import ISStarterSummary from '../dispatch/is-starter/ISStarterSummary'
import './DailyChallengePage.css'

export default function DailyChallengePage({
  operators,
  link,
}: {
  link?: { date: string; isMode: boolean } | null
  operators: readonly Operator[]
}): React.JSX.Element {
  const { t } = useInterfaceLanguage()
  const [isMode, setISMode] = useState(link?.isMode ?? false)
  const [selected, setDate] = useState(() => link?.date ?? initialChallengeDate())
  const handled = useRef(link)
  useEffect(() => {
    if (link && link !== handled.current) {
      handled.current = link
      setISMode(link.isMode)
      setDate(link.date)
    }
  }, [link])
  const [lastSeen, setLastSeen] = useState(challengeToday)
  const [today, setToday] = useState(challengeToday)
  useEffect(() => {
    let timer: number
    const refresh = () => {
      const now = new Date()
      setToday(challengeToday(now))
      window.clearTimeout(timer)
      timer = window.setTimeout(refresh, untilChallengeReset(now))
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  const { entries, setCompleted } = useDailyChallengeLog(isMode ? 'is-opening' : undefined)
  const [saveError, setSaveError] = useState('')
  const localPreview =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('preview') &&
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
  const availableThrough = localPreview
    ? isMode
      ? (isDailyDates.at(-1) ?? lastChallengeDate)
      : lastChallengeDate
    : today
  const standardDate =
    selected && challengeAvailable(selected, availableThrough)
      ? selected
      : (initialChallengeDate() ?? (localPreview ? firstChallengeDate : null))
  const date = isMode
    ? selected && selected <= availableThrough && isDailyDates.includes(selected)
      ? selected
      : (isDailyDates.filter((d) => d <= today).at(-1) ??
        (localPreview ? isDailyDates[0] : undefined))
    : standardDate
  const canonical = standardDate ? challengeByDate.get(standardDate) : undefined
  const challenge = useStageText(canonical)
  if (!standardDate || !challenge || !canonical)
    return <p>Daily Challenges unlock at 18:00 Jakarta time.</p>
  const byId = operatorIndex(operators).byId
  const completed = !!date && dailyLogStatus(entries, date) === 'Cleared'
  const opening = isMode && date ? dailyOpening(date, operators) : null
  const members = challenge.squad.map((member) => byId.get(member.id) ?? null)
  const shareResult: SquadShareResult | null = members.every((member) => member !== null)
    ? {
        mode: 'Daily Challenge',
        generatedAt: new Date(),
        members,
        daily: {
          date: standardDate,
          stage: challenge.stage,
          name: challenge.name,
          mode: challenge.mode,
          event: challenge.eventTitle,
          condition: challenge.condition ?? '',
          modifiers: challenge.modifiers,
          mapUrl: dailyChallengeMapUrl(challenge.map),
          bosses: [],
        },
      }
    : null
  return (
    <>
      {lastSeen < today &&
        date !== today &&
        (isMode ? isDailyDates.includes(today) : challengeAvailable(today, today)) && (
          <div role="status" className="validation-box">
            {t('daily.new')}{' '}
            <button
              className="secondary-button"
              onClick={() => {
                setDate(today)
                setLastSeen(today)
              }}
            >
              {t('daily.today')}
            </button>
            <button className="secondary-button" onClick={() => setLastSeen(today)}>
              {t('action.dismiss')}
            </button>
          </div>
        )}
      {link && selected === link.date && date !== selected && (
        <p role="status">
          This challenge is locked or unavailable. Showing an available challenge instead.
        </p>
      )}
      <nav className="squad-mode-tabs dispatch-mode-tabs" aria-label="Daily Challenge mode">
        {(['standard', 'is-opening'] as const).map((mode) => (
          <button
            type="button"
            key={mode}
            className={isMode === (mode === 'is-opening') ? 'is-active' : ''}
            aria-pressed={isMode === (mode === 'is-opening')}
            onClick={() => {
              setISMode(mode === 'is-opening')
              setSaveError('')
            }}
          >
            <DispatchModeIcon mode={mode} />
            {mode === 'standard' ? t('mode.standard') : isStarterTabLabel}
          </button>
        ))}
      </nav>
      <section className="panel squad-panel daily-challenge-panel" aria-label={t('nav.daily')}>
        {!date ? (
          <p>IS Daily Challenges begin on 1 January 2027 at 18:00 Jakarta time.</p>
        ) : (
          <>
            <DailyChallengeCalendar
              key={String(isMode)}
              dates={isMode ? isDailyDates : undefined}
              today={today}
              availableThrough={availableThrough}
              date={date}
              onChange={setDate}
              entries={entries}
            />
            <div className="daily-challenge-actions">
              <label className="daily-challenge-complete" title={t('daily.complete')}>
                <input
                  type="checkbox"
                  aria-label={t('daily.complete')}
                  checked={completed}
                  onChange={(event) => {
                    setSaveError(
                      setCompleted(date, event.target.checked) ? '' : t('daily.saveError'),
                    )
                  }}
                />
                <span aria-hidden="true">✓</span>
              </label>
              <DailyChallengeEvidence completed={completed} opening={isMode} />
              <SquadShareButton
                result={isMode ? (opening?.share ?? null) : shareResult}
                label={t('daily.share')}
              />
            </div>
            {saveError && <p role="alert">{saveError}</p>}
            {isMode ? (
              opening ? (
                <ISStarterSummary date={date} opening={opening} />
              ) : (
                <p>{t('daily.unavailable')}</p>
              )
            ) : (
              <DailyChallengeStage challenge={canonical}>
                <DailyChallengeSquad challenge={challenge} operators={operators} />
              </DailyChallengeStage>
            )}
          </>
        )}
      </section>
    </>
  )
}
