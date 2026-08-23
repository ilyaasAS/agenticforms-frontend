import type { Calculation, LogicRule } from '../../builder/logic/types'
import type { FormProgressBarConfig } from '../../builder/progress/FormProgressBarView'
import type { EndingBlock } from '../../builder/ending/endingTypes'
import type { FieldSettings, FieldType } from '../../../forms/types'

export type QuestionType =
  | 'texte'
  | 'email'
  | 'choix_unique'
  | 'choix_multiple'
  | 'note'
  | 'checkbox'

/** Entité Question (MCD) */
export type FormQuestion = {
  id_question: number
  texte_question: string
  type_question: QuestionType
  ordre: number
  options?: string[]
  required?: boolean
  placeholder?: string
  /** Type API exact (catalogue Fillout). */
  fieldType?: FieldType
  uiComponent?: string
  settings?: FieldSettings
}

export type FormPageType = 'cover' | 'form' | 'ending' | 'review' | 'payment' | 'login' | 'scheduling'

export type CoverLayoutId = 'centered' | 'split-left' | 'split-right' | 'card'

/** Point focal de l’image de couverture (object-position en % + zoom). */
export type CoverImagePosition = {
  x: number
  y: number
  /** Zoom (1 = 100 %, 2 = 200 %). */
  scale: number
}

export const COVER_IMAGE_SCALE_MIN = 1
export const COVER_IMAGE_SCALE_MAX = 2
export const DEFAULT_COVER_IMAGE_SCALE = 1.2

export const DEFAULT_COVER_IMAGE_POSITION: CoverImagePosition = {
  x: 50,
  y: 50,
  scale: DEFAULT_COVER_IMAGE_SCALE,
}

export type FormPage = {
  id: string
  type: FormPageType
  /** Contenu affiché (titre couverture, message Merci, etc.). */
  title: string
  /**
   * Nom d’onglet (barre du bas) — indépendant du titre de contenu (Fillout).
   * Si absent : défauts type (« Couverture », …) ou `title` pour les pages formulaire.
   */
  navLabel?: string | null
  description?: string
  questions: FormQuestion[]
  /** Cover: label du bouton CTA. */
  buttonText?: string
  /** Cover: image / logo au-dessus du titre uniquement. */
  headerImage?: string | null
  /** Cover: média des dispositions (split / full background). */
  coverLayoutMedia?: string | null
  /** Cover: position focale du média de disposition. */
  coverImagePosition?: CoverImagePosition | null
  /** Cover: disposition du canvas. */
  customCoverLayout?: CoverLayoutId
  /** Page de fin (Merci) : type, confettis, redirection, affichage. */
  endingConfig?: {
    type: 'page' | 'new_form' | 'redirect'
    confetti: boolean
    redirectUrl?: string
    targetFormId?: string
    hideIcon?: boolean
    hideBranding?: boolean
    hideMainBlock?: boolean
    showSchedulingDetails?: boolean
    showPaymentDetails?: boolean
    blocks?: Array<{
      id: string
      type: string
      label?: string
      text?: string
      description?: string
      url?: string
      alignment?: 'left' | 'center' | 'right' | 'justify' | 'stretch'
      level?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'body'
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
      borderStyle?: 'solid' | 'dashed' | 'dotted'
      alertType?: 'info' | 'warning' | 'error' | 'success'
      halfWidth?: boolean
      maxHeight?: number
      hideAlways?: boolean
      hideConditionMode?: 'show_when' | 'hide_when'
      visibilityLogic?: import('../../../forms/visibilityLogic').VisibilityGroup | null
      socialLinks?: Array<{ id: string; platform: string; url: string }>
      iconStyle?: 'solid' | 'outline' | 'clear'
    }>
  }
  /** Page Révision : relecture des réponses avant envoi. */
  reviewConfig?: import('../../builder/review/reviewTypes').ReviewConfig
  /** Page Connexion : vérification e-mail / mot de passe. */
  loginConfig?: import('../../builder/login/loginTypes').LoginConfig
  /** Page Paiement : produit et tarification. */
  paymentConfig?: import('../../builder/payment/paymentTypes').PaymentConfig
  /** Id d’étape de la barre de progression pour cette page. */
  progressStepId?: string | null
  /**
   * Blocs partagés avec la page de fin (Titre, Bannière, Image…).
   * Même modèle EndingBlock — pas une copie « champ générique ».
   */
  contentBlocks?: EndingBlock[]
  /** Ordre unifié du canvas : blocs Fin + champs formulaire. */
  canvasOrder?: Array<{ kind: 'block'; id: string } | { kind: 'field'; id: number }>
}

