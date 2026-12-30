import DispatchSetupPanel from '../../../components/dispatch/DispatchSetupPanel'

import ClearSquadButton from '../../../components/dispatch/ClearSquadButton'

import {
  randomizeISOpening,
  isThemeAvatarUrl,
  IS_OPENING_STRATEGIES,
  isOpeningDifficultyLabel,
  isOpeningDifficultyLevels,
  isSquadArtUrl,
  isVoucherSetArtUrl,
  type ISOpeningStrategy,
} from '../../../../../shared/is-starter/isStarter'

import EventSelectorDropdown from '../../../components/common/EventSelectorDropdown'
import SquadShareButton from '../../../components/sharing/SquadShareButton'
import { hopeIcon, strategyDescriptions } from './ISStarterSupport'

type Props = Pick<
  ReturnType<typeof import('./useISStarterSession').default>,
  | 'applySetup'
  | 'canRandomizeAll'
  | 'clearOpening'
  | 'costs'
  | 'current'
  | 'difficultyLevel'
  | 'generatedAt'
  | 'hopeInput'
  | 'keptOperatorIds'
  | 'keptSquad'
  | 'keptVouchers'
  | 'leader'
  | 'openSetup'
  | 'pending'
  | 'pendingHope'
  | 'randomVouchers'
  | 'reportError'
  | 'selectedStrategy'
  | 'setHopeInput'
  | 'setPending'
  | 'setSetupError'
  | 'setSquadId'
  | 'setVoucherSetId'
  | 'setupError'
  | 'showResult'
  | 'squad'
  | 'startingHope'
  | 'strategy'
  | 'strategyHelpId'
  | 'theme'
  | 'themeId'
  | 'themes'
  | 'upscaleHelpId'
  | 'upscaleZeroHope'
  | 'voucher'
  | 'voucherChoices'
  | 'voucherSetId'
