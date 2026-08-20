import type { FieldType } from '../../../forms/types'

export const QUICK_CHANGE_TYPES: Array<{ value: FieldType; label: string }> = [
  { value: 'TEXT', label: 'Réponse courte' },
  { value: 'TEXTAREA', label: 'Réponse longue' },
  { value: 'EMAIL', label: 'E-mail' },
  { value: 'PHONE', label: 'Numéro de téléphone' },
  { value: 'PASSWORD', label: 'Mot de passe' },
  { value: 'URL', label: 'Entrée URL' },
  { value: 'COLOR', label: 'Sélecteur de couleurs' },
  { value: 'NUMBER', label: 'Nombre' },
  { value: 'DATE', label: 'Date' },
]

export function fieldTypeDisplayName(type: FieldType | undefined): string {
  if (!type) return 'Champ'
  if (type === 'ADDRESS') return 'Adresse'
  if (type === 'CAPTCHA') return 'Captcha'
  if (type === 'LOCATION') return 'Coordonnées de localisation'
  if (type === 'VOICE') return 'Enregistrement vocal'
  if (type === 'SINGLE_CHOICE') return 'Choix multiple'
  if (type === 'MULTIPLE_CHOICE') return 'Cases à cocher'
  if (type === 'DROPDOWN') return 'Dérouler'
  if (type === 'MULTISELECT') return 'Sélection multiple'
  if (type === 'SWITCH') return 'Changer'
  if (type === 'CHECKBOX') return 'Case à cocher'
  if (type === 'CHOICE_MATRIX') return 'Matrice de choix'
  if (type === 'DATE') return 'Sélecteur de date'
  if (type === 'DATE_TIME') return "Sélecteur de date et d'heure"
  if (type === 'TIME') return "Sélecteur d'heure"
  if (type === 'DATE_RANGE') return 'Période couverte'
  if (type === 'PICTURE_CHOICE') return "Choix d'image"
  if (type === 'EMAIL') return 'Saisie par e-mail'
  if (type === 'PHONE') return 'Numéro de téléphone'
  if (type === 'URL') return 'Entrée URL'
  if (type === 'COLOR') return 'Sélecteur de couleurs'
  if (type === 'PASSWORD') return 'Mot de passe'
  if (type === 'FILE') return 'Téléchargeur de fichiers'
  if (type === 'SIGNATURE') return 'Signature'
  if (type === 'RANKING') return 'Classement'
  if (type === 'RATING') return 'Évaluation par étoiles'
  if (type === 'SLIDER') return 'Curseur'
  if (type === 'OPINION_SCALE') return "Échelle d'opinion"
  if (type === 'SUBMISSION_PICKER') return 'Sélecteur de soumissions'
  if (type === 'SUBFORM') return 'Sous-formulaire'
  if (type === 'TABLE') return 'Tableau'
  if (type === 'TEXTAREA') return 'Réponse longue'
  if (type === 'RICH_TEXT') return 'Texte enrichi'
  if (type === 'NUMBER') return 'Nombre'
  if (type === 'CURRENCY') return 'Devise'
  if (type === 'SECTION_COLLAPSE') return 'Effondrement de la section'
  if (type === 'TEXT') return 'Réponse courte'
  return QUICK_CHANGE_TYPES.find((item) => item.value === type)?.label ?? type.replaceAll('_', ' ')
}

/**
 * Champs similaires Fillout (grille ⇄) — ids du catalogue formulaire.
 */
export const SIMILAR_FIELD_CATALOG_IDS: Partial<Record<FieldType, string[]>> = {
  TEXT: ['long_text', 'email', 'password', 'phone', 'url', 'color'],
  TEXTAREA: ['short_text', 'rich_text'],
  RICH_TEXT: ['long_text'],
  NUMBER: ['star_rating', 'currency', 'slider', 'opinion'],
  CURRENCY: ['number', 'slider', 'star_rating', 'opinion'],
  EMAIL: ['short_text'],
  PHONE: ['short_text'],
  URL: ['short_text', 'email'],
  COLOR: ['short_text'],
  PASSWORD: ['short_text'],
  FILE: ['signature'],
  SIGNATURE: ['file'],
  RANKING: ['checkboxes', 'multiselect'],
  RATING: ['number', 'slider', 'opinion', 'currency'],
  SLIDER: ['star_rating', 'number', 'opinion', 'currency'],
  OPINION_SCALE: ['number', 'slider', 'star_rating', 'currency', 'multiple_choice'],
  SINGLE_CHOICE: ['dropdown', 'picture_choice'],
  DROPDOWN: ['multiple_choice', 'picture_choice'],
  PICTURE_CHOICE: ['dropdown', 'multiple_choice'],
  MULTISELECT: ['checkboxes', 'ranking'],
  SWITCH: ['checkbox'],
  CHECKBOX: ['switch'],
  MULTIPLE_CHOICE: ['multiselect', 'ranking'],
  CHOICE_MATRIX: [
    'multiple_choice',
    'checkboxes',
    'dropdown',
    'picture_choice',
    'multiselect',
    'checkbox',
  ],
  DATE: ['datetime'],
  DATE_TIME: ['date'],
  DATE_RANGE: ['date', 'datetime', 'time'],
  SECTION_COLLAPSE: ['divider', 'banner'],
}
