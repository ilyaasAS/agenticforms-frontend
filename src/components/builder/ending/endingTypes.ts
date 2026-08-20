import type { LucideIcon } from 'lucide-react'
import {
  BarChart2,
  Bell,
  Calendar,
  Check,
  Clapperboard,
  Code,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Image,
  LayoutList,
  Link,
  Lock,
  Mail,
  Minus,
  RotateCcw,
  Share2,
} from 'lucide-react'

import { ensureHttpsRedirectUrl } from '../../../forms/navigateFormStep'
import type { VisibilityGroup } from '../../../forms/visibilityLogic'
import { parseVisibilityLogic } from '../../../forms/visibilityLogic'
import {
  createDefaultSocialLinks,
  parseIconStyle,
  parseSocialLinks,
  type EndingIconStyle,
  type EndingSocialLink,
} from './socialPlatforms'

export type { EndingIconStyle, EndingSocialLink } from './socialPlatforms'

export type EndingType = 'page' | 'new_form' | 'redirect'

/** Bloc éditable sur la page Merci (ordre catalogue / contenu). */
export type EndingBlockAlignment = 'left' | 'center' | 'right' | 'justify' | 'stretch'
export type EndingBlockLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'body'
export type EndingBorderStyle = 'solid' | 'dashed' | 'dotted'
export type EndingHideConditionMode = 'show_when' | 'hide_when'
/** Style d’alerte Fillout pour la bannière. */
export type EndingAlertType = 'info' | 'warning' | 'error' | 'success'

export type EndingBlock = {
  id: string
  /** Identifiant catalogue (`heading`, `paragraph`, …) ou `thanks` pour le bloc principal. */
  type: string
  label?: string
  text?: string
  /** Sous-texte (ex. description de bannière). */
  description?: string
  /** Boutons / CTA / liens. */
  url?: string
  /** Alignement texte, titres, boutons. */
  alignment?: EndingBlockAlignment
  /** Niveau typographique titres / textes. */
  level?: EndingBlockLevel
  /** Source d’image ou bannière. */
  src?: string
  /** Texte alternatif image. */
  alt?: string
  /** Code HTML / embed. */
  html?: string
  /** CSS personnalisé pour le bloc `html`. */
  css?: string
  /** Autorise scripts / iframes (page publiée uniquement). */
  allowScripts?: boolean
  /** Affiche le HTML dans une iframe (recommandé). */
  renderInIframe?: boolean
  /** Libellé spécifique du bouton. */
  buttonText?: string
  /** Couleur de fond du bouton (hex). */
  buttonColor?: string
  /** Ouvre le lien dans un nouvel onglet. */
  openInNewTab?: boolean
  /**
   * Bouton « Remplir à nouveau » : recommencer depuis une page choisie.
   * Si false / absent → depuis le début (couverture).
   */
  restartFromPage?: boolean
  /** Id de page cible si `restartFromPage` (couverture ou page formulaire). */
  restartPageId?: string
  /** Style de ligne pour séparateurs. */
  borderStyle?: EndingBorderStyle
  /** Type d’alerte pour `banner`. */
  alertType?: EndingAlertType
  /** Affiche le bloc sur une demi-largeur. */
  halfWidth?: boolean
  /** Hauteur max (px) pour vidéo / image. */
  maxHeight?: number
  /** Masque toujours le bloc (éditeur : aperçu grisé). */
  hideAlways?: boolean
  /** Mode d’affichage conditionnel. */
  hideConditionMode?: EndingHideConditionMode
  /** Règles d’affichage / masquage. */
  visibilityLogic?: VisibilityGroup | null
  /** Liens réseaux sociaux. */
  socialLinks?: EndingSocialLink[]
  /** Style d’icônes sociales : plein | contour | transparent. */
  iconStyle?: EndingIconStyle
}

export type EndingBlockOptions = {
  label?: string
  text?: string
  description?: string
  url?: string
  alignment?: EndingBlockAlignment
  level?: EndingBlockLevel
  src?: string
  alt?: string
  html?: string
  css?: string
  allowScripts?: boolean
  renderInIframe?: boolean
  buttonText?: string
  buttonColor?: string
  openInNewTab?: boolean
  restartFromPage?: boolean
  restartPageId?: string
  borderStyle?: EndingBorderStyle
  alertType?: EndingAlertType
  halfWidth?: boolean
  maxHeight?: number
  hideAlways?: boolean
  hideConditionMode?: EndingHideConditionMode
  visibilityLogic?: VisibilityGroup | null
  socialLinks?: EndingSocialLink[]
  iconStyle?: EndingIconStyle
}

