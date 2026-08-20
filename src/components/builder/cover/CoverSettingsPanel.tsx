import { useRef, useState, type KeyboardEvent } from 'react'
import { ImagePlus, Move, Trash2 } from 'lucide-react'
import type { Calculation } from '../logic/types'
import type { FormPage } from '../../dashboard/forms/formData'
import { DEFAULT_COVER_IMAGE_POSITION } from '../../dashboard/forms/formData'
import { LogicReferencePicker } from '../logic/LogicReferencePicker'
import { CoverLayoutPicker } from './CoverLayoutPicker'
import { coverMediaObjectStyle } from './coverImagePosition'
import { ImagePickerModal } from './ImagePickerModal'
import { RepositionImageModal } from './RepositionImageModal'
import { SafeCoverImage } from './SafeCoverImage'
import {
  DEFAULT_COVER_BUTTON_TEXT,
  DEFAULT_COVER_LAYOUT,
  getCoverButtonText,
  getCoverLayout,
  type CoverLayoutId,
} from './coverTypes'

export type CoverPagePatch = Partial<
  Pick<
    FormPage,
    'buttonText' | 'headerImage' | 'coverLayoutMedia' | 'coverImagePosition' | 'customCoverLayout'
  >
>

type ActiveImageTarget = 'header' | 'cover'

type CoverSettingsPanelProps = {
  page: FormPage
  calculations: Calculation[]
  onChange: (patch: CoverPagePatch) => void
}

function needsCoverLayoutMedia(layout: CoverLayoutId): boolean {
  return layout === 'split-left' || layout === 'split-right' || layout === 'card'
}

