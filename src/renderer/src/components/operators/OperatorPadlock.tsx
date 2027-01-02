import './OperatorPadlock.css'

const icon = new URL('../../assets/draft/locked-slot-icon.png', import.meta.url).href

export default function OperatorPadlock({ constrained = false }: { constrained?: boolean }) {
  const label = constrained ? 'Locked by slot constraint' : 'Kept'
  return (
    <span className="operator-padlock" title={label}>
      <img src={icon} alt={label} />
    </span>
  )
}