/** Libellé d’onglet (barre du bas) — indépendant du titre de contenu. */
export function pageNavLabel(page: FormPage): string {
  if (page.navLabel?.trim()) return page.navLabel.trim()
  if (page.type === 'cover') return 'Couverture'
  if (page.type === 'ending') return 'Merci'
  if (page.type === 'review') return 'Revoir'
  if (page.type === 'login') return 'Se connecter'
  return page.title?.trim() || page.type
}

export type FormThemeId =
  | 'light'
  | 'dark'
  | 'eco'
  | 'charcoal'
  | 'quiet-sands'
  | 'crimson'
  | 'midnight'
  | 'ocean'
  | 'lavender'
  | 'ink'
  | 'peach'
  | 'slate-yellow'
  | 'forest'
  | 'rose'
  | 'noir'
  | 'teal-night'
  | 'amber-navy'
  | 'violet'

export type FormLifecycleStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export type FormTheme = {
  id: FormThemeId
  name: string
  canvasBg: string
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  buttonBg: string
  buttonText: string
}

/** Entité Form (MCD) : id_form, title, prompt_ia, create_date, share_link */
export type FormEntity = {
  id_form: number
  title: string
  prompt_ia: string | null
  create_date: string
  share_link: string
  themeId: FormThemeId
  /** Image de fond générée via thème IA (optionnel) */
  backgroundImage: string | null
  /** @deprecated Préférer `status` — conservé pour les écrans Share/Publish existants. */
  published: boolean
  status: FormLifecycleStatus
  /** true = brouillon plus récent que la dernière publication. */
  hasUnpublishedChanges: boolean
  publishedAt: string | null
  pages: FormPage[]
  /** Lien optionnel vers Agent_IA (MCD 0,1) */
  id_agent: number | null
  /** Règles de branchement de pages (logique Fillout). */
  logicRules: LogicRule[]
  /** Variables calculées. */
  calculations: Calculation[]
  /** Barre de progression globale (haut de page). */
  progressBar?: FormProgressBarConfig | null
}

/** Alias document éditeur (FormDocument). */
export type FormDocument = FormEntity


export type ThemeAiImage = {
  id: string
  url: string
  thumb: string
  labels: string[]
  alt: string
}

