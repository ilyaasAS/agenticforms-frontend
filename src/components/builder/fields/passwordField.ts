export const DEFAULT_PASSWORD_LABEL = 'Saisissez le mot de passe'
export const DEFAULT_PASSWORD_ERROR = 'Veuillez saisir un mot de passe valide.'

/** Masque un mot de passe pour l’aperçu canvas (• × longueur). */
export function maskPasswordPreview(raw: string | null | undefined): string {
  const text = raw?.trim() ?? ''
  if (!text) return ''
  return '•'.repeat(Math.min(text.length, 24))
}