> & {
  alterExclusivity: Parameters<
    typeof import('./useISStarterSession').default
  >[0]['alterExclusivity']
  metadataRegion: Parameters<typeof import('./useISStarterSession').default>[0]['metadataRegion']
  onMessage: Parameters<typeof import('./useISStarterSession').default>[0]['onMessage']
  operators: Parameters<typeof import('./useISStarterSession').default>[0]['operators']
}
export default function ISStarterSetupPanel({
  alterExclusivity,
  applySetup,
  canRandomizeAll,
  clearOpening,
  costs,
  current,
  difficultyLevel,
  generatedAt,
  hopeInput,
  keptOperatorIds,
  keptSquad,
  keptVouchers,
  leader,
  metadataRegion,
  onMessage,
  openSetup,
  operators,
  pending,
  pendingHope,
  randomVouchers,
  reportError,
  selectedStrategy,
  setHopeInput,
  setPending,
  setSetupError,
  setSquadId,
  setVoucherSetId,
  setupError,
  showResult,
  squad,
  startingHope,
  strategy,
  strategyHelpId,
  theme,
  themeId,
  themes,
  upscaleHelpId,
  upscaleZeroHope,
  voucher,
  voucherChoices,
  voucherSetId,
}: Props): React.JSX.Element {
  return (
    <DispatchSetupPanel
      mode="is-opening"
      setup={{
        onOpen: openSetup,
        onApply: applySetup,
        onCancel: openSetup,
        error: setupError,
      }}
      summary={{
        heading: `IS${theme.number}: ${theme.name}`,
        detail: `${isOpeningDifficultyLabel(themeId, difficultyLevel)} · ${selectedStrategy.name} · Starting Hope: ${startingHope}${upscaleZeroHope ? ' · Upscale on' : ''}`,
      }}
      actions={
        <div className="mode-primary-actions is-opening__toolbar-actions">
          <button
            type="button"
            className="randomize-button"
            disabled={!canRandomizeAll}
            onClick={() => {
              try {
                const next = randomizeISOpening({
                  operators,
                  themeId,
                  region: metadataRegion,
                  startingHope,
                  difficultyLevel,
                  strategy,
                  upscaleZeroHope,
                  alterExclusivity,
                  keptSquadId: keptSquad ? squad.id : undefined,
                  keptVoucherSetId: keptVouchers ? voucherSetId : undefined,
                  voucherClasses: voucherChoices.filter((c) => c !== ''),
                  fixedOperatorIds: keptOperatorIds,
                })
                setSquadId(next.squadId)
                setVoucherSetId(next.voucherSetId)
                showResult(next.result, next.squadId, next.voucherSetId)
              } catch (error) {
                reportError('opening', error)
              }
            }}
          >
            Randomize All
          </button>
          <SquadShareButton
            result={
              generatedAt && current.every(Boolean)
                ? {
                    mode: 'IS Opening',
                    generatedAt,
                    members: current,
                    opening: {
                      theme: `IS${theme.number}: ${theme.name}`,
                      squad: squad.name,
                      squadIconUrl: isSquadArtUrl(squad),
                      display: { theme, squad, voucher, costs },
                      voucherSet: voucher.name,
                      voucherSetIconUrl: isVoucherSetArtUrl(voucherSetId),
                      startingHope,
                    },
                  }
                : null
            }
          />
        </div>
      }
      secondaryActions={
        <ClearSquadButton
          label="Clear IS Starter"
          disabled={
            !current.some(Boolean) &&
            randomVouchers &&
            !voucherChoices.some(Boolean) &&
            squad.id === leader.id &&
            !keptSquad &&
            !keptVouchers
          }
          onClick={() => {
            clearOpening()
            onMessage('IS Starter cleared.')
          }}
        />
      }
    >
      <div className="preset-toolbar">
        <div className="preset-select is-opening__theme">
          <span>Theme</span>
          <EventSelectorDropdown
            label="Theme"
            showLabel={false}
            value={pending.themeId}
            options={themes.map((value) => ({
              id: value.id,
              name: `IS${value.number}: ${value.name}`,
              representative: null,
              imageUrl: isThemeAvatarUrl(value),
              isTheme: true,
              imageKind: 'avatar',
            }))}
            onChange={(id) => {
              setPending({
                ...pending,
                themeId: id,
                difficultyLevel: id === themeId ? difficultyLevel : 0,
              })
              setSetupError('')
              return true
            }}
          />
        </div>
      </div>
      <div className="preset-toolbar">
        <label className="preset-select is-opening__difficulty">
          <span>Difficulty</span>
          <select
            aria-label="Difficulty Level"
            value={pending.difficultyLevel}
            onChange={(event) => {
              setPending({
                ...pending,
                difficultyLevel: Number(event.target.value),
              })
              setSetupError('')
            }}
          >
            {isOpeningDifficultyLevels(pending.themeId).map((level) => (
              <option key={level} value={level}>
                {isOpeningDifficultyLabel(pending.themeId, level)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="is-opening__hope-summary" role="group" aria-label="Opening Hope">
        <div className="is-opening__hope-control" role="group" aria-label="Starting Hope">
          <span>
            <img className="is-opening__hope-icon" src={hopeIcon} alt="" />
            Starting Hope
          </span>
          <div className="is-opening__hope-stepper">
            <button
              className="secondary-button"
              type="button"
              aria-label="Decrease starting Hope"
              disabled={pendingHope <= 4}
              onClick={() => {
                setHopeInput(String(pendingHope - 1))
                setSetupError('')
              }}
            >
              −
            </button>
            <input
              type="number"
              aria-label="Starting Hope value"
              min={4}
              max={12}
              step={1}
              value={hopeInput}
              onChange={(event) => {
                setHopeInput(event.target.value)
                setSetupError('')
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur()
              }}
            />
            <button
              className="secondary-button"
              type="button"
              aria-label="Increase starting Hope"
              disabled={pendingHope >= 12}
              onClick={() => {
                setHopeInput(String(pendingHope + 1))
                setSetupError('')
              }}
            >
              +
            </button>
          </div>
        </div>
        <div>
          <label className="dispatch-setup__checkbox">
            <input
              type="checkbox"
              aria-describedby={upscaleHelpId}
              checked={pending.upscaleZeroHope}
              onChange={(event) =>
                setPending({
                  ...pending,
                  upscaleZeroHope: event.target.checked,
                })
              }
            />
            <span>Upscale 0 Hope options</span>
          </label>
          <p id={upscaleHelpId}>
            When a random pick costs 0 Hope, favor higher-rarity eligible operators who also cost 0
            Hope.
          </p>
        </div>
      </div>
      <section className="is-opening__generation-options" aria-label="Generation options">
        <div className="preset-toolbar">
          <label className="preset-select is-opening__strategy">
            <span>Strategy</span>
            <select
              aria-describedby={strategyHelpId}
              value={pending.strategy}
              onChange={(event) =>
                setPending({
                  ...pending,
                  strategy: event.target.value as ISOpeningStrategy,
                })
              }
            >
              {IS_OPENING_STRATEGIES.map((value) => (
                <option key={value.id} value={value.id}>
                  {value.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p id={strategyHelpId}>{strategyDescriptions[pending.strategy]}</p>
      </section>
    </DispatchSetupPanel>
  )
}
