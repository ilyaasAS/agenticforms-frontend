import type { LucideIcon } from 'lucide-react'
import {
  AlignLeft,
  ArrowDownUp,
  BarChart2,
  Bell,
  Calculator,
  Calendar,
  CalendarClock,
  CalendarRange,
  Check,
  CircleDollarSign,
  Clapperboard,
  Clock,
  Code,
  CreditCard,
  Equal,
  FileSearch,
  FileText,
  Grid2X2,
  Image,
  Link,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Mic,
  Minus,
  Palette,
  PenLine,
  Phone,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  SquareChevronDown,
  Star,
  Table,
  ToggleLeft,
  Upload,
} from 'lucide-react'

import type { FieldType } from '../../../forms/types'

export type ElementCategoryId =
  | 'frequent'
  | 'display'
  | 'choices'
  | 'time'
  | 'rating'
  | 'text'
  | 'contact'
  | 'number'
  | 'misc'
  | 'layout'
  | 'media'
  | 'page'

/** Tons Fillout — couleurs de badge par catégorie. */
export type ElementBadgeTone =
  | 'frequent'
  | 'display'
  | 'choices'
  | 'time'
  | 'rating'
  | 'text'
  | 'contact'
  | 'number'
  | 'misc'
  | 'layout'
  | 'media'
  | 'progress'
  | 'payment'
  | 'scheduling'
  | 'login'
  | 'heading'

export type CatalogElement = {
  id: string
  label: string
  category: ElementCategoryId
  fieldType: FieldType
  /** Stub UI only (no full input behavior yet). */
  stub?: boolean
  defaultLabel: string
  defaultOptions?: string[]
  pageFeature?: 'payment' | 'login' | 'scheduling' | 'progress'
  icon?: LucideIcon
  badgeTone: ElementBadgeTone
  /** Ligne pleine largeur (fonctionnalités de page). */
  fullWidth?: boolean
}

export const ELEMENT_BADGE_TONE_CLASS: Record<ElementBadgeTone, string> = {
  frequent: 'bg-[#dcfce7] text-[#16a34a]',
  display: 'bg-[#f1f5f9] text-[#475569]',
  heading: 'bg-[#f1f5f9] text-[#475569]',
  choices: 'bg-[#ffedd5] text-[#ea580c]',
  time: 'bg-[#f3e8ff] text-[#9333ea]',
  rating: 'bg-[#fee2e2] text-[#ef4444]',
  text: 'bg-[#dcfce7] text-[#16a34a]',
  contact: 'bg-[#cffafe] text-[#0891b2]',
  number: 'bg-[#e0e7ff] text-[#4f46e5]',
  misc: 'bg-[#cffafe] text-[#0891b2]',
  layout: 'bg-[#fce7f3] text-[#ec4899]',
  media: 'bg-[#f3e8ff] text-[#a855f7]',
  progress: 'bg-[#f3e8ff] text-[#a855f7]',
  payment: 'bg-[#fce7f3] text-[#ec4899]',
  scheduling: 'bg-[#f1f5f9] text-[#475569]',
  login: 'bg-[#dcfce7] text-[#22c55e]',
}

export const ELEMENT_BADGE_BASE_CLASS =
  'mb-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] transition-colors'

export const ELEMENT_FEATURE_BADGE_CLASS =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors'

export const ELEMENT_CATEGORIES: Array<{ id: ElementCategoryId; label: string }> = [
  { id: 'frequent', label: 'Fréquemment utilisé' },
  { id: 'display', label: 'Afficher le texte' },
  { id: 'choices', label: 'Choix' },
  { id: 'time', label: 'Temps' },
  { id: 'rating', label: 'Évaluation et classement' },
  { id: 'text', label: 'Texte' },
  { id: 'contact', label: 'Informations de contact' },
  { id: 'number', label: 'Nombre' },
  { id: 'misc', label: 'Divers' },
  { id: 'layout', label: 'Navigation et mise en page' },
  { id: 'media', label: 'Médias' },
  { id: 'page', label: 'Fonctionnalités de la page' },
]