/** Catalogue d'images pour le thème IA (style Unsplash, données mockées) */
export const themeAiImages: ThemeAiImage[] = [
  {
    id: 'abstract-1',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80',
    labels: ['abstrait', 'violet', 'vague', 'art'],
    alt: 'Vagues abstraites violettes',
  },
  {
    id: 'abstract-2',
    url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=400&q=80',
    labels: ['dégradé', 'couleur', 'abstrait'],
    alt: 'Dégradé coloré',
  },
  {
    id: 'abstract-3',
    url: 'https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=400&q=80',
    labels: ['texture', 'bleu', 'liquide'],
    alt: 'Texture liquide bleue',
  },
  {
    id: 'abstract-4',
    url: 'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=400&q=80',
    labels: ['pastel', 'forme', '3d'],
    alt: 'Formes 3D pastel',
  },
  {
    id: 'burger-1',
    url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80',
    labels: ['burger', 'food', 'restaurant', 'hamburger'],
    alt: 'Burger gourmet',
  },
  {
    id: 'burger-2',
    url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=400&q=80',
    labels: ['burger', 'food', 'restaurant'],
    alt: 'Hamburger et frites',
  },
  {
    id: 'burger-3',
    url: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=400&q=80',
    labels: ['burger', 'food', 'viande'],
    alt: 'Burger double',
  },
  {
    id: 'nature-1',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&q=80',
    labels: ['nature', 'montagne', 'paysage'],
    alt: 'Montagnes',
  },
  {
    id: 'office-1',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&q=80',
    labels: ['bureau', 'travail', 'office'],
    alt: 'Bureau moderne',
  },
  {
    id: 'tech-1',
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&q=80',
    labels: ['tech', 'technologie', 'circuit'],
    alt: 'Technologie',
  },
  {
    id: 'coffee-1',
    url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80',
    labels: ['café', 'coffee', 'boisson'],
    alt: 'Café',
  },
  {
    id: 'city-1',
    url: 'https://images.unsplash.com/photo-1477959858617-67f85b3b74c7?w=1200&q=80',
    thumb: 'https://images.unsplash.com/photo-1477959858617-67f85b3b74c7?w=400&q=80',
    labels: ['ville', 'night', 'urbain'],
    alt: 'Ville de nuit',
  },
]

export function searchThemeImages(query: string) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return themeAiImages
  return themeAiImages.filter(
    (image) =>
      image.alt.toLowerCase().includes(normalized) ||
      image.labels.some((label) => label.includes(normalized)),
  )
}

