import type { ImportedArknightsAccount } from '../../../../shared/account/arknightsAccount'

// Keep contact information out of shared snapshots and exported preferences.
const key = 'arknights-randomizer:account-email:v1'
type AccountIdentity = Pick<ImportedArknightsAccount, 'server' | 'uid' | 'fetchedAt'>

export function rememberAccountEmail(
  { server, uid, fetchedAt }: AccountIdentity,
  email: string,
): void {
  try {
    localStorage.setItem(key, JSON.stringify({ server, uid, fetchedAt, email: email.trim() }))
  } catch {
    // A storage restriction must not turn a successful sync into a failure.
  }
}

export function accountEmailFor({ server, uid, fetchedAt }: AccountIdentity): string {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    return saved?.server === server &&
      saved.uid === uid &&
      saved.fetchedAt === fetchedAt &&
      typeof saved.email === 'string'
      ? saved.email
      : ''
  } catch {
    return ''
  }
}

export function forgetAccountEmail(): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Unlinking the account must still succeed if local storage is unavailable.
  }
}
