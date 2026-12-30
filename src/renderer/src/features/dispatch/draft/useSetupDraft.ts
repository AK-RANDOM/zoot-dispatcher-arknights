import { useState, type Dispatch, type SetStateAction } from 'react'

// Hold changes to related fields together, including edits to saved lists.
// Outside the editor, gameplay actions update the live state as usual.
export function useSetupDraft<T extends object>(current: T) {
  const [draft, setDraft] = useState<T | null>(null)
  const [notice, setNotice] = useState('')
  function field<K extends keyof T>(
    key: K,
    commit: Dispatch<SetStateAction<T[K]>>,
  ): [T[K], Dispatch<SetStateAction<T[K]>>] {
    if (!draft) return [current[key], commit]
    return [
      draft[key],
      (update) =>
        setDraft((previous) => {
          if (!previous) return null
          const value =
            typeof update === 'function' ? (update as (value: T[K]) => T[K])(previous[key]) : update
          return { ...previous, [key]: value }
        }),
    ]
  }
  return {
    draft,
    field,
    notice,
    setNotice,
    onOpen: () => {
      setNotice('')
      setDraft(current)
    },
    onCancel: () => setDraft(null),
  }
}
