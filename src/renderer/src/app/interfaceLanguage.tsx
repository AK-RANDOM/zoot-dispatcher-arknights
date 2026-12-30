import { createContext, useContext, useState, useEffect, useMemo, type ReactNode } from 'react'
import { interfaceLocale, translator } from '../../../shared/localization/interfaceText'
import {
  readRendererPersistence,
  updateNormalizedSections,
} from '../persistence/rendererPersistenceStorage'

const Language = createContext({
  locale: 'en',
  t: translator('en'),
  change: (() => {}) as (value: string) => void,
})
export const useInterfaceLanguage = () => useContext(Language)

export function InterfaceLanguage({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(() => readRendererPersistence().interfaceLocale)
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  const value = useMemo(
    () => ({
      locale,
      t: translator(locale),
      change(value: string) {
        const next = interfaceLocale(value)
        updateNormalizedSections(() => ({ interfaceLocale: next }))
        setLocale(next)
      },
    }),
    [locale],
  )
  return <Language.Provider value={value}>{children}</Language.Provider>
}