export type EndingConfig = {
  type: EndingType
  confetti: boolean
  /** URL externe si type === 'redirect' */
  redirectUrl?: string
  /** Identifiant / titre formulaire cible si type === 'new_form' */
  targetFormId?: string
  /** Masque l’icône ✓ de validation. */
  hideIcon?: boolean
  /** Masque le CTA branding AgenticForms. */
  hideBranding?: boolean
  /** Masque le bloc principal Merci (titre / description / CTA). */
  hideMainBlock?: boolean
  /** Affiche le résumé de réservation (page planification). */
  showSchedulingDetails?: boolean
  /** Affiche le reçu / détails de paiement. */
  showPaymentDetails?: boolean
  /** Éléments additionnels (ordre d’affichage). */
  blocks?: EndingBlock[]
}

export const DEFAULT_ENDING_CONFIG: EndingConfig = {
  type: 'page',
  confetti: true,
  hideIcon: false,
  hideBranding: false,
  hideMainBlock: false,
  showSchedulingDetails: false,
  showPaymentDetails: false,
  blocks: [{ id: 'thanks-main', type: 'thanks', label: 'Merci' }],
}

/** Id stable du bloc principal Merci (chrome hover / settings / delete). */
export const ENDING_MAIN_BLOCK_ID = 'thanks-main'

/** Type catalogue / canvas du bloc principal Merci (réordonnable). */
export const ENDING_THANKS_BLOCK_TYPE = 'thanks'

export function createThanksBlock(): EndingBlock {
  return {
    id: ENDING_MAIN_BLOCK_ID,
    type: ENDING_THANKS_BLOCK_TYPE,
    label: 'Merci',
  }
}

export function isThanksBlock(block: EndingBlock): boolean {
  return block.type === ENDING_THANKS_BLOCK_TYPE || block.id === ENDING_MAIN_BLOCK_ID
}

export function createEndingBlock(type: string, options?: EndingBlockOptions): EndingBlock {
  const defaults = defaultFieldsForEndingType(type)
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    label: options?.label ?? defaults.label,
    text: options?.text ?? defaults.text,
    description: options?.description ?? defaults.description,
    url: options?.url ?? defaults.url,
    alignment: options?.alignment ?? defaults.alignment,
    level: options?.level ?? defaults.level,
    src: options?.src ?? defaults.src,
    alt: options?.alt ?? defaults.alt,
    html: options?.html ?? defaults.html,
    css: options?.css ?? defaults.css,
    allowScripts: options?.allowScripts ?? defaults.allowScripts,
    renderInIframe: options?.renderInIframe ?? defaults.renderInIframe,
    buttonText: options?.buttonText ?? defaults.buttonText,
    buttonColor: options?.buttonColor ?? defaults.buttonColor,
    openInNewTab: options?.openInNewTab ?? defaults.openInNewTab,
    restartFromPage: options?.restartFromPage ?? defaults.restartFromPage,
    restartPageId: options?.restartPageId ?? defaults.restartPageId,
    borderStyle: options?.borderStyle ?? defaults.borderStyle,
    alertType: options?.alertType ?? defaults.alertType,
    halfWidth: options?.halfWidth ?? defaults.halfWidth,
    maxHeight: options?.maxHeight ?? defaults.maxHeight,
    hideAlways: options?.hideAlways ?? defaults.hideAlways,
    hideConditionMode: options?.hideConditionMode ?? defaults.hideConditionMode,
    visibilityLogic: options?.visibilityLogic ?? defaults.visibilityLogic,
    socialLinks: options?.socialLinks ?? defaults.socialLinks,
    iconStyle: options?.iconStyle ?? defaults.iconStyle,
  }
}