export const formThemes: FormTheme[] = [
  {
    id: 'light',
    name: 'Clair',
    canvasBg: '#ffffff',
    textColor: '#0f172a',
    mutedColor: '#64748b',
    inputBg: '#ffffff',
    inputBorder: '#e2e8f0',
    buttonBg: '#2563eb',
    buttonText: '#ffffff',
  },
  {
    id: 'dark',
    name: 'Sombre',
    canvasBg: '#0f172a',
    textColor: '#ffffff',
    mutedColor: '#94a3b8',
    inputBg: '#1e293b',
    inputBorder: '#334155',
    buttonBg: '#2563eb',
    buttonText: '#ffffff',
  },
  {
    id: 'eco',
    name: 'Écologique',
    canvasBg: '#f7f4ef',
    textColor: '#1c1917',
    mutedColor: '#78716c',
    inputBg: '#ffffff',
    inputBorder: '#e7e5e4',
    buttonBg: '#0f766e',
    buttonText: '#ffffff',
  },
  {
    id: 'charcoal',
    name: 'Charbon',
    canvasBg: '#1f2937',
    textColor: '#f9fafb',
    mutedColor: '#9ca3af',
    inputBg: '#374151',
    inputBorder: '#4b5563',
    buttonBg: '#2563eb',
    buttonText: '#ffffff',
  },
  {
    id: 'quiet-sands',
    name: 'Sables tranquilles',
    canvasBg: '#f5f0e8',
    textColor: '#292524',
    mutedColor: '#78716c',
    inputBg: '#ffffff',
    inputBorder: '#e7e5e4',
    buttonBg: '#eab308',
    buttonText: '#1c1917',
  },
  {
    id: 'crimson',
    name: 'Noir & rouge',
    canvasBg: '#0a0a0a',
    textColor: '#fafafa',
    mutedColor: '#a3a3a3',
    inputBg: '#171717',
    inputBorder: '#404040',
    buttonBg: '#dc2626',
    buttonText: '#ffffff',
  },
  {
    id: 'midnight',
    name: 'Minuit',
    canvasBg: '#020617',
    textColor: '#f8fafc',
    mutedColor: '#94a3b8',
    inputBg: '#0f172a',
    inputBorder: '#1e293b',
    buttonBg: '#38bdf8',
    buttonText: '#0f172a',
  },
  {
    id: 'ocean',
    name: 'Océan',
    canvasBg: '#eff6ff',
    textColor: '#0c4a6e',
    mutedColor: '#64748b',
    inputBg: '#ffffff',
    inputBorder: '#bfdbfe',
    buttonBg: '#0284c7',
    buttonText: '#ffffff',
  },
  {
    id: 'lavender',
    name: 'Lavande',
    canvasBg: '#f5f3ff',
    textColor: '#312e81',
    mutedColor: '#6b7280',
    inputBg: '#ffffff',
    inputBorder: '#ddd6fe',
    buttonBg: '#7c3aed',
    buttonText: '#ffffff',
  },
  {
    id: 'ink',
    name: 'Encre',
    canvasBg: '#111827',
    textColor: '#f9fafb',
    mutedColor: '#9ca3af',
    inputBg: '#1f2937',
    inputBorder: '#374151',
    buttonBg: '#f8fafc',
    buttonText: '#111827',
  },
  {
    id: 'peach',
    name: 'Pêche',
    canvasBg: '#fff7ed',
    textColor: '#431407',
    mutedColor: '#9a3412',
    inputBg: '#ffedd5',
    inputBorder: '#fdba74',
    buttonBg: '#171717',
    buttonText: '#ffffff',
  },
  {
    id: 'slate-yellow',
    name: 'Ardoise jaune',
    canvasBg: '#ffffff',
    textColor: '#0f172a',
    mutedColor: '#64748b',
    inputBg: '#ffffff',
    inputBorder: '#e2e8f0',
    buttonBg: '#facc15',
    buttonText: '#0f172a',
  },
  {
    id: 'forest',
    name: 'Forêt',
    canvasBg: '#ecfdf5',
    textColor: '#064e3b',
    mutedColor: '#047857',
    inputBg: '#ffffff',
    inputBorder: '#a7f3d0',
    buttonBg: '#059669',
    buttonText: '#ffffff',
  },
  {
    id: 'rose',
    name: 'Rose',
    canvasBg: '#fff1f2',
    textColor: '#881337',
    mutedColor: '#9f1239',
    inputBg: '#ffffff',
    inputBorder: '#fecdd3',
    buttonBg: '#e11d48',
    buttonText: '#ffffff',
  },
  {
    id: 'noir',
    name: 'Noir & blanc',
    canvasBg: '#000000',
    textColor: '#f5f5f5',
    mutedColor: '#a3a3a3',
    inputBg: '#171717',
    inputBorder: '#262626',
    buttonBg: '#ffffff',
    buttonText: '#000000',
  },
  {
    id: 'teal-night',
    name: 'Nuit turquoise',
    canvasBg: '#1e2025',
    textColor: '#f1f5f9',
    mutedColor: '#94a3b8',
    inputBg: '#2a2d34',
    inputBorder: '#3f4450',
    buttonBg: '#4db6ac',
    buttonText: '#0f172a',
  },
  {
    id: 'amber-navy',
    name: 'Marine ambrée',
    canvasBg: '#1a2236',
    textColor: '#e2e8f0',
    mutedColor: '#94a3b8',
    inputBg: '#243049',
    inputBorder: '#334155',
    buttonBg: '#ffb74d',
    buttonText: '#1a2236',
  },
  {
    id: 'violet',
    name: 'Violet profond',
    canvasBg: '#1e1b4b',
    textColor: '#ede9fe',
    mutedColor: '#a5b4fc',
    inputBg: '#312e81',
    inputBorder: '#4338ca',
    buttonBg: '#f472b6',
    buttonText: '#1e1b4b',
  },
]

export function getTheme(id: FormThemeId | string | null | undefined) {
  if (!id) return formThemes[0]
  return formThemes.find((theme) => theme.id === id) ?? formThemes[0]
}

export function isFormThemeId(id: string | null | undefined): id is FormThemeId {
  return !!id && formThemes.some((theme) => theme.id === id)
}

