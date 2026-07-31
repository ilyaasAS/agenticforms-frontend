import type { FormPage, FormTheme } from '../../dashboard/forms/formData'
import { getCoverButtonText, getCoverLayout } from './coverTypes'
import { SafeCoverImage } from './SafeCoverImage'

type CoverCanvasProps = {
  page: FormPage
  theme: FormTheme
  onTitleChange: (title: string) => void
  onTitleBlur?: () => void
  onDescriptionChange: (description: string) => void
  onDescriptionBlur?: () => void
}

function MediaPanel({
  url,
  className = '',
}: {
  url?: string | null
  className?: string
}) {
  if (url) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <SafeCoverImage src={url} alt="" fill className="object-cover" />
      </div>
    )
  }
  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-slate-700/40 via-slate-800/50 to-slate-900/60 ${className}`}
      aria-hidden
    >
      <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center backdrop-blur-sm">
        <p className="text-sm font-medium text-white/70">Image</p>
        <p className="mt-1 text-xs text-white/40">Ajoutez une image dans Paramètres</p>
      </div>
    </div>
  )
}

function CoverContent({
  page,
  theme,
  align = 'center',
  showImageAboveTitle = true,
  onTitleChange,
  onTitleBlur,
  onDescriptionChange,
  onDescriptionBlur,
}: CoverCanvasProps & { align?: 'center' | 'left'; showImageAboveTitle?: boolean }) {
  const buttonLabel = getCoverButtonText(page)
  const textAlign = align === 'center' ? 'text-center' : 'text-left'
  const items = align === 'center' ? 'items-center' : 'items-start'

  return (
    <div className={`relative z-10 flex w-full max-w-md flex-col ${items} ${textAlign}`}>
      {showImageAboveTitle && page.imageAboveTitle ? (
        <SafeCoverImage
          src={page.imageAboveTitle}
          alt=""
          className="mb-5 max-h-28 w-auto max-w-full rounded-xl object-contain"
        />
      ) : null}
      <input
        value={page.title}
        onChange={(event) => onTitleChange(event.target.value)}
        onBlur={onTitleBlur}
        className={`w-full bg-transparent text-3xl font-semibold outline-none placeholder:opacity-40 ${textAlign}`}
        placeholder="Écrivez ici"
        style={{ color: theme.textColor }}
      />
      <textarea
        value={page.description ?? ''}
        onChange={(event) => onDescriptionChange(event.target.value)}
        onBlur={onDescriptionBlur}
        rows={2}
        className={`mt-3 w-full resize-none bg-transparent text-sm outline-none placeholder:opacity-50 ${textAlign}`}
        placeholder="Description (optionnel)"
        style={{ color: theme.mutedColor }}
      />
      <button
        type="button"
        className="mt-6 rounded-lg px-5 py-2.5 text-sm font-semibold"
        style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
      >
        {buttonLabel}
      </button>
    </div>
  )
}

export function CoverCanvas(props: CoverCanvasProps) {
  const { page } = props
  const layout = getCoverLayout(page)
  const coverImage = page.imageAboveTitle ?? page.coverMediaUrl ?? null

  if (layout === 'split-left') {
    return (
      <div className="flex h-full min-h-[420px] w-full overflow-hidden rounded-xl">
        <MediaPanel url={coverImage} className="w-1/2 min-h-[420px]" />
        <div className="flex w-1/2 items-center justify-center px-8 py-10">
          <CoverContent {...props} align="left" showImageAboveTitle={false} />
        </div>
      </div>
    )
  }

  if (layout === 'split-right') {
    return (
      <div className="flex h-full min-h-[420px] w-full overflow-hidden rounded-xl">
        <div className="flex w-1/2 items-center justify-center px-8 py-10">
          <CoverContent {...props} align="left" showImageAboveTitle={false} />
        </div>
        <MediaPanel url={coverImage} className="w-1/2 min-h-[420px]" />
      </div>
    )
  }

  // Layout « card » = image de fond plein écran (Fillout background cover)
  if (layout === 'card') {
    return (
      <div className="relative flex min-h-[420px] w-full items-center justify-center overflow-hidden rounded-xl">
        {coverImage ? (
          <SafeCoverImage src={coverImage} alt="" fill className="object-cover" />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950"
            aria-hidden
          />
        )}
        <div className="absolute inset-0 bg-black/35" aria-hidden />
        <div className="relative z-10 flex w-full items-center justify-center px-8 py-12">
          <CoverContent {...props} align="center" showImageAboveTitle={false} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex w-full items-center justify-center">
      <CoverContent {...props} align="center" showImageAboveTitle />
    </div>
  )
}