/** Valeurs par défaut selon le type catalogue (V15). */
export function defaultFieldsForEndingType(type: string): EndingBlockOptions {
  switch (type) {
    case 'heading':
      return { label: 'Titre', text: '', alignment: 'center', level: 'h1' }
    case 'paragraph':
      return { label: 'Paragraphe', text: '', alignment: 'center', level: 'body' }
    case 'banner':
      return {
        label: 'Bannière',
        text: 'Titre de la bannière',
        description: 'Une description',
        alertType: 'info',
        alignment: 'left',
      }
    case 'divider':
      return { label: 'Séparateur', text: '', borderStyle: 'solid' }
    case 'url_button':
    case 'cta':
      return {
        label: 'Bouton URL',
        buttonText: 'Cliquer ici',
        text: 'Cliquer ici',
        url: 'https://',
        alignment: 'center',
        openInNewTab: false,
      }
    case 'send_response':
      return {
        label: 'Envoyer la réponse',
        buttonText: 'Envoyer la réponse',
        text: 'Envoyer la réponse',
        url: '',
        alignment: 'center',
      }
    case 'fill_again':
      return {
        label: 'Remplir à nouveau',
        buttonText: 'Remplir à nouveau',
        text: 'Remplir à nouveau',
        alignment: 'center',
        restartFromPage: false,
      }
    case 'html':
      return {
        label: 'HTML',
        html: '<p style="margin:0;text-align:center;font-style:italic;">« Texte d’exemple dans une zone HTML personnalisée »</p>',
        css: '',
        allowScripts: false,
        renderInIframe: true,
        alignment: 'center',
      }
    case 'image':
      return {
        label: 'Image',
        src: '',
        alt: '',
        alignment: 'center',
        maxHeight: 200,
        halfWidth: false,
      }
    case 'video':
      return {
        label: 'Vidéo',
        src: '',
        alt: 'Vidéo',
        alignment: 'center',
        maxHeight: 250,
      }
    case 'pdf_viewer':
      return {
        label: 'Lecteur de PDF',
        src: '',
        alt: '',
        alignment: 'center',
        maxHeight: 400,
      }
    case 'download_pdf':
      return {
        label: 'Télécharger le PDF',
        buttonText: 'Télécharger le PDF',
        text: 'Télécharger le PDF',
        url: '',
        alignment: 'center',
      }
    case 'social':
      return {
        label: 'Réseaux sociaux',
        alignment: 'center',
        buttonColor: '#ffffff',
        iconStyle: 'solid',
        socialLinks: createDefaultSocialLinks(),
      }
    case 'progress_bar':
      return { label: 'Barre de progression', alignment: 'center' }
    default:
      return { alignment: 'center' }
  }
}

function parseAlignment(raw: string | null | undefined): EndingBlockAlignment | undefined {
  if (
    raw === 'left' ||
    raw === 'center' ||
    raw === 'right' ||
    raw === 'justify' ||
    raw === 'stretch'
  ) {
    return raw
  }
  return undefined
}

/** Texte lisible sur une couleur de fond de bouton (hex). */
export function endingButtonContrastText(hex: string): string {
  const raw = hex.replace('#', '')
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '#0f172a'
  const r = Number.parseInt(full.slice(0, 2), 16)
  const g = Number.parseInt(full.slice(2, 4), 16)
  const b = Number.parseInt(full.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.62 ? '#0f172a' : '#ffffff'
}

function parseLevel(raw: string | null | undefined): EndingBlockLevel | undefined {
  if (raw === 'h1' || raw === 'h2' || raw === 'h3' || raw === 'h4' || raw === 'h5' || raw === 'body') {
    return raw
  }
  return undefined
}

function parseBorderStyle(raw: string | null | undefined): EndingBorderStyle | undefined {
  if (raw === 'solid' || raw === 'dashed' || raw === 'dotted') return raw
  return undefined
}

function parseHideConditionMode(
  raw: string | null | undefined,
): EndingHideConditionMode | undefined {
  if (raw === 'show_when' || raw === 'hide_when') return raw
  return undefined
}

function parseAlertType(raw: string | null | undefined): EndingAlertType | undefined {
  if (raw === 'info' || raw === 'warning' || raw === 'error' || raw === 'success') return raw
  return undefined
}

function parseMaxHeight(raw: number | string | null | undefined): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw)
  if (typeof raw === 'string' && raw.trim()) {
    const n = Number.parseInt(raw.trim(), 10)
    if (Number.isFinite(n) && n > 0) return n
  }
  return undefined
}