export function createBlankForm(
  themeId: FormThemeId = 'dark',
  backgroundImage: string | null = null,
): FormEntity {
  const id_form = Date.now()
  const title = 'Mon formulaire'
  return {
    id_form,
    title,
    prompt_ia: backgroundImage ? 'Thème généré à partir d\'une image (Agent IA)' : null,
    create_date: new Date().toISOString(),
    share_link: `http://localhost:5173/t/${id_form}`,
    themeId,
    backgroundImage,
    published: false,
    status: 'DRAFT',
    hasUnpublishedChanges: true,
    publishedAt: null,
    id_agent: 1,
    logicRules: [],
    calculations: [],
    progressBar: null,
    pages: [
      {
        id: 'cover',
        type: 'cover',
        navLabel: 'Couverture',
        title: '',
        description: 'Description (optionnel)',
        questions: [],
        buttonText: 'Commencer',
        customCoverLayout: 'centered',
        headerImage: null,
        coverLayoutMedia: null,
      },
      {
        id: 'page-1',
        type: 'form',
        navLabel: 'Page',
        title: 'Page',
        description: '',
        questions: [],
      },
      {
        id: 'ending',
        type: 'ending',
        navLabel: 'Merci',
        title: 'Merci',
        description: 'Créé avec AgenticForms, la façon simple de faire des formulaires puissants.',
        questions: [],
        endingConfig: {
          type: 'page',
          confetti: true,
          hideIcon: false,
          hideBranding: false,
          hideMainBlock: false,
          showSchedulingDetails: false,
          showPaymentDetails: false,
          blocks: [{ id: 'thanks-main', type: 'thanks', label: 'Merci' }],
        },
      },
    ],
  }
}

export const pageTypeOptions: Array<{
  type: FormPageType
  label: string
  description: string
  iconBg: string
}> = [
  {
    type: 'form',
    label: 'Formulaire',
    description: 'Page pour collecter les réponses',
    iconBg: 'bg-amber-100 text-amber-600',
  },
  {
    type: 'cover',
    label: 'Couverture',
    description: 'Accueillir les utilisateurs',
    iconBg: 'bg-sky-100 text-sky-600',
  },
  {
    type: 'ending',
    label: 'Fin',
    description: 'Page de remerciement ou redirection',
    iconBg: 'bg-rose-100 text-rose-600',
  },
  {
    type: 'review',
    label: 'Revoir',
    description: 'Laisser relire la soumission',
    iconBg: 'bg-purple-100 text-purple-600',
  },
  {
    type: 'payment',
    label: 'Paiement',
    description: 'Collecter un paiement',
    iconBg: 'bg-pink-100 text-pink-600',
  },
  {
    type: 'login',
    label: 'Connexion',
    description: 'E-mail ou mot de passe',
    iconBg: 'bg-emerald-100 text-emerald-600',
  },
  {
    type: 'scheduling',
    label: 'Planification',
    description: 'Réserver un créneau calendrier',
    iconBg: 'bg-slate-100 text-slate-600',
  },
]

export type IntegrationCategory =
  | 'crm'
  | 'database'
  | 'email'
  | 'messaging'
  | 'project'

export type IntegrationSection = 'popular' | 'more' | 'thirdParty'

export type IntegrationApp = {
  id: string
  name: string
  icon: string
  section: IntegrationSection
  categories: IntegrationCategory[]
  badge?: 'Enterprise' | 'Paid'
  provider?: 'zapier' | 'make' | 'relay'
  /** false = pas encore branché (badge Bientôt). Défaut : non disponible. */
  available?: boolean
}

export const integrationCategories: Array<{ id: 'all' | IntegrationCategory; label: string }> = [
  { id: 'all', label: 'Toutes les intégrations' },
  { id: 'crm', label: 'CRM' },
  { id: 'database', label: 'Base de données / tableur' },
  { id: 'email', label: 'Email' },
  { id: 'messaging', label: 'Messagerie' },
  { id: 'project', label: 'Gestion de projet' },
]

