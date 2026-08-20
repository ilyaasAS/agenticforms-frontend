import { Clapperboard, FileText, Image as ImageIcon } from 'lucide-react'

import type { FieldType } from '../../../forms/types'
import type { FormQuestion } from '../../dashboard/forms/formData'
import { EndingSocialLinks } from '../ending/EndingSocialLinks'
import { createDefaultSocialLinks } from '../ending/socialPlatforms'

type FormFieldDisplayPreviewProps = {
  question: FormQuestion
  fieldType: FieldType
  textColor: string
  mutedColor: string
  accentColor: string
}

/**
 * Aperçu canvas pour les briques déjà faites sur la page de fin
 * (titre, bannière, médias, séparateur, HTML, réseaux…).
 */
export function FormFieldDisplayPreview({
  question,
  fieldType,
  textColor,
  mutedColor,
  accentColor,
}: FormFieldDisplayPreviewProps) {
  const label = question.texte_question

  switch (fieldType) {
    case 'DISPLAY_H1':
    case 'DISPLAY_HEADING':
      return (
        <p className="text-3xl font-semibold tracking-tight" style={{ color: textColor }}>
          {label || 'Nouveau titre'}
        </p>
      )
    case 'DISPLAY_PARAGRAPH':
      return (
        <p className="text-base leading-relaxed" style={{ color: mutedColor }}>
          {label || 'Écrire un paragraphe…'}
        </p>
      )
    case 'DISPLAY_BANNER':
      return (
        <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sky-900">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500 text-xs font-bold text-white">
            i
          </span>
          <p className="text-sm font-medium">{label || 'Message de bannière'}</p>
        </div>
      )
    case 'DISPLAY_DIVIDER':
      return <div className="my-1 h-px w-full bg-slate-200" aria-hidden />
    case 'DISPLAY_HTML':
      return (
        <div
          className="rounded-lg border border-dashed px-3 py-4 font-mono text-xs"
          style={{ borderColor: `${accentColor}55`, color: mutedColor }}
        >
          {label || '<p>Bloc HTML</p>'}
        </div>
      )
    case 'DISPLAY_IMAGE':
      return (
        <div
          className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed"
          style={{ borderColor: `${accentColor}66`, color: mutedColor }}
        >
          <ImageIcon size={28} strokeWidth={1.75} style={{ color: accentColor }} />
          <p className="text-sm font-medium" style={{ color: textColor }}>
            {label || 'Image'}
          </p>
          <p className="text-xs">Cliquez pour configurer (paramètres à venir)</p>
        </div>
      )
    case 'DISPLAY_VIDEO':
      return (
        <div
          className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed"
          style={{ borderColor: `${accentColor}66`, color: mutedColor }}
        >
          <Clapperboard size={28} strokeWidth={1.75} style={{ color: accentColor }} />
          <p className="text-sm font-medium" style={{ color: textColor }}>
            {label || 'Vidéo'}
          </p>
          <p className="text-xs">Cliquez pour configurer (paramètres à venir)</p>
        </div>
      )
    case 'DISPLAY_PDF':
      return (
        <div
          className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed"
          style={{ borderColor: `${accentColor}66`, color: mutedColor }}
        >
          <FileText size={28} strokeWidth={1.75} style={{ color: accentColor }} />
          <p className="text-sm font-medium" style={{ color: textColor }}>
            {label || 'Lecteur de PDF'}
          </p>
          <p className="text-xs">Cliquez pour configurer (paramètres à venir)</p>
        </div>
      )
    case 'DISPLAY_SOCIAL':
      return (
        <div className="flex flex-col items-center gap-2 py-2">
          <EndingSocialLinks
            links={createDefaultSocialLinks()}
            alignment="center"
            color={accentColor}
            iconStyle="solid"
            interactive={false}
          />
          <p className="text-xs" style={{ color: mutedColor }}>
            {label || 'Réseaux sociaux'}
          </p>
        </div>
      )
    default:
      return null
  }
}

export function isDisplayFieldType(fieldType: FieldType): boolean {
  return (
    fieldType === 'DISPLAY_H1' ||
    fieldType === 'DISPLAY_HEADING' ||
    fieldType === 'DISPLAY_PARAGRAPH' ||
    fieldType === 'DISPLAY_BANNER' ||
    fieldType === 'DISPLAY_DIVIDER' ||
    fieldType === 'DISPLAY_HTML' ||
    fieldType === 'DISPLAY_IMAGE' ||
    fieldType === 'DISPLAY_VIDEO' ||
    fieldType === 'DISPLAY_PDF' ||
    fieldType === 'DISPLAY_SOCIAL'
  )
}
