import { memo } from 'react'
import PoolSortControls from '../../../components/pool/PoolSortControls'
import CurateOperatorList from '../../operators/curate/CurateOperatorList'

type Props = Pick<
  ReturnType<typeof import('./useStandardSession').default>,
  | 'availableChainOperators'
  | 'chain'
  | 'chainOperatorGroups'
  | 'chainPoolGroup'
  | 'chainPoolSize'
  | 'chainPoolSort'
  | 'chainPoolView'
  | 'importedAccount'
  | 'setChainPoolGroup'
  | 'setChainPoolSort'
  | 'setChainPoolView'
  | 'showingExhausted'
>
export default memo(function ChainPoolPanel({
  availableChainOperators,
  chain,
  chainOperatorGroups,
  chainPoolGroup,
  chainPoolSize,
  chainPoolSort,
  chainPoolView,
  importedAccount,
  setChainPoolGroup,
  setChainPoolSort,
  setChainPoolView,
  showingExhausted,
}: Props): React.JSX.Element {
  return (
    <section className="chain-history" aria-label="Chain history">
      <div className="chain-pool-toolbar">
        <div
          className="draft-status-main chain-pool-views"
          role="group"
          aria-label="Operator Pool view"
        >
          <div className="draft-status-item">
            <span>Pool</span>
            <strong>{chainPoolSize}</strong>
          </div>
          <button
            type="button"
            className="draft-status-item"
            aria-pressed={chainPoolView === 'exhausted'}
            onClick={() => setChainPoolView('exhausted')}
          >
            <span>Exhausted</span>
            <strong>{chain?.exhausted.length ?? 0}</strong>
          </button>
          <button
            type="button"
            className="draft-status-item"
            aria-pressed={chainPoolView === 'available'}
            onClick={() => setChainPoolView('available')}
          >
            <span>Available</span>
            <strong>{availableChainOperators.length}</strong>
          </button>
        </div>
        <div className="chain-pool-sort">
          <PoolSortControls
            hasAccount={Boolean(importedAccount)}
            operatorSort={chainPoolSort}
            groupBy={chainPoolGroup}
            onSortChange={setChainPoolSort}
            onGroupChange={setChainPoolGroup}
          />
        </div>
      </div>

      <CurateOperatorList
        key={chainPoolView}
        label={showingExhausted ? 'Exhausted operators' : 'Available operators'}
        groups={chainOperatorGroups.map(([label, operators]) => ({
          label: chainPoolGroup === 'none' ? undefined : label,
          rarity: chainPoolGroup === 'rarity' ? operators[0].rarity : undefined,
          operators,
        }))}
        empty={showingExhausted ? 'No exhausted operators yet.' : 'No operators available to draw.'}
        hint={
          showingExhausted
            ? undefined
            : 'Slot requirements and squad composition rules still apply.'
        }
      />
    </section>
  )
})
