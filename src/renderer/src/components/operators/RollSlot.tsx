import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'

import './LockedOperatorCard.css'
import { joinRoll, type RollMember } from './rollBatch'
import { PreloadArtwork } from '../artwork/preloadArtwork'
const Ready = createContext<(() => void) | null>(null)
export function useRollReady(ready: boolean) {
  const notify = useContext(Ready)
  useLayoutEffect(() => {
    if (ready) notify?.()
  }, [notify, ready])
}

type Phase = 'wait' | 'fill' | 'done'
function RollLayer({
  children,
  initialPhase,
  previous,
  onCovered,
}: {
  children: ReactNode
  initialPhase: Phase
  previous: boolean
  onCovered: () => void
}) {
  const [phase, setPhase] = useState(initialPhase)
  const animate = initialPhase !== 'done'
  const [preload] = useState(animate)
  const [released, setReleased] = useState(false)
  const [member] = useState<RollMember>(() => ({
    covered: initialPhase === 'wait',
    ready: false,
    release: () => setReleased(true),
  }))
  const [notify] = useState(() => () => {
    member.ready = true
    member.check?.()
  })
  useLayoutEffect(() => {
    if (!animate || previous) return
    return joinRoll(member)
  }, [animate, member, previous])
  const reveal = phase === 'wait' && released
  return (
    <div className={previous ? 'roll-layer roll-previous' : 'roll-layer'} inert={previous}>
      <PreloadArtwork.Provider value={preload}>
        <Ready.Provider value={notify}>{children}</Ready.Provider>
      </PreloadArtwork.Provider>
      {!previous && phase !== 'done' && (
        <span aria-hidden="true" className="roll-overlay">
          <span
            className="locked-card-wipe"
            data-phase={reveal ? 'reveal' : phase}
            onAnimationEnd={() => {
              if (reveal) setPhase('done')
              else {
                onCovered()
                setPhase('wait')
                member.covered = true
                member.check?.()
              }
            }}
          />
        </span>
      )}
    </div>
  )
}

// Keep the previous React subtree mounted (including its artwork URL) until covered.
export default function RollSlot({
  roll,
  children,
  initialContent,
}: {
  roll?: string
  children: ReactNode
  initialContent?: ReactNode
}) {
  const [current, setCurrent] = useState({
    roll,
    children,
    initialPhase: (initialContent != null ? 'fill' : 'done') as Phase,
  })
  const [previous, setPrevious] = useState<typeof current | null>(() =>
    initialContent == null
      ? null
      : { roll: undefined, children: initialContent, initialPhase: 'done' },
  )
  if (current.roll !== roll) {
    setPrevious(roll ? current : null)
    setCurrent({ roll, children, initialPhase: roll ? 'fill' : 'done' })
  } else if (current.children !== children) setCurrent({ ...current, children })
  return (
    <div className="roll-slot">
      {previous && (
        <RollLayer key={previous.roll ?? 'empty'} previous initialPhase="done" onCovered={() => {}}>
          {previous.children}
        </RollLayer>
      )}
      <RollLayer
        key={roll ?? 'empty'}
        previous={false}
        initialPhase={current.initialPhase}
        onCovered={() => setPrevious(null)}
      >
        {children}
      </RollLayer>
    </div>
  )
}
