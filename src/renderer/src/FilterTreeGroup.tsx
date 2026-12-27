import { useEffect, useRef, useState, type ReactNode } from 'react'

export function TriStateCheckbox({
  label,
  checked,
  indeterminate = false,
  onChange,
}: {
  label: ReactNode
  checked: boolean
  indeterminate?: boolean
  onChange: (checked: boolean) => void
}): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate
  }, [indeterminate])
  return (
    <label className="source-check">
      <input
        ref={inputRef}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  )
}

export function TreeGroup({
  label,
  selections,
  search = '',
  hidden = false,
  onChange,
  children,
}: {
  label: string
  selections: boolean[]
  search?: string
  hidden?: boolean
  onChange: (checked: boolean) => void
  children: ReactNode
}): React.JSX.Element | null {
  const [expanded, setExpanded] = useState(false)
  const [collapsedQuery, setCollapsedQuery] = useState('')
  useEffect(() => setCollapsedQuery(''), [search])
  const open = search ? collapsedQuery !== search : expanded
  if (hidden) return null
  const selected = selections.filter(Boolean).length
  const total = selections.length
  return (
    <div className="source-tree-group">
      <div className="source-tree-heading">
        <button
          type="button"
          className="tree-toggle"
          aria-label={`${open ? 'Collapse' : 'Expand'} ${label}`}
          aria-expanded={open}
          onClick={() => {
            if (search) setCollapsedQuery(open ? search : '')
            else setExpanded(!expanded)
          }}
        >
          {open ? '▾' : '▸'}
        </button>
        {search ? (
          <strong>{label}</strong>
        ) : (
          <TriStateCheckbox
            label={<strong>{label}</strong>}
            checked={total > 0 && selected === total}
            indeterminate={selected > 0 && selected < total}
            onChange={onChange}
          />
        )}
        <span className="source-selection-count">
          {selected} / {total}
        </span>
      </div>
      {open && <div className="source-tree-children">{children}</div>}
    </div>
  )
}
