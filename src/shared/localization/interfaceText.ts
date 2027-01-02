import ui from './data/ui.json'

type Key = keyof typeof ui.en.messages
type Locale = { language: string; messages: Partial<Record<Key, string>> }
const locales: Record<string, Locale> = ui
export const interfaceLanguages = Object.entries(locales).map(([id, entry]) => ({
  id,
  label: entry.language,
}))

export function interfaceLocale(value: unknown): string {
  return typeof value === 'string' && Object.hasOwn(locales, value) ? value : 'en'
}

export function translator(locale: string) {
  const messages = locales[interfaceLocale(locale)].messages
  return (key: Key, values: Record<string, string | number> = {}) => {
    const message = messages[key] || ui.en.messages[key]
    return message.replace(/{(\w+)}/g, (token, name: string) =>
      Object.hasOwn(values, name) ? String(values[name]) : token,
    )
  }
}
