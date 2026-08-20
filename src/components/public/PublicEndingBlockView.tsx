import type { EndingBlock } from '../builder/ending/endingTypes'
import {
  endingButtonContrastText,
  toVideoEmbedUrl,
} from '../builder/ending/endingTypes'
import { EndingPdfViewer } from '../builder/ending/EndingPdfViewer'
import { EndingSocialLinks } from '../builder/ending/EndingSocialLinks'
import {
  buildEndingHtmlSrcDoc,
  sanitizeCustomEndingHtml,
  sanitizeEndingHtml,
  scopedEndingCss,
} from '../builder/ending/sanitizeEndingHtml'
import { ensureHttpsRedirectUrl } from '../../forms/navigateFormStep'
import {
  isElementVisible,
  parseVisibilityLogic,
  type VisibilityEvalContext,
} from '../../forms/visibilityLogic'
import { resolveTemplateTokens, type CoverButtonResolveContext } from '../builder/cover/coverButtonText'
import type { FormTheme } from '../dashboard/forms/formData'

export type PublicEndingBlockViewProps = {
  block: EndingBlock
  theme: FormTheme
  /** Affiché pour le bloc principal « thanks ». */
  thanksTitle?: string
  thanksDescription?: string
  hideIcon?: boolean
  hideBranding?: boolean
  onRestart?: (options?: { restartFromPage?: boolean; restartPageId?: string }) => void
  visibilityCtx?: VisibilityEvalContext
  templateCtx?: CoverButtonResolveContext
}