export const integrationApps: IntegrationApp[] = [
  // Popular
  { id: 'database', name: 'Base de données', icon: 'database', section: 'popular', categories: ['database', 'project'] },
  { id: 'airtable', name: 'Airtable', icon: 'airtable', section: 'popular', categories: ['database', 'project'] },
  { id: 'notion', name: 'Notion', icon: 'notion', section: 'popular', categories: ['database', 'project'] },
  { id: 'googlesheets', name: 'Google Sheets', icon: 'googlesheets', section: 'popular', categories: ['database'] },
  { id: 'pdf', name: 'Générer un PDF', icon: 'pdf', section: 'popular', categories: [] },
  { id: 'hubspot', name: 'HubSpot', icon: 'hubspot', section: 'popular', categories: ['crm'] },
  { id: 'googledrive', name: 'Google Drive', icon: 'googledrive', section: 'popular', categories: ['database'] },
  { id: 'slack', name: 'Slack', icon: 'slack', section: 'popular', categories: ['messaging'] },
  { id: 'webhook', name: 'Webhook', icon: 'webhook', section: 'popular', categories: [] },
  { id: 'mailchimp', name: 'Mailchimp', icon: 'mailchimp', section: 'popular', categories: ['crm', 'email'] },
  { id: 'monday', name: 'Monday', icon: 'monday', section: 'popular', categories: ['database', 'project'] },
  { id: 'dropbox', name: 'Dropbox', icon: 'dropbox', section: 'popular', categories: ['database'] },
  // More
  { id: 'salesforce', name: 'Salesforce', icon: 'salesforce', section: 'more', categories: ['crm'], badge: 'Enterprise' },
  { id: 'smartsuite', name: 'SmartSuite', icon: 'smartsuite', section: 'more', categories: ['database'] },
  { id: 'activecampaign', name: 'ActiveCampaign', icon: 'activecampaign', section: 'more', categories: ['crm', 'email'] },
  { id: 'sendgrid', name: 'SendGrid', icon: 'sendgrid', section: 'more', categories: ['email'] },
  { id: 'teams', name: 'Microsoft Teams', icon: 'teams', section: 'more', categories: ['messaging'] },
  { id: 'googledocs', name: 'Google Docs', icon: 'googledocs', section: 'more', categories: ['database'] },
  { id: 'attio', name: 'Attio', icon: 'attio', section: 'more', categories: ['crm'] },
  { id: 'amazons3', name: 'Amazon S3', icon: 'amazons3', section: 'more', categories: ['database'], badge: 'Enterprise' },
  { id: 'facebook', name: 'Facebook Pixel', icon: 'facebook', section: 'more', categories: [], badge: 'Paid' },
  { id: 'intercom', name: 'Intercom', icon: 'intercom', section: 'more', categories: ['project'] },
  { id: 'klaviyo', name: 'Klaviyo', icon: 'klaviyo', section: 'more', categories: ['crm', 'email'] },
  { id: 'linear', name: 'Linear', icon: 'linear', section: 'more', categories: ['project'] },
  { id: 'onedrive', name: 'OneDrive', icon: 'onedrive', section: 'more', categories: ['database'] },
  { id: 'zendesk', name: 'Zendesk', icon: 'zendesk', section: 'more', categories: ['crm'] },
  { id: 'excel', name: 'Excel', icon: 'excel', section: 'more', categories: ['database'] },
  { id: 'tagmanager', name: 'Tag Manager', icon: 'tagmanager', section: 'more', categories: [], badge: 'Paid' },
  { id: 'trello', name: 'Trello', icon: 'trello', section: 'more', categories: ['project'] },
  { id: 'brevo', name: 'Brevo', icon: 'brevo', section: 'more', categories: ['crm', 'email'] },
  { id: 'discord', name: 'Discord', icon: 'discord', section: 'more', categories: ['messaging'] },
  { id: 'pipedrive', name: 'Pipedrive', icon: 'pipedrive', section: 'more', categories: ['crm'] },
  { id: 'twilio', name: 'Twilio', icon: 'twilio', section: 'more', categories: ['messaging'] },
  { id: 'clickup', name: 'ClickUp', icon: 'clickup', section: 'more', categories: ['crm', 'project'] },
  // 3rd party
  { id: 'zapier', name: 'Zapier', icon: 'zapier', section: 'thirdParty', categories: [], provider: 'zapier' },
  { id: 'make', name: 'Make', icon: 'make', section: 'thirdParty', categories: [], provider: 'make' },
  { id: 'relay', name: 'Relay.app', icon: 'relay', section: 'thirdParty', categories: [], provider: 'relay' },
  { id: 'asana', name: 'Asana', icon: 'asana', section: 'thirdParty', categories: ['project'], provider: 'zapier' },
  { id: 'firebase', name: 'Firebase', icon: 'firebase', section: 'thirdParty', categories: [], provider: 'zapier' },
  { id: 'freshdesk', name: 'Freshdesk', icon: 'freshdesk', section: 'thirdParty', categories: ['crm'], provider: 'zapier' },
  { id: 'documint', name: 'Documint', icon: 'documint', section: 'thirdParty', categories: [], provider: 'zapier' },
  { id: 'square', name: 'Square', icon: 'square', section: 'thirdParty', categories: [], provider: 'zapier' },
  { id: 'shopify', name: 'Shopify', icon: 'shopify', section: 'thirdParty', categories: [], provider: 'zapier' },
]

