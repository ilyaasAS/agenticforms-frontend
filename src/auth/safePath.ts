/** Empêche les open redirects : uniquement chemin relatif interne. */
export function safeInternalPath(candidate: string | null | undefined, fallback = '/dashboard'): string {
  if (!candidate) {
    return fallback
  }
  const path = candidate.trim()
  if (!path.startsWith('/')) {
    return fallback
  }
  if (path.startsWith('//') || path.startsWith('/\\')) {
    return fallback
  }
  if (path.includes('://')) {
    return fallback
  }
  return path
}
