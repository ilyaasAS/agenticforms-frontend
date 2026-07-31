/** Migration : nettoie l’ancienne clé JWT localStorage (cookie HttpOnly AF_ACCESS). */
const LEGACY_TOKEN_KEY = 'agenticform_token'

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY)
    sessionStorage.removeItem(LEGACY_TOKEN_KEY)
  } catch {
    // ignore
  }
}