/**
 * Convertit une URL YouTube / Vimeo / embed en URL d’iframe.
 * Retourne null si l’entrée est vide ou non exploitable.
 */
export function toVideoEmbedUrl(raw: string | null | undefined): string | null {
  let trimmed = (raw ?? '').trim()
  if (!trimmed) return null

  // Colle sans protocole : youtu.be/… ou youtube.com/…
  if (!/^https?:\/\//i.test(trimmed) && /^(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`
  }

  if (/youtube\.com\/embed\//i.test(trimmed) || /player\.vimeo\.com\/video\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`)
      return u.toString()
    } catch {
      return trimmed
    }
  }

  const yt =
    /(?:youtube\.com\/watch\?(?:[^#]*&)?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{6,})/i.exec(
      trimmed,
    )
  if (yt?.[1]) return `https://www.youtube.com/embed/${yt[1]}`

  // ID YouTube nu (11 car. typiques) collé sans lien complet
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return `https://www.youtube.com/embed/${trimmed}`
  }

  const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/i.exec(trimmed)
  if (vimeo?.[1]) return `https://player.vimeo.com/video/${vimeo[1]}`

  if (/^https?:\/\//i.test(trimmed)) {
    // URL http(s) non reconnue comme YouTube/Vimeo → ne pas iframe-er n’importe quoi
    return null
  }
  return null
}

/** Forme souple acceptée depuis l’API / page publique. */
export type EndingConfigInput = {
  type?: string | null
  confetti?: boolean | null
  redirectUrl?: string | null
  targetFormId?: string | null
  hideIcon?: boolean | null
  hideBranding?: boolean | null
  hideMainBlock?: boolean | null
  showSchedulingDetails?: boolean | null
  showPaymentDetails?: boolean | null
  blocks?: Array<{
    id?: string | null
    type?: string | null
    label?: string | null
    text?: string | null
    description?: string | null
    url?: string | null
    alignment?: string | null
    level?: string | null
    src?: string | null
    alt?: string | null
    html?: string | null
    css?: string | null
    allowScripts?: boolean | null
    renderInIframe?: boolean | null
    buttonText?: string | null
    buttonColor?: string | null
    openInNewTab?: boolean | null
    restartFromPage?: boolean | null
    restartPageId?: string | null
    borderStyle?: string | null
    alertType?: string | null
    halfWidth?: boolean | null
    maxHeight?: number | null
    hideAlways?: boolean | null
    hideConditionMode?: string | null
    visibilityLogic?: unknown
    socialLinks?: unknown
    iconStyle?: string | null
  }> | null
}

export function normalizeEndingBlocks(
  raw: EndingConfigInput['blocks'] | EndingBlock[] | null | undefined,
  hideMainBlock = false,
): EndingBlock[] {
  if (!Array.isArray(raw)) {
    return hideMainBlock ? [] : [createThanksBlock()]
  }

  let hasThanks = false
  const next: EndingBlock[] = []
  for (const block of raw) {
    if (!block || typeof block.id !== 'string' || !block.type) continue
    const typed: EndingBlock = {
      id: block.id,
      type: String(block.type),
      label: block.label?.trim() || undefined,
      text: block.text?.trim() || undefined,
      description: block.description?.trim() || undefined,
      url: block.url?.trim() || undefined,
      alignment: parseAlignment(block.alignment),
      level: parseLevel(block.level),
      src: block.src?.trim() || undefined,
      alt: block.alt?.trim() || undefined,
      html: block.html ?? undefined,
      css: block.css ?? undefined,
      allowScripts: typeof block.allowScripts === 'boolean' ? block.allowScripts : undefined,
      renderInIframe: typeof block.renderInIframe === 'boolean' ? block.renderInIframe : undefined,
      buttonText: block.buttonText?.trim() || undefined,
      buttonColor: block.buttonColor?.trim() || undefined,
      openInNewTab: typeof block.openInNewTab === 'boolean' ? block.openInNewTab : undefined,
      restartFromPage: typeof block.restartFromPage === 'boolean' ? block.restartFromPage : undefined,
      restartPageId: block.restartPageId?.trim() || undefined,
      borderStyle: parseBorderStyle(block.borderStyle),
      alertType: parseAlertType(block.alertType),
      halfWidth: typeof block.halfWidth === 'boolean' ? block.halfWidth : undefined,
      maxHeight: parseMaxHeight(block.maxHeight),
      hideAlways: typeof block.hideAlways === 'boolean' ? block.hideAlways : undefined,
      hideConditionMode: parseHideConditionMode(block.hideConditionMode),
      visibilityLogic: parseVisibilityLogic(
        (block as { visibilityLogic?: unknown }).visibilityLogic,
      ),
      socialLinks: parseSocialLinks(
        (block as { socialLinks?: unknown }).socialLinks,
      ),
      iconStyle: parseIconStyle((block as { iconStyle?: unknown }).iconStyle),
    }
    if (isThanksBlock(typed) || typed.type === ENDING_THANKS_BLOCK_TYPE) {
      if (hideMainBlock || hasThanks) continue
      hasThanks = true
      next.push({
        id: ENDING_MAIN_BLOCK_ID,
        type: ENDING_THANKS_BLOCK_TYPE,
        label: typed.label || 'Merci',
      })
      continue
    }
    next.push(typed)
  }

  if (!hideMainBlock && !hasThanks) {
    next.unshift(createThanksBlock())
  }
  return next
}