/** Rendu public (lecture seule) d’un EndingBlock — page de fin & contentBlocks formulaire. */
export function PublicEndingBlockView({
  block,
  theme,
  thanksTitle = "Merci d'avoir répondu !",
  thanksDescription = 'Votre réponse a bien été enregistrée.',
  hideIcon = false,
  hideBranding = false,
  onRestart,
  visibilityCtx,
  templateCtx,
}: PublicEndingBlockViewProps) {
  function resolveText(value: string | null | undefined): string {
    if (!value) return ''
    return templateCtx ? resolveTemplateTokens(value, templateCtx) : value
  }
  if (
    !isElementVisible({
      hideAlways: block.hideAlways,
      hideMode: block.hideConditionMode,
      visibilityLogic: parseVisibilityLogic(block.visibilityLogic),
      ctx: visibilityCtx ?? { answers: {} },
    })
  ) {
    return null
  }

  const alignClass =
    block.alignment === 'left'
      ? 'text-left'
      : block.alignment === 'right'
        ? 'text-right'
        : block.alignment === 'justify'
          ? 'text-justify'
          : 'text-center'
  const widthClass = block.halfWidth ? 'w-full max-w-[50%]' : 'w-full'
  const levelClass =
    block.level === 'h1'
      ? 'text-3xl font-semibold'
      : block.level === 'h2'
        ? 'text-2xl font-semibold'
        : block.level === 'h3'
          ? 'text-xl font-semibold'
          : block.level === 'h4'
            ? 'text-lg font-semibold'
            : block.level === 'h5'
              ? 'text-base font-semibold'
              : 'text-base font-medium'

  if (block.type === 'thanks' || block.id === 'thanks-main') {
    return (
      <div className="mb-2 w-full text-center">
        {!hideIcon ? (
          <div
            className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full text-2xl text-white"
            style={{ backgroundColor: theme.buttonBg }}
          >
            ✓
          </div>
        ) : null}
        <h1
          className="text-3xl font-semibold [&_a]:text-inherit [&_a]:underline [&_br]:block"
          dangerouslySetInnerHTML={{ __html: sanitizeEndingHtml(resolveText(thanksTitle)) }}
        />
        <p
          className="mt-3 text-sm [&_a]:underline"
          style={{ color: theme.mutedColor }}
          dangerouslySetInnerHTML={{ __html: sanitizeEndingHtml(resolveText(thanksDescription)) }}
        />
        {!hideBranding ? (
          <a
            href="/"
            className="mt-6 inline-block rounded-lg px-4 py-2.5 text-sm font-semibold"
            style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
          >
            Créer le vôtre avec AgenticForms
          </a>
        ) : null}
      </div>
    )
  }

  if (block.type === 'divider') {
    const lineLabel = resolveText(block.text).trim()
    return (
      <div className={`my-4 ${widthClass}`}>
        {lineLabel ? (
          <div className="flex items-center gap-3">
            <div
              className="h-0 min-w-0 flex-1 border-t border-slate-200"
              style={{
                borderTopStyle: block.borderStyle ?? 'solid',
                borderTopWidth: 2,
              }}
            />
            <span
              className="max-w-[50%] shrink-0 truncate text-center text-xs font-medium"
              style={{ color: theme.mutedColor }}
            >
              {lineLabel}
            </span>
            <div
              className="h-0 min-w-0 flex-1 border-t border-slate-200"
              style={{
                borderTopStyle: block.borderStyle ?? 'solid',
                borderTopWidth: 2,
              }}
            />
          </div>
        ) : (
          <div
            className="w-full border-t border-slate-200"
            style={{
              borderTopStyle: block.borderStyle ?? 'solid',
              borderTopWidth: 2,
            }}
          />
        )}
      </div>
    )
  }

  if (block.type === 'banner') {
    const alertType = block.alertType ?? 'info'
    const tone =
      alertType === 'warning'
        ? {
            wrap: 'border-amber-300 bg-amber-50 text-amber-800',
            iconBg: 'bg-amber-500',
            mark: '!',
          }
        : alertType === 'error'
          ? {
              wrap: 'border-rose-300 bg-rose-50 text-rose-800',
              iconBg: 'bg-rose-500',
              mark: '×',
            }
          : alertType === 'success'
            ? {
                wrap: 'border-emerald-300 bg-emerald-50 text-emerald-800',
                iconBg: 'bg-emerald-500',
                mark: '✓',
              }
            : {
                wrap: 'border-sky-300 bg-sky-50 text-sky-800',
                iconBg: 'bg-sky-500',
                mark: 'i',
              }
    return (
      <div
        className={`mt-3 flex items-start gap-3 rounded-xl border px-3 py-3 text-left ${tone.wrap} ${widthClass}`}
      >
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${tone.iconBg}`}
          aria-hidden
        >
          {tone.mark}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {resolveText(block.text?.trim() || 'Titre de la bannière')}
          </p>
          {block.description?.trim() ? (
            <p className="mt-0.5 text-sm opacity-90">{resolveText(block.description.trim())}</p>
          ) : null}
        </div>
      </div>
    )
  }

  if (block.type === 'image') {
    const maxHeight = block.maxHeight && block.maxHeight > 0 ? block.maxHeight : 200
    const stretch = block.alignment === 'stretch'
    const imgClass = stretch
      ? 'block w-full rounded-xl object-cover'
      : 'inline-block max-w-full rounded-xl object-cover'
    const imgSrc = resolveText(block.src)
    const img = imgSrc ? (
      <img
        src={imgSrc}
        alt={block.alt || block.label || 'Image'}
        className={imgClass}
        style={{ maxHeight }}
      />
    ) : null
    if (!img) return null
    const link = resolveText(block.url).trim()
    return (
      <div className={`mt-3 ${alignClass} ${widthClass}`}>
        {link ? (
          <a
            href={ensureHttpsRedirectUrl(link) || link}
            target="_blank"
            rel="noopener noreferrer"
            className={stretch ? 'block w-full' : 'inline-block max-w-full'}
          >
            {img}
          </a>
        ) : (
          img
        )}
      </div>
    )
  }

  if (block.type === 'video') {
    const embedUrl = toVideoEmbedUrl(resolveText(block.src) || resolveText(block.url))
    if (!embedUrl) return null
    const maxHeight = block.maxHeight && block.maxHeight > 0 ? block.maxHeight : 250
    return (
      <div className={`mt-3 ${alignClass} ${widthClass}`}>
        <div
          className="overflow-hidden rounded-xl bg-black shadow-sm ring-1 ring-black/10"
          style={{ maxHeight }}
        >
          <iframe
            title={block.alt || block.label || 'Vidéo'}
            src={embedUrl}
            className="block w-full border-0"
            style={{ height: maxHeight }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    )
  }

  if (block.type === 'pdf_viewer') {
    const maxHeight = block.maxHeight && block.maxHeight > 0 ? block.maxHeight : 400
    const pdfSrc = resolveText(block.src || block.url).trim()
    if (!pdfSrc) return null
    return (
      <div className={`mt-3 ${alignClass} ${widthClass}`}>
        <EndingPdfViewer
          src={pdfSrc}
          maxHeight={maxHeight}
          fileName={block.alt || undefined}
        />
      </div>
    )
  }

  if (block.type === 'social') {
    const links = block.socialLinks ?? []
    if (links.length === 0) return null
    return (
      <div className={`mt-3 ${widthClass}`}>
        <EndingSocialLinks
          links={links}
          alignment={block.alignment}
          color={block.buttonColor}
          iconStyle={block.iconStyle}
          interactive
        />
      </div>
    )
  }

  if (block.type === 'html') {
    const allowScripts = block.allowScripts === true
    const useIframe = block.renderInIframe !== false
    const srcDoc = buildEndingHtmlSrcDoc(block.html ?? '', block.css, allowScripts)
    const safeHtml = sanitizeCustomEndingHtml(block.html ?? '')
    const scopeClass = `eh-${block.id.replace(/[^a-zA-Z0-9_-]/g, '')}`
    const cssText = scopedEndingCss(block.css ?? '', scopeClass)
    return (
      <div className={`mt-3 ${alignClass} ${widthClass}`}>
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5">
          {useIframe ? (
            <iframe
              key={`${block.id}-${srcDoc.length}-${(block.css ?? '').length}`}
              title="HTML personnalisé"
              sandbox={
                allowScripts
                  ? 'allow-scripts allow-popups allow-forms'
                  : 'allow-popups allow-forms'
              }
              srcDoc={srcDoc}
              className="block min-h-[72px] w-full border-0 bg-white"
            />
          ) : (
            <div
              className={`${scopeClass} px-3 py-3 text-sm [&_img]:max-w-full`}
              style={{ color: theme.textColor }}
            >
              {cssText ? <style>{cssText}</style> : null}
              <div
                dangerouslySetInnerHTML={{
                  __html:
                    safeHtml ||
                    '<p style="margin:0;text-align:center;font-style:italic;">« Zone HTML personnalisée »</p>',
                }}
              />
            </div>
          )}
        </div>
      </div>
    )
  }

  if (block.type === 'fill_again') {
    const bg = block.buttonColor?.trim() || theme.buttonBg
    const fg = block.buttonColor?.trim()
      ? endingButtonContrastText(bg)
      : theme.buttonText
    const stretch = block.alignment === 'stretch'
    return (
      <div className={`mt-4 ${alignClass} ${widthClass}`}>
        <button
          type="button"
          onClick={() =>
            onRestart?.({
              restartFromPage: block.restartFromPage === true,
              restartPageId: block.restartPageId,
            })
          }
          className={`rounded-full px-5 py-2.5 text-sm font-semibold ${
            stretch ? 'inline-flex w-full items-center justify-center' : 'inline-block'
          }`}
          style={{ backgroundColor: bg, color: fg }}
        >
          {resolveText(block.buttonText || block.text || block.label || 'Remplir à nouveau')}
        </button>
      </div>
    )
  }

  if (
    block.type === 'url_button' ||
    block.type === 'cta' ||
    block.type === 'send_response' ||
    block.type === 'download_pdf'
  ) {
    const bg = block.buttonColor?.trim() || theme.buttonBg
    const fg = block.buttonColor?.trim()
      ? endingButtonContrastText(bg)
      : theme.buttonText
    const stretch = block.alignment === 'stretch'
    const href = resolveText(block.url).trim() || '#'
    const openNew =
      block.type === 'url_button' && block.openInNewTab === true && href !== '#'
    return (
      <div className={`mt-4 ${alignClass} ${widthClass}`}>
        <a
          href={href}
          {...(openNew ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className={`rounded-full px-5 py-2.5 text-sm font-semibold ${
            stretch ? 'inline-flex w-full items-center justify-center' : 'inline-block'
          }`}
          style={{ backgroundColor: bg, color: fg }}
        >
          {resolveText(block.buttonText || block.text || block.label || 'Bouton')}
        </a>
      </div>
    )
  }

  return (
    <div className={`mt-3 space-y-1 ${alignClass} ${widthClass}`}>
      <div
        className={`${levelClass} [&_a]:underline [&_ul]:!my-1 [&_ul]:!list-inside [&_ul]:!list-disc [&_ol]:!my-1 [&_ol]:!list-inside [&_ol]:!list-decimal [&_li]:!list-item [&_li]:my-0.5`}
        style={{ color: theme.textColor }}
        dangerouslySetInnerHTML={{
          __html: sanitizeEndingHtml(
            resolveText(block.text?.trim() || block.label?.trim() || block.type),
          ),
        }}
      />
      {block.description?.trim() &&
      (block.type === 'heading' || block.type === 'title') ? (
        <div
          className="text-sm font-normal [&_a]:underline"
          style={{ color: theme.mutedColor }}
          dangerouslySetInnerHTML={{
            __html: sanitizeEndingHtml(resolveText(block.description.trim())),
          }}
        />
      ) : null}
    </div>
  )
}