export type WorkflowStep =
  | 'form'
  | 'email'
  | 'clock'
  | 'filter'
  | 'people'
  | 'calendar'
  | 'slack'
  | 'ai'
  | 'more'

export type WorkflowTemplate = {
  title: string
  description: string
  steps: WorkflowStep[]
}

export type WorkflowGroup = {
  category: string
  badge?: string
  items: WorkflowTemplate[]
}

export const workflowCategories = [
  'Tous les flux de travail',
  'Notifications',
  'Approbations',
  'Planification',
  'IA',
  'Kit conversion',
] as const

export type WorkflowTriggerId =
  | 'form_submitted'
  | 'event_cancelled'
  | 'event_rescheduled'
  | 'before_event'
  | 'form_abandoned'

export type WorkflowActionId =
  | 'send_email'
  | 'approval'
  | 'webhook'
  | 'slack'
  | 'filter'
  | 'branch'
  | 'ai'
  | 'delay'
  | 'teams'
  | 'discord'
  | 'sms'

export type WorkflowTriggerOption = {
  id: WorkflowTriggerId
  label: string
  description: string
  badge?: string
  badgeTone?: 'starter' | 'addon'
}

export type WorkflowActionOption = {
  id: WorkflowActionId
  label: string
  badge?: string
}

export const workflowTriggers: WorkflowTriggerOption[] = [
  {
    id: 'form_submitted',
    label: 'Formulaire soumis',
    description: 'Déclencheur de soumission de formulaire',
  },
  {
    id: 'event_cancelled',
    label: 'Événement annulé',
    description: 'Quand une réunion planifiée est annulée',
  },
  {
    id: 'event_rescheduled',
    label: 'Événement reporté',
    description: 'Quand une réunion est reprogrammée',
  },
  {
    id: 'before_event',
    label: 'Avant le début de l’événement',
    description: 'Avant le début d’une réunion planifiée',
    badge: 'Démarreur',
    badgeTone: 'starter',
  },
  {
    id: 'form_abandoned',
    label: 'Formulaire abandonné',
    description: 'Quand un répondant abandonne le formulaire',
    badge: 'Add-on',
    badgeTone: 'addon',
  },
]

export const schedulingTriggerIds: WorkflowTriggerId[] = [
  'event_cancelled',
  'event_rescheduled',
  'before_event',
]

