import type { AuthUser } from './types'

export function formatRoleLabel(role?: string | null): string {
  if (role === 'ROLE_ADMIN') return 'Administrateur'
  if (role === 'ROLE_USER') return 'Utilisateur'
  return role?.replace(/^ROLE_/, '') || 'Utilisateur'
}

function capitalize(value: string): string {
  if (!value) return ''
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** Prénom / nom depuis fullName Google, sinon dérivés de l'email. */
export function displayNameFromUser(user: AuthUser | null | undefined): {
  firstName: string
  lastName: string
  greetingName: string
} {
  if (!user) {
    return { firstName: '', lastName: '', greetingName: '' }
  }

  const fullName = user.fullName?.trim()
  if (fullName) {
    const parts = fullName.split(/\s+/).filter(Boolean)
    const firstName = parts[0] ?? ''
    const lastName = parts.slice(1).join(' ')
    return { firstName, lastName, greetingName: firstName || fullName }
  }

  const local = (user.email.split('@')[0] ?? '').trim()
  const segments = local.split(/[._-]+/).filter(Boolean)
  const firstName = capitalize(segments[0] ?? local)
  const lastName = segments.slice(1).map(capitalize).join(' ')
  return { firstName, lastName, greetingName: firstName }
}
