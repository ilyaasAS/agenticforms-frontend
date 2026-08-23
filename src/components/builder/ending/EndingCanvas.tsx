import { useEffect, useState, type DragEvent, type MouseEvent, type ReactNode } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Globe,
  GripVertical,
  Info,
  RotateCcw,
  Settings,
  Trash2,
  User,
  Video,
  XCircle,
} from 'lucide-react'
import type { FormPage, FormQuestion, FormTheme } from '../../dashboard/forms/formData'
import {
  ENDING_ELEMENT_CATALOG,
  ENDING_ELEMENT_MIME,
  ENDING_MAIN_BLOCK_ID,
  createEndingBlock,
  createThanksBlock,
  endingButtonContrastText,
  isThanksBlock,
  normalizeEndingConfig,
  toVideoEmbedUrl,
  type EndingAlertType,
  type EndingBlock,
  type EndingConfig,
} from './endingTypes'
import { EndingInlineRichText } from './EndingInlineRichText'
import { EndingPdfViewer } from './EndingPdfViewer'
import { EndingSocialLinks } from './EndingSocialLinks'
import {
  buildEndingHtmlSrcDoc,
  sanitizeCustomEndingHtml,
  scopedEndingCss,
} from './sanitizeEndingHtml'
import { ImagePickerModal } from '../cover/ImagePickerModal'
import { ReferenceTextInput } from '../logic/ReferenceTextInput'
import type { Calculation } from '../logic/types'
import { normalizePaymentConfig } from '../payment/paymentTypes'
import { PaymentReceiptCard } from '../payment/PaymentReceiptCard'
import {
  nativeLocationLabel,
  parseSchedulingMeta,
} from '../scheduling/schedulingMeta'
import { ConfirmActionModal } from '../../ui/ConfirmActionModal'

export type EndingCanvasProps = {
  page: FormPage
  endingConfig: EndingConfig
  theme: FormTheme
  questions?: FormQuestion[]
  pages?: FormPage[]
  calculations?: Calculation[]
  settingsBlockId?: string | null
  onChangePage: (patch: Partial<FormPage>) => void
  onChangeConfig: (next: EndingConfig) => void
  onOpenSettings: (blockId: string) => void
  onCloseSettings?: () => void
  onAddBlock: (elementType: string) => void
}

function catalogLabel(type: string): string {
  if (type === 'thanks') return 'Merci'
  return ENDING_ELEMENT_CATALOG.find((item) => item.id === type)?.label ?? type
}

function alignmentClass(alignment?: EndingBlock['alignment']): string {
  if (alignment === 'left') return 'text-left'
  if (alignment === 'right') return 'text-right'
  if (alignment === 'justify') return 'text-justify'
  if (alignment === 'stretch') return 'text-center'
  return 'text-center'
}


function levelClass(level?: EndingBlock['level']): string {
  switch (level) {
    case 'h1':
      return 'text-3xl font-semibold'
    case 'h2':
      return 'text-2xl font-semibold'
    case 'h3':
      return 'text-xl font-semibold'
    case 'h4':
      return 'text-lg font-semibold'
    case 'h5':
      return 'text-base font-semibold'
    case 'body':
    default:
      return 'text-base font-medium'
  }
}

function bannerTone(alertType?: EndingAlertType): {
  wrap: string
  icon: typeof Info
  iconWrap: string
} {
  switch (alertType) {
    case 'warning':
      return {
        wrap: 'border-amber-300 bg-amber-50 text-amber-800',
        icon: AlertTriangle,
        iconWrap: 'bg-amber-500 text-white',
      }
    case 'error':
      return {
        wrap: 'border-rose-300 bg-rose-50 text-rose-800',
        icon: XCircle,
        iconWrap: 'bg-rose-500 text-white',
      }
    case 'success':
      return {
        wrap: 'border-emerald-300 bg-emerald-50 text-emerald-800',
        icon: CheckCircle2,
        iconWrap: 'bg-emerald-500 text-white',
      }
    case 'info':
    default:
      return {
        wrap: 'border-sky-300 bg-sky-50 text-sky-800',
        icon: Info,
        iconWrap: 'bg-sky-500 text-white',
      }
  }
}

