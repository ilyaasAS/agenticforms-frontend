import {
  parseVisibilityLogic,
  type HideMode,
  type VisibilityGroup,
} from '../../../forms/visibilityLogic'

/** Configuration de la page Révision (Fillout-like). */
export type ReviewButtonAlignment = 'left' | 'center' | 'right' | 'stretch'

export type ReviewConfig = {
  /** Afficher les liens « Modifier ». */
  showEditButtons: boolean
  /** Inclure les champs masqués par la visibilité. */
  showHiddenFields: boolean
  /**
   * IDs des champs à afficher.
   * null = tous les champs collectés (pages formulaire).
   */
  visibleFieldIds: number[] | null
  /** Libellé du bouton d’envoi. */
  submitButtonText: string
  /** Alignement du bloc bouton. */
  submitButtonAlign: ReviewButtonAlignment
  /** Couleur de fond du bouton (null = couleur thème). */
  submitButtonBg: string | null
  /** Afficher le lien « Passer » sous le bouton. */
  showSkipButton: boolean
  /** Libellé du lien Passer. */
  skipButtonText: string
  /** Liste Revoir : toujours masquée. */
  summaryHideAlways: boolean
  /** Liste Revoir : show_when | hide_when. */
  summaryHideMode: HideMode
  /** Liste Revoir : conditions de visibilité. */
  summaryVisibilityLogic: VisibilityGroup | null
  /** Bouton : conditions de désactivation. */
  buttonDisableLogic: VisibilityGroup | null
  /** Bouton : show_when | hide_when. */
  buttonHideMode: HideMode
  /** Bouton : conditions de visibilité. */
  buttonVisibilityLogic: VisibilityGroup | null
}

export const DEFAULT_REVIEW_CONFIG: ReviewConfig = {
  showEditButtons: true,
  showHiddenFields: false,
  visibleFieldIds: null,
  submitButtonText: 'Soumettre',
  submitButtonAlign: 'right',
  submitButtonBg: null,
  showSkipButton: false,
  skipButtonText: 'Passer',
  summaryHideAlways: false,
  summaryHideMode: 'show_when',
  summaryVisibilityLogic: null,
  buttonDisableLogic: null,
  buttonHideMode: 'show_when',
  buttonVisibilityLogic: null,
}

function parseAlign(raw: unknown): ReviewButtonAlignment {
  if (raw === 'left' || raw === 'center' || raw === 'right' || raw === 'stretch') return raw
  return DEFAULT_REVIEW_CONFIG.submitButtonAlign
}

function parseHideMode(raw: unknown): HideMode {
  return raw === 'hide_when' ? 'hide_when' : 'show_when'
}

export function normalizeReviewConfig(raw: unknown): ReviewConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_REVIEW_CONFIG }
  const obj = raw as Record<string, unknown>
  const visible =
    Array.isArray(obj.visibleFieldIds)
      ? obj.visibleFieldIds
          .map((id) => Number(id))
          .filter((id) => Number.isFinite(id) && id > 0)
      : null
  const bg =
    typeof obj.submitButtonBg === 'string' && obj.submitButtonBg.trim()
      ? obj.submitButtonBg.trim()
      : null
  return {
    showEditButtons: obj.showEditButtons !== false,
    showHiddenFields: obj.showHiddenFields === true,
    visibleFieldIds: visible,
    submitButtonText:
      typeof obj.submitButtonText === 'string' && obj.submitButtonText.trim()
        ? obj.submitButtonText.trim()
        : DEFAULT_REVIEW_CONFIG.submitButtonText,
    submitButtonAlign: parseAlign(obj.submitButtonAlign),
    submitButtonBg: bg,
    showSkipButton: obj.showSkipButton === true,
    skipButtonText:
      typeof obj.skipButtonText === 'string' && obj.skipButtonText.trim()
        ? obj.skipButtonText.trim()
        : DEFAULT_REVIEW_CONFIG.skipButtonText,
    summaryHideAlways: obj.summaryHideAlways === true,
    summaryHideMode: parseHideMode(obj.summaryHideMode),
    summaryVisibilityLogic: parseVisibilityLogic(obj.summaryVisibilityLogic),
    buttonDisableLogic: parseVisibilityLogic(obj.buttonDisableLogic),
    buttonHideMode: parseHideMode(obj.buttonHideMode),
    buttonVisibilityLogic: parseVisibilityLogic(obj.buttonVisibilityLogic),
  }
}

/** Contraste simple pour le texte du bouton. */
export function reviewButtonTextColor(bg: string | null | undefined, fallback: string): string {
  if (!bg?.trim()) return fallback
  const hex = bg.trim().replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return fallback
  const r = Number.parseInt(hex.slice(0, 2), 16)
  const g = Number.parseInt(hex.slice(2, 4), 16)
  const b = Number.parseInt(hex.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.6 ? '#0f172a' : '#ffffff'
}

export type ReviewRowKind = 'field' | 'scheduling'

export type ReviewRow = {
  kind: ReviewRowKind
  /** Champ formulaire, ou id technique du créneau s’il existe (stockage). */
  fieldId: number | null
  label: string
  value: string
  unanswered: boolean
  /** Page source (formulaire ou planification) pour « Modifier ». */
  sourcePageId: string | null
}

export function formatReviewValue(raw: string | null | undefined): {
  value: string
  unanswered: boolean
} {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) {
    return { value: 'Sans réponse', unanswered: true }
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (typeof parsed.label === 'string') {
        return { value: parsed.label, unanswered: false }
      }
    } catch {
      /* JSON invalide — on garde la valeur brute */
    }
  }
  return { value: trimmed, unanswered: false }
}
