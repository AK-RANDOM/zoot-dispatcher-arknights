import { useRef, useState } from 'react'
import { ISOpeningSquadHistoryRecorder } from './isStarterHistory'
import { saveSquadHistoryEntry } from '../../../persistence/rendererPersistence'

import { type Operator } from '../../../../../shared/operators/operator'

export default function useISStarterRoster() {
  const [selected, setSelected] = useState<(Operator | null)[]>([null, null, null])
  const [keptSlots, setKeptSlots] = useState([false, false, false])
  const [keptSquad, setKeptSquad] = useState(false)
  const [keptVouchers, setKeptVouchers] = useState(false)
  const [revision, setRevision] = useState([0, 0, 0])
  const [generatedAt, setGeneratedAt] = useState<Date | null>(null)
  const history = useRef<ISOpeningSquadHistoryRecorder | null>(null)
  if (!history.current) history.current = new ISOpeningSquadHistoryRecorder(saveSquadHistoryEntry)
  const [picker, setPicker] = useState<{
    kind: 'class' | 'operator'
    slot: number
  } | null>(null)
  return {
    generatedAt,
    history,
    keptSlots,
    keptSquad,
    keptVouchers,
    picker,
    revision,
    selected,
    setGeneratedAt,
    setKeptSlots,
    setKeptSquad,
    setKeptVouchers,
    setPicker,
    setRevision,
    setSelected,
  }
}