export function normalizeEndingConfig(raw: EndingConfigInput | EndingConfig | null | undefined): EndingConfig {
  if (!raw) return { ...DEFAULT_ENDING_CONFIG, blocks: [createThanksBlock()] }
  const type: EndingType =
    raw.type === 'new_form' || raw.type === 'redirect' || raw.type === 'page' ? raw.type : 'page'
  const redirectRaw = raw.redirectUrl?.trim() || undefined
  const hideMainRequested = raw.hideMainBlock === true
  const blocks = normalizeEndingBlocks(raw.blocks, hideMainRequested)
  const hideMainBlock = !blocks.some((block) => isThanksBlock(block))
  return {
    type,
    confetti: raw.confetti !== false,
    hideIcon: raw.hideIcon === true,
    hideBranding: raw.hideBranding === true,
    hideMainBlock,
    showSchedulingDetails: raw.showSchedulingDetails === true,
    showPaymentDetails: raw.showPaymentDetails === true,
    redirectUrl:
      type === 'redirect' && redirectRaw ? ensureHttpsRedirectUrl(redirectRaw) : redirectRaw,
    targetFormId: raw.targetFormId?.trim() || undefined,
    blocks,
  }
}

export type EndingElementCategoryId =
  | 'text'
  | 'navigation'
  | 'save'
  | 'media'
  | 'page_features'

export type EndingElementId =
  | 'heading'
  | 'banner'
  | 'paragraph'
  | 'divider'
  | 'fill_again'
  | 'url_button'
  | 'html'
  | 'send_response'
  | 'download_pdf'
  | 'image'
  | 'video'
  | 'pdf_viewer'
  | 'social'
  | 'progress_bar'
  | 'payment_page'
  | 'login_page'
  | 'scheduling_page'

/** Variante visuelle du badge icône (charte Fillout par catégorie). */
export type EndingBadgeTone =
  | 'display'
  | 'navigation'
  | 'save'
  | 'media'
  | 'progress'
  | 'payment'
  | 'login'
  | 'scheduling'
  | 'heading'

export type EndingCatalogElement = {
  id: EndingElementId
  label: string
  category: EndingElementCategoryId
  /** Absent pour Titre (badge H1 texte). */
  icon?: LucideIcon
  badgeTone: EndingBadgeTone
  /** Carte horizontale pleine largeur (fonctionnalités de page). */
  fullWidth?: boolean
}

export const ENDING_ELEMENT_MIME = 'application/x-agenticforms-ending-element'

/** Classes couleur exactes par ton (badge + icône/texte) — charte Fillout. */
export const ENDING_BADGE_TONE_CLASS: Record<EndingBadgeTone, string> = {
  display: 'bg-[#f1f5f9] text-[#475569]',
  heading: 'bg-[#f1f5f9] text-[#475569]',
  navigation: 'bg-[#fdf2f8] text-[#ec4899]',
  save: 'bg-[#f0f9ff] text-[#0284c7]',
  media: 'bg-[#f3e8ff] text-[#a855f7]',
  progress: 'bg-[#f3e8ff] text-[#a855f7]',
  payment: 'bg-[#fce7f3] text-[#ec4899]',
  login: 'bg-[#dcfce7] text-[#22c55e]',
  scheduling: 'bg-[#f1f5f9] text-[#475569]',
}