export const workflowActions: WorkflowActionOption[] = [
  { id: 'send_email', label: 'Envoyer un courriel' },
  { id: 'approval', label: 'Approbation', badge: 'Bêta' },
  { id: 'webhook', label: 'Envoyer un webhook' },
  { id: 'slack', label: 'Slack' },
  { id: 'filter', label: 'Filtre' },
  { id: 'branch', label: 'Bifurquer' },
  { id: 'ai', label: 'Action de l’IA' },
  { id: 'delay', label: 'Retard' },
  { id: 'teams', label: 'Microsoft Teams' },
  { id: 'discord', label: 'Discord' },
  { id: 'sms', label: 'SMS (Twilio)' },
]

export const emailWorkflowThemes = [
  { id: 'light', name: 'Lumière', accent: '#2563eb', preview: 'bg-white' },
  { id: 'serene', name: 'Serein', accent: '#a3a35c', preview: 'bg-stone-50' },
  { id: 'calm', name: 'Calme', accent: '#166534', preview: 'bg-emerald-50' },
  { id: 'bold', name: 'Audacieux', accent: '#111827', preview: 'bg-slate-100' },
  { id: 'sands', name: 'Sables tranquilles', accent: '#c4a574', preview: 'bg-amber-50' },
] as const

export const workflowTemplates: WorkflowGroup[] = [
  {
    category: 'Notifications',
    items: [
      {
        title: 'Email de remerciement',
        description: 'Envoyer un email personnalisé après soumission.',
        steps: ['form', 'email'],
      },
      {
        title: 'Email après délai',
        description: 'Attendre avant d’envoyer un email personnalisé.',
        steps: ['form', 'clock', 'email'],
      },
      {
        title: 'Email sous conditions',
        description: 'Envoyer un email seulement si certaines réponses matchent.',
        steps: ['form', 'filter', 'email'],
      },
    ],
  },
  {
    category: 'Approbations',
    items: [
      {
        title: 'Approuver ou refuser',
        description: 'Email automatique basé sur une étape d’approbation.',
        steps: ['form', 'people'],
      },
      {
        title: 'Assigner une tâche',
        description: 'Assigner une tâche interne pour chaque soumission.',
        steps: ['form', 'people'],
      },
    ],
  },
  {
    category: 'Planification',
    items: [
      {
        title: 'Rappel email à l’hôte',
        description: 'S’envoyer un rappel avant une réunion planifiée.',
        steps: ['calendar', 'email'],
      },
      {
        title: 'Rappel Slack avant les appels',
        description: 'Message Slack 5 minutes avant chaque réunion.',
        steps: ['calendar', 'slack'],
      },
      {
        title: 'Rappel email à l’invité',
        description: 'Réduire les absences en rappelant les participants.',
        steps: ['calendar', 'email'],
      },
    ],
  },
  {
    category: 'IA',
    items: [
      {
        title: 'Résumer et envoyer',
        description: 'Recevoir un résumé court de chaque soumission.',
        steps: ['form', 'ai', 'email'],
      },
      {
        title: 'Classer et router',
        description: 'Classer avec l’IA et notifier les soumissions importantes.',
        steps: ['form', 'ai', 'filter', 'more'],
      },
      {
        title: 'Remerciement personnalisé',
        description: 'Rédiger et envoyer un email de remerciement avec l’IA.',
        steps: ['form', 'ai', 'email'],
      },
    ],
  },
  {
    category: 'Kit conversion',
    badge: 'Add-on',
    items: [
      {
        title: 'Email si formulaire abandonné',
        description: 'Relancer les leads après un abandon de formulaire.',
        steps: ['clock', 'email'],
      },
      {
        title: 'Slack si formulaire abandonné',
        description: 'Alerter l’équipe sur Slack lors d’un abandon.',
        steps: ['clock', 'slack'],
      },
    ],
  },
]
