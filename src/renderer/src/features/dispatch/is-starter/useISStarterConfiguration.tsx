import { useId, useState } from 'react'

import { type OperatorClass } from '../../../../../shared/operators/operator'
import {
  isOpeningThemesForRegion,
  IS_RANDOM_VOUCHER_SET_ID,
  IS_OPENING_STRATEGIES,
  type ISOpeningStrategy,
} from '../../../../../shared/is-starter/isStarter'

type Dependencies = {
  metadataRegion: import('../../../../../shared/operators/operator').ReleaseServer
}
export default function useISStarterConfiguration({ metadataRegion }: Dependencies) {
  const themes = isOpeningThemesForRegion(metadataRegion)
  const [themeId, setThemeId] = useState(
    () => themes.find((value) => value.number === 7)?.id ?? themes[0].id,
  )
  const theme = themes.find((value) => value.id === themeId)!
  const leader = theme.squads.find((value) => value.name === 'Leader Squad') ?? theme.squads[0]
  const [squadId, setSquadId] = useState(leader.id)
  const [voucherSetId, setVoucherSetId] = useState(IS_RANDOM_VOUCHER_SET_ID)
  const [voucherChoices, setVoucherChoices] = useState<(OperatorClass | '')[]>(['', '', ''])
  const [strategy, setStrategy] = useState<ISOpeningStrategy>('exhaust-hope')
  const strategyHelpId = useId()
  const upscaleHelpId = useId()
  const selectedStrategy = IS_OPENING_STRATEGIES.find((value) => value.id === strategy)!
  const [startingHope, setStartingHope] = useState(6)
  const [hopeInput, setHopeInput] = useState('6')
  const [upscaleZeroHope, setUpscaleZeroHope] = useState(true)
  const [difficultyLevel, setDifficultyLevel] = useState(0)
  return {
    difficultyLevel,
    hopeInput,
    leader,
    selectedStrategy,
    setDifficultyLevel,
    setHopeInput,
    setSquadId,
    setStartingHope,
    setStrategy,
    setThemeId,
    setUpscaleZeroHope,
    setVoucherChoices,
    setVoucherSetId,
    squadId,
    startingHope,
    strategy,
    strategyHelpId,
    theme,
    themeId,
    themes,
    upscaleHelpId,
    upscaleZeroHope,
    voucherChoices,
    voucherSetId,
  }
}