export function SecondaryBlockPreview({
  block,
  theme,
  questions = [],
  pages = [],
  calculations = [],
  onUpdate,
  onPickImage,
}: {
  block: EndingBlock
  theme: FormTheme
  questions?: FormQuestion[]
  pages?: FormPage[]
  calculations?: Calculation[]
  onUpdate: (patch: Partial<EndingBlock>) => void
  onPickImage?: () => void
}) {
  const align = alignmentClass(block.alignment)
  const typeLabel = catalogLabel(block.type)

  if (block.type === 'divider') {
    const lineLabel = block.text?.trim() ?? ''
    return (
      <div className={`py-2 ${block.hideAlways ? 'opacity-40' : ''}`}>
        {block.hideAlways ? (
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Masqué
          </p>
        ) : null}
        {lineLabel ? (
          <div className="flex items-center gap-3">
            <div
              className="h-0 min-w-0 flex-1 border-t border-slate-300"
              style={{ borderTopStyle: block.borderStyle ?? 'solid', borderTopWidth: 2 }}
            />
            <span
              className="max-w-[50%] shrink-0 truncate text-center text-xs font-medium"
              style={{ color: theme.mutedColor }}
            >
              {lineLabel}
            </span>
            <div
              className="h-0 min-w-0 flex-1 border-t border-slate-300"
              style={{ borderTopStyle: block.borderStyle ?? 'solid', borderTopWidth: 2 }}
            />
          </div>
        ) : (
          <div
            className="w-full border-t border-slate-300"
            style={{ borderTopStyle: block.borderStyle ?? 'solid', borderTopWidth: 2 }}
          />
        )}
      </div>
    )
  }

  if (block.type === 'banner') {
    const tone = bannerTone(block.alertType)
    const Icon = tone.icon
    const reference = {
      questions,
      pages,
      calculations,
    }
    return (
      <div
        className={`flex items-start gap-3 rounded-xl border px-3 py-3 text-left ${tone.wrap} ${
          block.hideAlways ? 'opacity-40' : ''
        }`}
      >
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${tone.iconWrap}`}
          aria-hidden
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
        </span>
        <div className="min-w-0 flex-1">
          <ReferenceTextInput
            value={block.text ?? ''}
            onChange={(text) => onUpdate({ text })}
            onClick={(event) => event.stopPropagation()}
            placeholder="Titre de la bannière"
            className="w-full bg-transparent text-sm font-semibold outline-none placeholder:opacity-60"
            reference={reference}
          />
          <ReferenceTextInput
            value={block.description ?? ''}
            onChange={(description) => onUpdate({ description })}
            onClick={(event) => event.stopPropagation()}
            placeholder="Une description"
            className="mt-0.5 w-full bg-transparent text-sm outline-none placeholder:opacity-60"
            reference={reference}
          />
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
    return (
      <div className={`${align} ${block.hideAlways ? 'opacity-40' : ''}`}>
        {block.hideAlways ? (
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Masqué
          </p>
        ) : null}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            onPickImage?.()
          }}
          className={`group relative overflow-hidden rounded-xl ${
            stretch ? 'block w-full' : 'inline-block max-w-full'
          } ${block.src ? '' : 'border border-dashed border-slate-300 bg-slate-100'}`}
          style={block.src ? undefined : { minHeight: Math.min(maxHeight, 160) }}
          aria-label="Changer l'image"
        >
          {block.src ? (
            <img
              src={block.src}
              alt={block.alt || typeLabel}
              className={imgClass}
              style={{ maxHeight }}
            />
          ) : (
            <div
              className="flex items-center justify-center px-4"
              style={{ height: Math.min(maxHeight, 160) }}
            >
              <span className="text-sm font-medium text-[#2563eb]">Changer l&apos;image</span>
            </div>
          )}
          {block.src ? (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/45 opacity-0 transition group-hover:opacity-100">
              <span className="rounded-lg bg-white/95 px-3 py-1.5 text-sm font-semibold text-slate-800 shadow">
                Changer l&apos;image
              </span>
            </span>
          ) : null}
        </button>
      </div>
    )
  }

  if (block.type === 'video') {
    const embedUrl = toVideoEmbedUrl(block.src || block.url)
    const maxHeight = block.maxHeight && block.maxHeight > 0 ? block.maxHeight : 250
    return (
      <div className={`${align} ${block.hideAlways ? 'opacity-40' : ''}`}>
        {block.hideAlways ? (
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Masqué
          </p>
        ) : null}
        {embedUrl ? (
          <div
            className="overflow-hidden rounded-xl bg-black shadow-sm ring-1 ring-black/10"
            style={{ maxHeight }}
          >
            <iframe
              title={block.alt || 'Vidéo'}
              src={embedUrl}
              className="block w-full border-0"
              style={{ height: maxHeight }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 text-center"
            style={{ height: maxHeight }}
          >
            <p className="text-sm text-slate-500">
              {(block.src || block.url)?.trim()
                ? 'URL non reconnue. Collez un lien YouTube ou Vimeo complet.'
                : 'Ajoutez une URL YouTube ou Vimeo dans les paramètres'}
            </p>
            <p className="text-[11px] text-slate-400">
              Ex. https://www.youtube.com/watch?v=…
            </p>
          </div>
        )}
      </div>
    )
  }

  if (block.type === 'pdf_viewer') {
    const maxHeight = block.maxHeight && block.maxHeight > 0 ? block.maxHeight : 400
    return (
      <div className={`${align} ${block.hideAlways ? 'opacity-40' : ''}`}>
        {block.hideAlways ? (
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Masqué
          </p>
        ) : null}
        <EndingPdfViewer
          src={block.src || block.url}
          maxHeight={maxHeight}
          fileName={block.alt || undefined}
        />
      </div>
    )
  }

  if (block.type === 'social') {
    return (
      <div className={`${align} ${block.hideAlways ? 'opacity-40' : ''}`}>
        {block.hideAlways ? (
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Masqué
          </p>
        ) : null}
        <EndingSocialLinks
          links={block.socialLinks ?? []}
          alignment={block.alignment}
          color={block.buttonColor}
          iconStyle={block.iconStyle}
          interactive={false}
        />
      </div>
    )
  }

  if (block.type === 'html') {
    const useIframe = block.renderInIframe !== false
    const srcDoc = buildEndingHtmlSrcDoc(block.html ?? '', block.css, false)
    const previewHtml = sanitizeCustomEndingHtml(block.html ?? '')
    const scopeClass = `eh-${block.id.replace(/[^a-zA-Z0-9_-]/g, '')}`
    const cssText = scopedEndingCss(block.css ?? '', scopeClass)
    return (
      <div className={`${align} ${block.hideAlways ? 'opacity-40' : ''}`}>
        {block.hideAlways ? (
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Masqué
          </p>
        ) : null}
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5">
          {useIframe ? (
            <iframe
              key={`${block.id}-html-${srcDoc}`}
              title="Aperçu HTML"
              sandbox=""
              srcDoc={srcDoc}
              className="block min-h-[72px] w-full border-0 bg-white"
            />
          ) : (
            <div className={`${scopeClass} px-3 py-3 text-sm text-slate-800 [&_img]:max-w-full`}>
              {cssText ? <style>{cssText}</style> : null}
              <div
                dangerouslySetInnerHTML={{
                  __html:
                    previewHtml ||
                    '<p style="margin:0;text-align:center;font-style:italic;color:#64748b;">« Zone HTML personnalisée »</p>',
                }}
              />
            </div>
          )}
        </div>
      </div>
    )
  }

  if (
    block.type === 'url_button' ||
    block.type === 'cta' ||
    block.type === 'send_response' ||
    block.type === 'fill_again' ||
    block.type === 'download_pdf'
  ) {
    const bg = block.buttonColor?.trim() || theme.buttonBg
    const fg = block.buttonColor?.trim() ? endingButtonContrastText(bg) : theme.buttonText
    const stretch = block.alignment === 'stretch'
    return (
      <div className={`${align} ${block.hideAlways ? 'opacity-40' : ''}`}>
        {block.hideAlways ? (
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Masqué
          </p>
        ) : null}
        <button
          type="button"
          className={`rounded-full px-5 py-2.5 text-sm font-semibold ${
            stretch ? 'w-full' : 'inline-block'
          }`}
          style={{ backgroundColor: bg, color: fg }}
        >
          {block.buttonText || block.text || typeLabel}
        </button>
      </div>
    )
  }

  return (
    <div className={`${align} ${block.hideAlways ? 'opacity-40' : ''}`}>
      {block.hideAlways ? (
        <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
          Masqué
        </p>
      ) : null}
      {block.type === 'heading' || block.type === 'title' || block.type === 'paragraph' ? (
        <div className="relative">
          <EndingInlineRichText
            variant="heading"
            value={block.text ?? ''}
            onChange={(text) => onUpdate({ text })}
            level={block.level ?? (block.type === 'paragraph' ? 'body' : 'h1')}
            onLevelChange={(nextLevel) => onUpdate({ level: nextLevel })}
            alignment={block.alignment ?? 'center'}
            onAlignmentChange={(nextAlign) => onUpdate({ alignment: nextAlign })}
            aria-label={typeLabel}
            placeholder="Tapez ici, utilisez @ pour les références"
            multiline
            className={`w-full ${levelClass(block.level ?? (block.type === 'paragraph' ? 'body' : 'h1'))} ${align}`}
            style={{ color: theme.textColor }}
            referenceQuestions={questions}
            referencePages={pages}
            referenceCalculations={calculations}
          />
          {block.type === 'heading' || block.type === 'title' ? (
            <EndingInlineRichText
              variant="heading"
              value={block.description ?? ''}
              onChange={(description) => onUpdate({ description })}
              level="body"
              alignment={block.alignment ?? 'center'}
              aria-label="Sous-titre"
              placeholder="Description (optionnel)"
              multiline
              className={`mt-1 w-full text-sm font-normal ${align}`}
              style={{ color: theme.mutedColor }}
              referenceQuestions={questions}
              referencePages={pages}
              referenceCalculations={calculations}
            />
          ) : null}
        </div>
      ) : (
        <input
          value={block.text ?? block.label ?? typeLabel}
          onChange={(event) => onUpdate({ text: event.target.value })}
          className={`w-full bg-transparent outline-none ${levelClass(block.level)} ${align}`}
          style={{ color: theme.textColor }}
        />
      )}
    </div>
  )
}

/** Indicateur de dépôt : ligne + pastille « Déposer ici » (couleur = accent du thème). */
function DropZone({
  active,
  accentColor,
  accentText = '#ffffff',
  onDragOver,
  onDrop,
  onBlankClick,
}: {
  active?: boolean
  accentColor: string
  accentText?: string
  onDragOver: (event: DragEvent) => void
  onDrop: (event: DragEvent) => void
  onBlankClick?: () => void
}) {
  return (
    <div
      className={`relative flex items-center justify-center transition-all ${
        active ? 'my-1 h-10' : 'h-3'
      }`}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={() => onBlankClick?.()}
    >
      {active ? (
        <>
          <div
            className="absolute inset-x-2 top-1/2 h-0.5 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
          <span
            className="relative z-10 rounded-md px-2 py-0.5 text-[10px] font-medium shadow"
            style={{ backgroundColor: accentColor, color: accentText }}
          >
            Déposer ici
          </span>
        </>
      ) : null}
    </div>
  )
}

function BlockChrome({
  blockId,
  selected,
  dragging,
  accentColor,
  children,
  leftChrome,
  rightChrome,
  onSelect,
}: {
  blockId: string
  selected: boolean
  dragging?: boolean
  accentColor: string
  children: ReactNode
  leftChrome: ReactNode
  rightChrome: ReactNode
  onSelect: () => void
}) {
  const [hovered, setHovered] = useState(false)
  // Fillout : survol → cadre + poignée ; clic → + options à droite
  const showOutline = hovered || selected
  const showGrip = hovered || selected
  const showActions = selected && !dragging

  return (
    <div
      data-ending-block={blockId}
      className={`relative ${dragging ? 'opacity-50' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Cadre de sélection : englobe la poignée (gauche) + le contenu — style Fillout */}
      <div
        className={`flex items-stretch rounded-xl border transition ${
          showOutline ? 'ring-1' : 'border-transparent'
        }`}
        style={
          showOutline
            ? { borderColor: accentColor, boxShadow: `0 0 0 1px ${accentColor}33` }
            : undefined
        }
        onClick={(event) => {
          event.stopPropagation()
          onSelect()
        }}
      >
        <div
          data-ending-toolbar
          className={`flex w-7 shrink-0 items-center self-center pl-1 transition ${
            showGrip ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
          onClick={(event) => event.stopPropagation()}
        >
          {leftChrome}
        </div>

        <div className="min-w-0 flex-1 px-8 py-8 sm:px-12 sm:py-10">{children}</div>
      </div>

      {/* Options à droite : uniquement quand le bloc est cliqué / sélectionné */}
      <div
        data-ending-toolbar
        className={`absolute top-2 left-full z-[60] ml-2 transition ${
          showActions ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        {rightChrome}
      </div>
    </div>
  )
}

export function EndingCanvas({
  page,
  endingConfig,
  theme,
  questions = [],
  pages: formPages = [],
  calculations = [],
  settingsBlockId = null,
  onChangePage,
  onChangeConfig,
  onOpenSettings,
  onCloseSettings,
  onAddBlock,
}: EndingCanvasProps) {
  const config = normalizeEndingConfig(endingConfig)
  const blocks = config.blocks ?? []
  const hasThanks = blocks.some((block) => isThanksBlock(block))

  const schedulingPage = formPages.find((item) => item.type === 'scheduling')
  const schedulingMeta = schedulingPage
    ? parseSchedulingMeta(schedulingPage.description)
    : null
  const paymentPage = formPages.find((item) => item.type === 'payment')
  const paymentConfig = paymentPage
    ? normalizePaymentConfig(paymentPage.paymentConfig)
    : null

  const [dragBlockId, setDragBlockId] = useState<string | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  /** Sélection Fillout : barre visible au clic, jusqu’à un clic ailleurs. */
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [imagePickerBlockId, setImagePickerBlockId] = useState<string | null>(null)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

  function clearSelection() {
    setSelectedBlockId(null)
    onCloseSettings?.()
  }

  function selectBlock(blockId: string) {
    setSelectedBlockId(blockId)
    if (settingsBlockId && settingsBlockId !== blockId) {
      onCloseSettings?.()
    }
  }

  function isBlockSelected(blockId: string): boolean {
    return selectedBlockId === blockId || settingsBlockId === blockId
  }

  // Clic n’importe où hors du bloc sélectionné (espace blanc éditeur, etc.) → ferme la barre.
  useEffect(() => {
    if (!selectedBlockId && !settingsBlockId) return

    function onPointerDown(event: PointerEvent) {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('[data-ending-block]')) return
      if (target.closest('[data-ending-toolbar]')) return
      if (target.closest('[data-ending-settings-panel]')) return
      // Modales HTML/CSS (portal hors du panneau) — ne pas fermer / annuler l’enregistrement
      if (target.closest('[data-ending-code-modal]')) return
      if (target.closest('[data-conditional-logic-builder]')) return
      if (target.closest('[role="dialog"][aria-modal="true"]')) return
      clearSelection()
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [selectedBlockId, settingsBlockId, onCloseSettings])

  function commitBlocks(nextBlocks: EndingBlock[]) {
    const hasThanksBlock = nextBlocks.some((block) => isThanksBlock(block))
    onChangeConfig(
      normalizeEndingConfig({
        ...config,
        blocks: nextBlocks,
        hideMainBlock: !hasThanksBlock,
      }),
    )
  }

  function commitConfig(patch: Partial<EndingConfig>) {
    onChangeConfig(normalizeEndingConfig({ ...config, ...patch }))
  }

  function reorderBlocks(fromId: string, toIndex: number) {
    const from = blocks.findIndex((block) => block.id === fromId)
    if (from < 0) return
    const next = [...blocks]
    const [moved] = next.splice(from, 1)
    let insertAt = toIndex
    if (from < toIndex) insertAt -= 1
    insertAt = Math.max(0, Math.min(insertAt, next.length))
    next.splice(insertAt, 0, moved)
    commitBlocks(next)
  }

  function insertCatalogAt(elementType: string, index: number) {
    if (
      elementType === 'payment_page' ||
      elementType === 'login_page' ||
      elementType === 'scheduling_page' ||
      elementType === 'progress_bar'
    ) {
      onAddBlock(elementType)
      return
    }
    const catalog = ENDING_ELEMENT_CATALOG.find((item) => item.id === elementType)
    if (!catalog) {
      onAddBlock(elementType)
      return
    }
    const block = createEndingBlock(catalog.id, { label: catalog.label })
    const next = [...blocks]
    next.splice(Math.max(0, Math.min(index, next.length)), 0, block)
    commitBlocks(next)
  }

  function updateSecondaryBlock(blockId: string, patch: Partial<EndingBlock>) {
    if (blockId === ENDING_MAIN_BLOCK_ID) return
    commitBlocks(
      blocks.map((block) => (block.id === blockId ? { ...block, ...patch } : block)),
    )
  }

  function resetMainBlock(event?: MouseEvent) {
    event?.preventDefault()
    event?.stopPropagation()
    setResetConfirmOpen(true)
  }

  function applyResetMainBlock() {
    onChangePage({
      title: 'Merci',
      description: 'Créé avec AgenticForms, la façon simple de faire des formulaires puissants.',
    })
    commitConfig({
      blocks: [createThanksBlock()],
      hideIcon: false,
      hideBranding: false,
      hideMainBlock: false,
    })
    setSelectedBlockId(ENDING_MAIN_BLOCK_ID)
    onCloseSettings?.()
    setResetConfirmOpen(false)
  }

  /** Supprime uniquement le bloc Merci — les autres restent, ordre conservé. */
  function deleteMainBlock(event?: MouseEvent) {
    event?.preventDefault()
    event?.stopPropagation()
    if (typeof event?.nativeEvent?.stopImmediatePropagation === 'function') {
      event.nativeEvent.stopImmediatePropagation()
    }
    commitConfig({
      blocks: blocks.filter((block) => !isThanksBlock(block)),
      hideMainBlock: true,
    })
    setSelectedBlockId(null)
    if (settingsBlockId === ENDING_MAIN_BLOCK_ID) onCloseSettings?.()
  }

  function restoreMainBlock() {
    commitConfig({
      blocks: [createThanksBlock(), ...blocks.filter((block) => !isThanksBlock(block))],
      hideMainBlock: false,
    })
    setSelectedBlockId(ENDING_MAIN_BLOCK_ID)
  }

  function deleteSecondaryBlock(blockId: string) {
    commitBlocks(blocks.filter((block) => block.id !== blockId))
    if (selectedBlockId === blockId) setSelectedBlockId(null)
    if (settingsBlockId === blockId) onCloseSettings?.()
  }

  /** Duplique un élément catalogue (inséré juste après l’original). */
  function duplicateBlock(blockId: string) {
    const index = blocks.findIndex((block) => block.id === blockId)
    if (index < 0) return
    const source = blocks[index]
    if (isThanksBlock(source)) return

    const copy = createEndingBlock(source.type, {
      label: source.label,
      text: source.text,
      description: source.description,
      url: source.url,
      alignment: source.alignment,
      level: source.level,
      src: source.src,
      alt: source.alt,
      html: source.html,
      css: source.css,
      allowScripts: source.allowScripts,
      renderInIframe: source.renderInIframe,
      buttonText: source.buttonText,
      buttonColor: source.buttonColor,
      openInNewTab: source.openInNewTab,
      restartFromPage: source.restartFromPage,
      restartPageId: source.restartPageId,
      borderStyle: source.borderStyle,
      alertType: source.alertType,
      halfWidth: source.halfWidth,
      maxHeight: source.maxHeight,
      hideAlways: source.hideAlways,
      hideConditionMode: source.hideConditionMode,
      visibilityLogic: source.visibilityLogic,
      socialLinks: source.socialLinks,
      iconStyle: source.iconStyle,
    })
    const next = [...blocks]
    next.splice(index + 1, 0, copy)
    commitBlocks(next)
    setSelectedBlockId(copy.id)
  }

  function allowDrop(event: DragEvent, effect: 'copy' | 'move' = 'copy') {
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = effect
  }

  function readDroppedType(event: DragEvent): string {
    return (
      event.dataTransfer.getData('text/plain') ||
      event.dataTransfer.getData(ENDING_ELEMENT_MIME) ||
      ''
    ).trim()
  }

  function handleDropAt(event: DragEvent, index: number) {
    event.preventDefault()
    event.stopPropagation()
    setDropIndex(null)

    const payload = readDroppedType(event)
    if (!payload) return

    if (payload.startsWith('block:')) {
      const blockId = payload.slice('block:'.length)
      if (blocks.some((b) => b.id === blockId)) {
        reorderBlocks(blockId, index)
        setDragBlockId(null)
      }
      return
    }

    insertCatalogAt(payload, index)
  }

  function handleDragOverZone(event: DragEvent, index: number) {
    const types = Array.from(event.dataTransfer.types as ArrayLike<string>)
    const isReorder = types.some((t) => t === 'text/plain')
    allowDrop(event, dragBlockId ? 'move' : 'copy')
    setDropIndex(index)
    void isReorder
  }

  function blockGrip(block: EndingBlock) {
    return (
      <div
        draggable={true}
        onDragStart={(event) => {
          event.stopPropagation()
          event.dataTransfer.setData('text/plain', `block:${block.id}`)
          event.dataTransfer.effectAllowed = 'move'
          setDragBlockId(block.id)
          setSelectedBlockId(block.id)
        }}
        onDragEnd={() => {
          setDragBlockId(null)
          setDropIndex(null)
        }}
        className="flex h-8 w-6 cursor-grab items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-slate-600 hover:shadow-sm active:cursor-grabbing"
        role="button"
        aria-label="Déplacer le bloc"
        title="Déplacer"
      >
        <GripVertical className="h-4 w-4" />
      </div>
    )
  }

  function blockActions(block: EndingBlock) {
    const thanks = isThanksBlock(block)
    return (
      <div className="flex flex-col items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-md">
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            setSelectedBlockId(block.id)
            onOpenSettings(block.id)
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#2563eb] hover:bg-slate-50"
          aria-label="Paramètres"
          title="Paramètres"
        >
          <Settings size={16} strokeWidth={2} />
        </button>
        {!thanks ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              duplicateBlock(block.id)
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-50"
            aria-label="Dupliquer"
            title="Dupliquer"
          >
            <Copy size={15} strokeWidth={2} />
          </button>
        ) : null}
        {thanks ? (
          <button
            type="button"
            onClick={(event) => resetMainBlock(event)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-50"
            aria-label="Réinitialiser la page Merci"
            title="Réinitialiser"
          >
            <RotateCcw size={15} strokeWidth={2} />
          </button>
        ) : null}
        <button
          type="button"
          draggable={false}
          className="flex h-8 w-8 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50"
          aria-label={thanks ? 'Supprimer le bloc Merci' : `Supprimer ${catalogLabel(block.type)}`}
          title="Supprimer"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            if (typeof e.nativeEvent?.stopImmediatePropagation === 'function') {
              e.nativeEvent.stopImmediatePropagation()
            }
            if (thanks) deleteMainBlock(e)
            else deleteSecondaryBlock(block.id)
          }}
        >
          <Trash2 size={15} strokeWidth={2} />
        </button>
      </div>
    )
  }

  return (
    <div
      className="relative w-full max-w-3xl rounded-2xl py-2 pr-14 pl-2"
      onClick={(event) => {
        // Clic sur le fond → désélection (comme Fillout).
        if (event.target === event.currentTarget) {
          clearSelection()
        }
      }}
      onDragOver={(e) => {
        allowDrop(e, dragBlockId ? 'move' : 'copy')
      }}
      onDragEnter={(e) => {
        allowDrop(e, dragBlockId ? 'move' : 'copy')
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
        setDropIndex(null)
      }}
      onDrop={(e) => handleDropAt(e, dropIndex ?? blocks.length)}
    >
      {!hasThanks ? (
        <div className="mb-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-center">
          <p className="text-xs text-slate-500">Bloc Merci masqué</p>
          <button
            type="button"
            onClick={restoreMainBlock}
            className="mt-2 text-xs font-semibold text-[#2563eb] hover:underline"
          >
            Restaurer le bloc Merci
          </button>
        </div>
      ) : null}

      <DropZone
        active={dropIndex === 0}
        accentColor={theme.buttonBg}
        accentText={theme.buttonText}
        onDragOver={(event) => handleDragOverZone(event, 0)}
        onDrop={(event) => handleDropAt(event, 0)}
        onBlankClick={() => clearSelection()}
      />

      {blocks.map((block, index) => {
        const thanks = isThanksBlock(block)
        return (
          <div
            key={block.id}
            className={`relative transition-all duration-200 ${
              !thanks && block.halfWidth ? 'w-full max-w-[50%]' : 'w-full'
            }`}
          >
            <BlockChrome
              blockId={block.id}
              selected={isBlockSelected(block.id)}
              dragging={dragBlockId === block.id}
              accentColor={theme.buttonBg}
              onSelect={() => selectBlock(block.id)}
              leftChrome={blockGrip(block)}
              rightChrome={blockActions(block)}
            >
              {thanks ? (
                <div className="text-center">
                  {!config.hideIcon ? (
                    <div
                      className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full text-2xl text-white"
                      style={{ backgroundColor: theme.buttonBg }}
                    >
                      ✓
                    </div>
                  ) : null}
                  <div className="relative">
                    <EndingInlineRichText
                      value={page.title}
                      onChange={(title) => onChangePage({ title })}
                      aria-label="Titre de la page Merci"
                      placeholder="Tapez ici, utilisez @ pour les références"
                      multiline
                      className="w-full text-center text-3xl font-semibold"
                      style={{ color: theme.textColor }}
                      referenceQuestions={questions}
                      referencePages={formPages}
                      referenceCalculations={calculations}
                    />
                  </div>
                  <EndingInlineRichText
                    value={page.description ?? ''}
                    onChange={(description) => onChangePage({ description })}
                    aria-label="Description de la page Merci"
                    placeholder="Tapez ici, utilisez @ pour les références"
                    multiline
                    className="mt-3 w-full text-center text-sm"
                    style={{ color: theme.mutedColor }}
                    referenceQuestions={questions}
                    referencePages={formPages}
                    referenceCalculations={calculations}
                  />
                  {config.type === 'redirect' && config.redirectUrl ? (
                    <p className="mt-3 text-xs text-slate-500">
                      Redirection vers {config.redirectUrl}
                    </p>
                  ) : null}
                  {config.type === 'new_form' && config.targetFormId ? (
                    <p className="mt-3 text-xs text-slate-500">
                      Enchaînement vers le formulaire {config.targetFormId}
                    </p>
                  ) : null}

                  {config.showSchedulingDetails && schedulingMeta ? (
                    <div
                      className="mx-auto mt-6 w-full max-w-sm rounded-2xl border px-4 py-4 text-left shadow-sm"
                      style={{
                        borderColor: theme.inputBorder,
                        backgroundColor: theme.inputBg,
                        color: theme.textColor,
                      }}
                    >
                      <p className="text-base font-semibold">
                        {schedulingMeta.eventName.trim() ||
                          `Réunion de ${schedulingMeta.durationLabel}`}
                      </p>
                      <ul className="mt-3 space-y-2.5 text-sm" style={{ color: theme.mutedColor }}>
                        <li className="flex items-center gap-2.5">
                          <User size={15} className="shrink-0 opacity-70" aria-hidden />
                          <span>{schedulingMeta.organizer.trim() || 'Organisateur'}</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <Globe size={15} className="shrink-0 opacity-70" aria-hidden />
                          <span>{schedulingMeta.timezone || 'Europe/Paris'}</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <Clock size={15} className="shrink-0 opacity-70" aria-hidden />
                          <span>Date choisie</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <Video size={15} className="shrink-0 opacity-70" aria-hidden />
                          <span>{nativeLocationLabel(schedulingMeta) || 'Google Meet'}</span>
                        </li>
                      </ul>
                    </div>
                  ) : null}

                  {config.showPaymentDetails && paymentConfig ? (
                    <PaymentReceiptCard
                      config={paymentConfig}
                      theme={theme}
                      className="mx-auto mt-6 max-w-sm"
                    />
                  ) : null}

                  {!config.hideBranding ? (
                    <button
                      type="button"
                      className="mt-6 rounded-lg px-4 py-2.5 text-sm font-semibold"
                      style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
                    >
                      Créer le vôtre avec AgenticForms
                    </button>
                  ) : null}
                </div>
              ) : (
                <SecondaryBlockPreview
                  block={block}
                  theme={theme}
                  questions={questions}
                  pages={formPages}
                  calculations={calculations}
                  onUpdate={(patch) => updateSecondaryBlock(block.id, patch)}
                  onPickImage={
                    block.type === 'image'
                      ? () => {
                          selectBlock(block.id)
                          setImagePickerBlockId(block.id)
                        }
                      : undefined
                  }
                />
              )}
            </BlockChrome>

            <DropZone
              active={dropIndex === index + 1}
              accentColor={theme.buttonBg}
              accentText={theme.buttonText}
              onDragOver={(event) => handleDragOverZone(event, index + 1)}
              onDrop={(event) => handleDropAt(event, index + 1)}
              onBlankClick={() => clearSelection()}
            />
          </div>
        )
      })}

      {blocks.length === 0 ? (
        <p
          className="mt-2 pb-2 text-center text-[11px] text-slate-400"
          onClick={() => clearSelection()}
        >
          Glissez un élément ici, ou cliquez dans le catalogue à gauche
        </p>
      ) : null}

      <ImagePickerModal
        open={imagePickerBlockId != null}
        title="Choisir une image"
        onClose={() => setImagePickerBlockId(null)}
        onSelect={(imageUrl) => {
          if (!imagePickerBlockId) return
          updateSecondaryBlock(imagePickerBlockId, { src: imageUrl })
          setImagePickerBlockId(null)
        }}
      />

      {resetConfirmOpen ? (
        <ConfirmActionModal
          title="Réinitialiser la page Merci"
          message="Les éléments ajoutés seront retirés et le contenu par défaut sera restauré."
          onCancel={() => setResetConfirmOpen(false)}
          onConfirm={applyResetMainBlock}
        />
      ) : null}
    </div>
  )
}
