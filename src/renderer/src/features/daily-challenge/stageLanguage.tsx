import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { GameLocale } from '../../../../shared/operators/operator'
import type { dailyChallenges } from './dailyChallenges'

type Stage = (typeof dailyChallenges)[number]
type Labels = {
  stages: Record<
    string,
    {
      name: string
      event?: string
      challenge?: string
      adverse?: string
      modifiers?: Record<string, string>
    }
  >
  events: Record<string, string>
  bosses: Record<string, string>
}
const dictionaries = import.meta.glob('../../../../shared/localization/data/{jp,kr,cn,tw}.json', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>
const StageText = createContext<Labels | undefined>(undefined)

export function StageLanguage({ locale, children }: { locale: GameLocale; children: ReactNode }) {
  const [current, setCurrent] = useState<{ locale: GameLocale; labels: Labels }>()
  useEffect(() => {
    if (locale === 'en') return
    let active = true
    const load = dictionaries['../../../../shared/localization/data/' + locale + '.json']
    void load()
      .then((text) => {
        if (active) setCurrent({ locale, labels: JSON.parse(text) })
      })
      .catch(() => {
        if (active) setCurrent(undefined)
      })
    return () => {
      active = false
    }
  }, [locale])
  return (
    <StageText.Provider value={current?.locale === locale ? current.labels : undefined}>
      {children}
    </StageText.Provider>
  )
}

export function localizeStage(stage: Stage, labels?: Labels): Stage {
  // Verified stage map filenames are base IDs. Legacy maps with other names
  // retain their source labels. Display codes are not unique.
  const id = stage.map.replace(/\.(webp|png)$/, '')
  const entry = labels?.stages[id]
  if (!entry || !labels) return stage
  const title = entry.event && labels.events[entry.event]
  const condition =
    stage.mode === 'Adverse'
      ? entry.adverse
      : stage.mode === 'Challenge'
        ? entry.challenge
        : undefined
  return {
    ...stage,
    name: entry.name,
    eventTitle: title || stage.eventTitle,
    condition: stage.condition && condition ? condition : stage.condition,
    modifiers: stage.modifiers.map((m) => ({ ...m, text: entry.modifiers?.[m.id] ?? m.text })),
    bosses: stage.bosses.map((b) => ({ ...b, name: labels.bosses[b.id] ?? b.name })),
  }
}

export function useStageText(stage?: Stage) {
  const labels = useContext(StageText)
  return stage ? localizeStage(stage, labels) : undefined
}