export function CoverSettingsPanel({
  page,
  calculations,
  onChange,
}: CoverSettingsPanelProps) {
  const [refOpen, setRefOpen] = useState(false)
  const [activeImageTarget, setActiveImageTarget] = useState<ActiveImageTarget | null>(null)
  const [repositionOpen, setRepositionOpen] = useState(false)
  const buttonInputRef = useRef<HTMLInputElement | null>(null)
  const mentionAnchorRef = useRef<HTMLDivElement | null>(null)
  const atIndexRef = useRef<number | null>(null)
  const [mentionAnchorPos, setMentionAnchorPos] = useState({ top: 0, left: 0 })

  const buttonText =
    !page.buttonText?.trim() || page.buttonText.trim() === 'Start'
      ? DEFAULT_COVER_BUTTON_TEXT
      : page.buttonText
  const layout = getCoverLayout(page)
  const headerImage = page.headerImage ?? null
  const coverLayoutMedia = page.coverLayoutMedia ?? null
  const coverImagePosition = page.coverImagePosition ?? null
  const showCoverMediaBlock = needsCoverLayoutMedia(layout)

  function openImagePicker(target: ActiveImageTarget) {
    setActiveImageTarget(target)
  }

  function closeImagePicker() {
    setActiveImageTarget(null)
  }

  function handleSelectImage(url: string) {
    if (activeImageTarget === 'header') {
      onChange({ headerImage: url })
    } else if (activeImageTarget === 'cover') {
      onChange({
        coverLayoutMedia: url,
        coverImagePosition: DEFAULT_COVER_IMAGE_POSITION,
      })
    }
    setActiveImageTarget(null)
  }

  function clearCoverMedia() {
    onChange({ coverLayoutMedia: null, coverImagePosition: null })
  }

  function openMentionFromInput() {
    const input = buttonInputRef.current
    if (!input) return
    const caret = input.selectionStart ?? input.value.length
    if (caret < 1 || input.value[caret - 1] !== '@') return
    atIndexRef.current = caret - 1

    // Position approximative du caret pour ancrer la popup.
    const rect = input.getBoundingClientRect()
    const style = window.getComputedStyle(input)
    const mirror = document.createElement('span')
    mirror.style.cssText = [
      'position:absolute',
      'visibility:hidden',
      'white-space:pre',
      `font:${style.font}`,
      `letter-spacing:${style.letterSpacing}`,
      `padding-left:${style.paddingLeft}`,
    ].join(';')
    mirror.textContent = input.value.slice(0, caret)
    document.body.appendChild(mirror)
    const textWidth = mirror.getBoundingClientRect().width
    mirror.remove()

    setMentionAnchorPos({
      top: rect.bottom + window.scrollY,
      left: Math.min(rect.left + textWidth, rect.right - 8) + window.scrollX,
    })
    setRefOpen(true)
  }

  function insertReference(text: string) {
    const input = buttonInputRef.current
    if (!input) {
      onChange({ buttonText: `${getCoverButtonText(page)} ${text}`.trim() })
      setRefOpen(false)
      return
    }
    const value = input.value
    const atIndex = atIndexRef.current
    const start = atIndex != null ? atIndex : input.selectionStart ?? value.length
    const end = atIndex != null ? atIndex + 1 : input.selectionEnd ?? value.length
    const next = `${value.slice(0, start)}${text}${value.slice(end)}`
    atIndexRef.current = null
    onChange({ buttonText: next })
    setRefOpen(false)
    requestAnimationFrame(() => {
      input.focus()
      const caret = start + text.length
      input.setSelectionRange(caret, caret)
    })
  }

  function handleButtonKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === '@') {
      window.setTimeout(() => openMentionFromInput(), 0)
    }
    if (event.key === 'Escape' && refOpen) {
      setRefOpen(false)
    }
  }

  return (
    <aside className="flex h-full min-h-0 flex-col bg-white">
      <div className="border-b border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Paramètres</p>
        <p className="text-xs text-slate-500">Page de couverture</p>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-4">
        <section>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Texte du bouton</label>
          <div className="relative">
            <input
              ref={buttonInputRef}
              value={buttonText}
              onChange={(event) => onChange({ buttonText: event.target.value })}
              onKeyDown={handleButtonKeyDown}
              placeholder={DEFAULT_COVER_BUTTON_TEXT}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
            />
            <div
              ref={mentionAnchorRef}
              aria-hidden
              className="pointer-events-none fixed z-[210] h-px w-px"
              style={{
                top: mentionAnchorPos.top - window.scrollY,
                left: mentionAnchorPos.left - window.scrollX,
              }}
            />
            {/* Couverture : pas de champs (comme Fillout) — l’utilisateur n’a pas encore répondu. */}
            <LogicReferencePicker
              open={refOpen}
              onClose={() => setRefOpen(false)}
              onSelect={(item) => insertReference(item.insertText)}
              questions={[]}
              pages={[]}
              calculations={calculations}
              allowedKinds={['url', 'calculation', 'datetime', 'contact']}
              anchorRef={mentionAnchorRef}
            />
          </div>
        </section>

        <section>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Image au-dessus du titre</p>
          {headerImage ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <div className="relative h-28 w-full overflow-hidden bg-slate-100">
                <SafeCoverImage
                  src={headerImage}
                  alt="Image au-dessus du titre"
                  fill
                  onPermanentError={() => onChange({ headerImage: null })}
                />
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/0 opacity-0 transition hover:bg-black/40 hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => openImagePicker('header')}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
                  >
                    Changer l&apos;image
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ headerImage: null })}
                    className="rounded-lg bg-white p-1.5 text-rose-600 shadow-sm hover:bg-rose-50"
                    title="Supprimer"
                    aria-label="Supprimer l'image"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="flex gap-2 border-t border-slate-100 p-2">
                <button
                  type="button"
                  onClick={() => openImagePicker('header')}
                  className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Changer l&apos;image
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ headerImage: null })}
                  className="rounded-md px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openImagePicker('header')}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm font-medium text-slate-600 hover:border-slate-400 hover:bg-slate-50"
            >
              <ImagePlus size={16} />
              Ajouter une image
            </button>
          )}
        </section>

        <section>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Disposition de la couverture</p>
          <CoverLayoutPicker
            value={layout}
            onChange={(next: CoverLayoutId) => onChange({ customCoverLayout: next })}
            onReset={() => onChange({ customCoverLayout: DEFAULT_COVER_LAYOUT })}
          />

          {showCoverMediaBlock ? (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-medium text-slate-600">Média de couverture</p>
              {coverLayoutMedia ? (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  <div className="relative h-28 w-full overflow-hidden bg-slate-100">
                    <SafeCoverImage
                      src={coverLayoutMedia}
                      alt="Média de couverture"
                      fill
                      style={coverMediaObjectStyle(coverImagePosition)}
                      onPermanentError={clearCoverMedia}
                    />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/0 opacity-0 transition hover:bg-black/40 hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => openImagePicker('cover')}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
                      >
                        Changer l&apos;image
                      </button>
                      <button
                        type="button"
                        onClick={clearCoverMedia}
                        className="rounded-lg bg-white p-1.5 text-rose-600 shadow-sm hover:bg-rose-50"
                        title="Supprimer"
                        aria-label="Supprimer le média de couverture"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1 border-t border-slate-100 p-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setRepositionOpen(true)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Move size={14} />
                        Position
                      </button>
                      <button
                        type="button"
                        onClick={() => openImagePicker('cover')}
                        className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Changer l&apos;image
                      </button>
                    </div>
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={clearCoverMedia}
                        className="rounded-md px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openImagePicker('cover')}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm font-medium text-slate-600 hover:border-slate-400 hover:bg-slate-50"
                >
                  <ImagePlus size={16} />
                  Ajouter une image
                </button>
              )}
            </div>
          ) : null}
        </section>
      </div>

      <ImagePickerModal
        open={activeImageTarget != null}
        onClose={closeImagePicker}
        onSelect={handleSelectImage}
        title={
          activeImageTarget === 'cover'
            ? 'Choisir un média de couverture'
            : 'Choisir une image'
        }
      />

      {coverLayoutMedia ? (
        <RepositionImageModal
          open={repositionOpen}
          imageUrl={coverLayoutMedia}
          initialPosition={coverImagePosition}
          onClose={() => setRepositionOpen(false)}
          onConfirm={(position) => {
            onChange({ coverImagePosition: position })
            setRepositionOpen(false)
          }}
        />
      ) : null}
    </aside>
  )
}
