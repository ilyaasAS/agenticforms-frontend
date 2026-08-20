import {
  BookOpen,
  Calendar,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Lock,
  type LucideIcon,
} from 'lucide-react'
import { pageTypeOptions, type FormPageType } from '../../dashboard/forms/formData'

/** Mêmes glyphes que le menu « Ajouter une page ». */
export const PAGE_TYPE_ICONS: Record<FormPageType, LucideIcon> = {
  form: FileText,
  cover: BookOpen,
  ending: CheckCircle2,
  review: Eye,
  payment: CreditCard,
  login: Lock,
  scheduling: Calendar,
}

export function pageTypeIconMeta(type: string): {
  Icon: LucideIcon
  iconBg: string
  label: string
} {
  const option = pageTypeOptions.find((item) => item.type === type)
  const typed = (option?.type ?? 'form') as FormPageType
  return {
    Icon: PAGE_TYPE_ICONS[typed] ?? FileText,
    iconBg: option?.iconBg ?? 'bg-slate-100 text-slate-600',
    label: option?.label ?? type,
  }
}

type PageTypeGlyphProps = {
  type: string
  iconSize?: number
  className?: string
}

/** Pastille colorée + icône — identique au menu « Choisir un type de page ». */
export function PageTypeGlyph({ type, iconSize = 16, className = 'h-7 w-7' }: PageTypeGlyphProps) {
  const { Icon, iconBg } = pageTypeIconMeta(type)
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-lg ${iconBg} ${className}`}
      aria-hidden
    >
      <Icon size={iconSize} strokeWidth={2} />
    </span>
  )
}