export const ELEMENT_CATALOG: CatalogElement[] = [
  // Fréquemment utilisé
  {
    id: 'short_answer',
    label: 'Réponse courte',
    category: 'frequent',
    fieldType: 'TEXT',
    defaultLabel: 'Tapez votre question ici',
    icon: Equal,
    badgeTone: 'frequent',
  },
  {
    id: 'multiple_choice',
    label: 'Choix multiple',
    category: 'frequent',
    fieldType: 'SINGLE_CHOICE',
    defaultLabel: 'Tapez votre question ici',
    defaultOptions: ['Option 1', 'Option 2'],
    icon: MessageSquare,
    badgeTone: 'frequent',
  },
  {
    id: 'email',
    label: 'E-mail',
    category: 'frequent',
    fieldType: 'EMAIL',
    defaultLabel: 'E-mail',
    icon: Mail,
    badgeTone: 'frequent',
  },

  // Afficher le texte
  {
    id: 'h1',
    label: 'Titre',
    category: 'display',
    fieldType: 'DISPLAY_H1',
    stub: true,
    defaultLabel: 'Titre',
    badgeTone: 'heading',
  },
  {
    id: 'paragraph',
    label: 'Paragraphe',
    category: 'display',
    fieldType: 'DISPLAY_PARAGRAPH',
    stub: true,
    defaultLabel: 'Écrire un paragraphe…',
    icon: FileText,
    badgeTone: 'display',
  },
  {
    id: 'banner',
    label: 'Bannière',
    category: 'display',
    fieldType: 'DISPLAY_BANNER',
    stub: true,
    defaultLabel: 'Message de bannière',
    icon: Bell,
    badgeTone: 'display',
  },

  // Choix
  {
    id: 'dropdown',
    label: 'Dérouler',
    category: 'choices',
    fieldType: 'DROPDOWN',
    defaultLabel: 'Tapez votre question ici',
    defaultOptions: ['Option 1', 'Option 2'],
    icon: SquareChevronDown,
    badgeTone: 'choices',
  },
  {
    id: 'picture_choice',
    label: "Choix d'image",
    category: 'choices',
    fieldType: 'PICTURE_CHOICE',
    defaultLabel: 'Choisissez une image',
    defaultOptions: ['Option 1', 'Option 2'],
    icon: Image,
    badgeTone: 'choices',
  },
  {
    id: 'multiselect',
    label: 'Sélection multiple',
    category: 'choices',
    fieldType: 'MULTISELECT',
    defaultLabel: 'Tapez votre question ici',
    defaultOptions: ['Option 1', 'Option 2'],
    icon: ArrowDownUp,
    badgeTone: 'choices',
  },
  {
    id: 'switch',
    label: 'Changer',
    category: 'choices',
    fieldType: 'SWITCH',
    defaultLabel: 'Tapez votre question ici',
    defaultOptions: ['Oui', 'Non'],
    icon: ToggleLeft,
    badgeTone: 'choices',
  },
  {
    id: 'multiple_choice_choices',
    label: 'Choix multiple',
    category: 'choices',
    fieldType: 'SINGLE_CHOICE',
    defaultLabel: 'Tapez votre question ici',
    defaultOptions: ['Option 1', 'Option 2'],
    icon: MessageSquare,
    badgeTone: 'choices',
  },
  {
    id: 'checkbox',
    label: 'Case à cocher',
    category: 'choices',
    fieldType: 'CHECKBOX',
    defaultLabel: 'Tapez votre question ici',
    defaultOptions: ['Oui'],
    icon: Check,
    badgeTone: 'choices',
  },
  {
    id: 'checkboxes',
    label: 'Cases à cocher',
    category: 'choices',
    fieldType: 'MULTIPLE_CHOICE',
    defaultLabel: 'Tapez votre question ici',
    defaultOptions: ['Option 1', 'Option 2'],
    icon: MessageSquare,
    badgeTone: 'choices',
  },
  {
    id: 'choice_matrix',
    label: 'Matrice de choix',
    category: 'choices',
    fieldType: 'CHOICE_MATRIX',
    defaultLabel: 'Tapez votre question ici',
    defaultOptions: ['Ligne 1', 'Ligne 2', 'Ligne 3'],
    icon: Grid2X2,
    badgeTone: 'choices',
  },

  // Temps
  {
    id: 'date',
    label: 'Sélecteur de date',
    category: 'time',
    fieldType: 'DATE',
    defaultLabel: 'Date',
    icon: Calendar,
    badgeTone: 'time',
  },
  {
    id: 'datetime',
    label: "Sélecteur de date et d'heure",
    category: 'time',
    fieldType: 'DATE_TIME',
    defaultLabel: 'Date',
    icon: CalendarClock,
    badgeTone: 'time',
  },
  {
    id: 'time',
    label: "Sélecteur d'heure",
    category: 'time',
    fieldType: 'TIME',
    defaultLabel: 'Heure',
    icon: Clock,
    badgeTone: 'time',
  },
  {
    id: 'daterange',
    label: 'Période couverte',
    category: 'time',
    fieldType: 'DATE_RANGE',
    defaultLabel: 'Date',
    icon: CalendarRange,
    badgeTone: 'time',
  },

  // Évaluation et classement
  {
    id: 'ranking',
    label: 'Classement',
    category: 'rating',
    fieldType: 'RANKING',
    defaultLabel: 'Classez ces options',
    defaultOptions: ['Option 1', 'Option 2'],
    icon: ArrowDownUp,
    badgeTone: 'rating',
  },
  {
    id: 'star_rating',
    label: 'Évaluation par étoiles',
    category: 'rating',
    fieldType: 'RATING',
    defaultLabel: 'Noter',
    icon: Star,
    badgeTone: 'rating',
  },
  {
    id: 'slider',
    label: 'Curseur',
    category: 'rating',
    fieldType: 'SLIDER',
    defaultLabel: 'Saisissez votre question ici',
    icon: SlidersHorizontal,
    badgeTone: 'rating',
  },
  {
    id: 'opinion',
    label: "Échelle d'opinion",
    category: 'rating',
    fieldType: 'OPINION_SCALE',
    defaultLabel: 'Noter',
    icon: BarChart2,
    badgeTone: 'rating',
  },

  // Texte
  {
    id: 'short_text',
    label: 'Réponse courte',
    category: 'text',
    fieldType: 'TEXT',
    defaultLabel: 'Tapez votre question ici',
    icon: Equal,
    badgeTone: 'text',
  },
  {
    id: 'long_text',
    label: 'Réponse longue',
    category: 'text',
    fieldType: 'TEXTAREA',
    defaultLabel: 'Tapez votre question ici',
    icon: AlignLeft,
    badgeTone: 'text',
  },
  {
    id: 'rich_text',
    label: 'Texte enrichi',
    category: 'text',
    fieldType: 'RICH_TEXT',
    defaultLabel: 'Tapez votre question ici',
    icon: FileText,
    badgeTone: 'text',
  },

  // Informations de contact
  {
    id: 'email_contact',
    label: 'E-mail',
    category: 'contact',
    fieldType: 'EMAIL',
    defaultLabel: 'E-mail',
    icon: Mail,
    badgeTone: 'contact',
  },
  {
    id: 'phone',
    label: 'Numéro de téléphone',
    category: 'contact',
    fieldType: 'PHONE',
    defaultLabel: 'Numéro de téléphone',
    icon: Phone,
    badgeTone: 'contact',
  },
  {
    id: 'address',
    label: 'Adresse',
    category: 'contact',
    fieldType: 'ADDRESS',
    defaultLabel: 'Votre adresse',
    icon: MapPin,
    badgeTone: 'contact',
  },

  // Nombre
  {
    id: 'number',
    label: 'Nombre',
    category: 'number',
    fieldType: 'NUMBER',
    defaultLabel: 'Tapez votre question ici',
    icon: Calculator,
    badgeTone: 'number',
  },
  {
    id: 'currency',
    label: 'Devise',
    category: 'number',
    fieldType: 'CURRENCY',
    defaultLabel: 'Choisissez un montant',
    icon: CircleDollarSign,
    badgeTone: 'number',
  },

  // Divers
  {
    id: 'url',
    label: 'Entrée URL',
    category: 'misc',
    fieldType: 'URL',
    defaultLabel: 'Site web',
    icon: Link,
    badgeTone: 'misc',
  },
  {
    id: 'color',
    label: 'Sélecteur de couleurs',
    category: 'misc',
    fieldType: 'COLOR',
    defaultLabel: 'Choisissez une couleur',
    icon: Palette,
    badgeTone: 'misc',
  },
  {
    id: 'password',
    label: 'Mot de passe',
    category: 'misc',
    fieldType: 'PASSWORD',
    defaultLabel: 'Saisissez le mot de passe',
    icon: Lock,
    badgeTone: 'misc',
  },
  {
    id: 'file',
    label: 'Téléchargeur de fichiers',
    category: 'misc',
    fieldType: 'FILE',
    defaultLabel: 'Téléchargez un fichier',
    icon: Upload,
    badgeTone: 'misc',
  },
  {
    id: 'signature',
    label: 'Signature',
    category: 'misc',
    fieldType: 'SIGNATURE',
    defaultLabel: 'Signature',
    icon: PenLine,
    badgeTone: 'misc',
  },
  {
    id: 'voice',
    label: 'Enregistrement vocal',
    category: 'misc',
    fieldType: 'VOICE',
    defaultLabel: 'Enregistrez un message vocal',
    icon: Mic,
    badgeTone: 'misc',
  },
  {
    id: 'submission_picker',
    label: 'Sélecteur de soumissions',
    category: 'misc',
    fieldType: 'SUBMISSION_PICKER',
    defaultLabel: 'Tapez votre question ici',
    icon: FileSearch,
    badgeTone: 'misc',
  },
  {
    id: 'subform',
    label: 'Sous-formulaire',
    category: 'misc',
    fieldType: 'SUBFORM',
    defaultLabel: 'Tapez votre question ici',
    icon: MessageSquare,
    badgeTone: 'misc',
  },
  {
    id: 'captcha',
    label: 'Captcha',
    category: 'misc',
    fieldType: 'CAPTCHA',
    defaultLabel: 'Veuillez vous authentifier via CAPTCHA',
    icon: ShieldCheck,
    badgeTone: 'misc',
  },
  {
    id: 'location',
    label: 'Coordonnées de localisation',
    category: 'misc',
    fieldType: 'LOCATION',
    defaultLabel: 'Coordonnées de localisation',
    icon: MapPin,
    badgeTone: 'misc',
  },
  {
    id: 'table',
    label: 'Tableau',
    category: 'misc',
    fieldType: 'TABLE',
    defaultLabel: 'Tapez votre question ici',
    icon: Table,
    badgeTone: 'misc',
  },

  // Navigation et mise en page
  {
    id: 'section',
    label: 'Effondrement de la section',
    category: 'layout',
    fieldType: 'SECTION_COLLAPSE',
    defaultLabel: 'Titre de la section',
    icon: SquareChevronDown,
    badgeTone: 'layout',
  },
  {
    id: 'divider',
    label: 'Séparateur',
    category: 'layout',
    fieldType: 'DISPLAY_DIVIDER',
    stub: true,
    defaultLabel: 'Séparateur',
    icon: Minus,
    badgeTone: 'layout',
  },
  {
    id: 'html',
    label: 'HTML',
    category: 'layout',
    fieldType: 'DISPLAY_HTML',
    stub: true,
    defaultLabel: '<p>Bloc HTML</p>',
    icon: Code,
    badgeTone: 'layout',
  },

  // Médias — mêmes libellés / icônes que la page de fin
  {
    id: 'image',
    label: 'Image',
    category: 'media',
    fieldType: 'DISPLAY_IMAGE',
    stub: true,
    defaultLabel: 'Image',
    icon: Image,
    badgeTone: 'media',
  },
  {
    id: 'video',
    label: 'Vidéo',
    category: 'media',
    fieldType: 'DISPLAY_VIDEO',
    stub: true,
    defaultLabel: 'Vidéo',
    icon: Clapperboard,
    badgeTone: 'media',
  },
  {
    id: 'pdf',
    label: 'Lecteur de PDF',
    category: 'media',
    fieldType: 'DISPLAY_PDF',
    stub: true,
    defaultLabel: 'PDF',
    icon: FileText,
    badgeTone: 'media',
  },
  {
    id: 'social',
    label: 'Réseaux sociaux',
    category: 'media',
    fieldType: 'DISPLAY_SOCIAL',
    stub: true,
    defaultLabel: 'Réseaux sociaux',
    icon: Share2,
    badgeTone: 'media',
  },

  // Fonctionnalités de page — même style / comportement que la page de fin
  {
    id: 'progress',
    label: 'Barre de progression',
    category: 'page',
    fieldType: 'PROGRESS_BAR',
    stub: true,
    defaultLabel: 'Progression',
    pageFeature: 'progress',
    icon: BarChart2,
    badgeTone: 'progress',
    fullWidth: true,
  },
  {
    id: 'payment_page',
    label: 'Page de paiement',
    category: 'page',
    fieldType: 'TEXT',
    stub: true,
    defaultLabel: 'Paiement',
    pageFeature: 'payment',
    icon: CreditCard,
    badgeTone: 'payment',
    fullWidth: true,
  },
  {
    id: 'scheduling_page',
    label: 'Page de planification',
    category: 'page',
    fieldType: 'TEXT',
    stub: true,
    defaultLabel: 'Planification',
    pageFeature: 'scheduling',
    icon: Calendar,
    badgeTone: 'scheduling',
    fullWidth: true,
  },
  {
    id: 'login_page',
    label: 'Page de connexion',
    category: 'page',
    fieldType: 'TEXT',
    defaultLabel: 'Connexion',
    pageFeature: 'login',
    icon: Lock,
    badgeTone: 'login',
    fullWidth: true,
  },
]

export const CATALOG_MIME = 'application/x-agenticforms-element'

export type ElementCatalogSection = {
  label: string
  elementIds: string[]
}

/** Page de réservation native — même sélection que Fillout (Booking page → Fields). */
export const BOOKING_PAGE_FIELD_SECTIONS: ElementCatalogSection[] = [
  {
    label: 'Fréquemment utilisé',
    elementIds: [
      'short_answer',
      'long_text',
      'multiple_choice',
      'checkboxes',
      'dropdown',
      'phone',
      'address',
      'checkbox',
      'multiselect',
    ],
  },
  {
    label: 'Afficher le texte',
    elementIds: ['h1', 'paragraph', 'image', 'divider'],
  },
]