export const ENDING_BADGE_BASE_CLASS =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] transition-colors'

/** Badge plus compact pour les lignes « fonctionnalités de page » (Fillout). */
export const ENDING_FEATURE_BADGE_CLASS =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors'

export const ENDING_CATEGORIES: Array<{ id: EndingElementCategoryId; label: string }> = [
  { id: 'text', label: 'Affichage de texte' },
  { id: 'navigation', label: 'Navigation & Disposition' },
  { id: 'save', label: 'Sauvegarde & Réponses' },
  { id: 'media', label: 'Médias' },
  { id: 'page_features', label: 'Fonctionnalités de la page' },
]

export const ENDING_ELEMENT_CATALOG: EndingCatalogElement[] = [
  { id: 'heading', label: 'Titre', category: 'text', badgeTone: 'heading' },
  { id: 'banner', label: 'Bannière', category: 'text', icon: Bell, badgeTone: 'display' },
  { id: 'paragraph', label: 'Paragraphe', category: 'text', icon: FileText, badgeTone: 'display' },
  { id: 'divider', label: 'Séparateur', category: 'navigation', icon: Minus, badgeTone: 'navigation' },
  {
    id: 'fill_again',
    label: 'Remplir à nouveau',
    category: 'navigation',
    icon: RotateCcw,
    badgeTone: 'navigation',
  },
  {
    id: 'url_button',
    label: 'Bouton URL',
    category: 'navigation',
    icon: Link,
    badgeTone: 'navigation',
  },
  { id: 'html', label: 'HTML', category: 'navigation', icon: Code, badgeTone: 'navigation' },
  { id: 'send_response', label: 'Envoyer la réponse', category: 'save', icon: Mail, badgeTone: 'save' },
  {
    id: 'download_pdf',
    label: 'Télécharger le PDF',
    category: 'save',
    icon: Download,
    badgeTone: 'save',
  },
  { id: 'image', label: 'Image', category: 'media', icon: Image, badgeTone: 'media' },
  { id: 'video', label: 'Vidéo', category: 'media', icon: Clapperboard, badgeTone: 'media' },
  { id: 'pdf_viewer', label: 'Lecteur de PDF', category: 'media', icon: FileText, badgeTone: 'media' },
  { id: 'social', label: 'Réseaux sociaux', category: 'media', icon: Share2, badgeTone: 'media' },
  {
    id: 'progress_bar',
    label: 'Barre de progression',
    category: 'page_features',
    icon: BarChart2,
    badgeTone: 'progress',
    fullWidth: true,
  },
  {
    id: 'payment_page',
    label: 'Page de paiement',
    category: 'page_features',
    icon: CreditCard,
    badgeTone: 'payment',
    fullWidth: true,
  },
  {
    id: 'scheduling_page',
    label: 'Page de planification',
    category: 'page_features',
    icon: Calendar,
    badgeTone: 'scheduling',
    fullWidth: true,
  },
  {
    id: 'login_page',
    label: 'Page de connexion',
    category: 'page_features',
    icon: Lock,
    badgeTone: 'login',
    fullWidth: true,
  },
]

export const ENDING_TYPE_OPTIONS: Array<{
  value: EndingType
  label: string
  hint: string
  icon: LucideIcon
}> = [
  {
    value: 'page',
    label: 'Page Merci',
    hint: 'Affiche une page de remerciement dans AgenticForms.',
    icon: Check,
  },
  {
    value: 'new_form',
    label: 'Autre formulaire',
    hint: 'Envoie le répondant vers un autre de vos formulaires (sans quitter AgenticForms).',
    icon: LayoutList,
  },
  {
    value: 'redirect',
    label: 'Lien externe',
    hint: 'Envoie le répondant vers un site ou un formulaire hors AgenticForms (Google Forms, votre site…).',
    icon: ExternalLink,
  },
]
