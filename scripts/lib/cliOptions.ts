import { resolve } from 'node:path'

/** Read value options without consuming adjacent flags. Preserve first-occurrence semantics. */
export function cliOptions(args: readonly string[]) {
  function option(name: string, fallback: string): string
  function option(name: string): string | undefined
  function option(name: string, fallback?: string): string | undefined {
    const index = args.indexOf(name)
    if (index < 0) return fallback
    const value = args[index + 1]
    if (!value || value.startsWith('--')) throw new Error(name + ' needs a value')
    return value
  }
  function requiredPath(name: string): string {
    const value = option(name)
    if (!value) throw new Error(name + ' needs a path')
    return resolve(value)
  }
  return { option, requiredPath }
}
