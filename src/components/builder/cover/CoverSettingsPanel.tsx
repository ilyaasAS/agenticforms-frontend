import { useRef, useState } from 'react'
import { ImagePlus, Plus, Trash2 } from 'lucide-react'
import type { Calculation } from '../logic/types'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import { CoverLayoutPicker } from './CoverLayoutPicker'
import { CoverReferencePopover } from './CoverReferencePopover'
import { ImagePickerModal } from './ImagePickerModal'
import { SafeCoverImage } from './SafeCoverImage'
import {
  DEFAULT_COVER_BUTTON_TEXT,
  DEFAULT_COVER_LAYOUT,
  getCoverButtonText,
  getCoverLayout,
  type CoverLayoutId,
} from './coverTypes'

export type CoverPagePatch = Partial<
  Pick<FormPage, 'buttonText' | 'imageAboveTitle' | 'coverMediaUrl' | 'customCoverLayout'>
>

type CoverSettingsPanelProps = {
  page: FormPage
  questions: FormQuestion[]
  calculations: Calculation[]
  onChange: (patch: CoverPagePatch) => void
}

export function CoverSettingsPanel({
  page,
  questions,
  calculations,
  onChange,
}: CoverSettingsPanelProps) {
  const [refOpen, setRefOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const buttonInputRef = useRef<HTMLInputElement | null>(null)
  const addRefBtnRef = useRef<HTMLButtonElement | null>(null)

  const buttonText = page.buttonText ?? DEFAULT_COVER_BUTTON_TEXT
  const layout = getCoverLayout(page)
  const coverImage = page.imageAboveTitle ?? null

  function insertReference(text: string) {
    const input = buttonInputRef.current
    if (!input) {
      onChange({ buttonText: `${getCoverButtonText(page)} ${text}`.trim() })
      return
    }
    const start = input.selectionStart ?? input.value.length
    const end = input.selectionEnd ?? input.value.length
    const next = `${input.value.slice(0, start)}${text}${input.value.slice(end)}`
    onChange({ buttonText: next })
    requestAnimationFrame(() => {
      input.focus()
      const caret = start + text.length
      input.setSelectionRange(caret, caret)
    })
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
              placeholder={DEFAULT_COVER_BUTTON_TEXT}
              className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-11 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
            />
            <button
              ref={addRefBtnRef}
              type="button"
              title="Ajouter une référence"
              onClick={() => setRefOpen((open) => !open)}
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md bg-[#2563eb] text-white hover:bg-blue-700"
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
            <CoverReferencePopover
              open={refOpen}
              onClose={() => setRefOpen(false)}
              onInsert={insertReference}
              questions={questions}
              calculations={calculations}
              anchorRef={addRefBtnRef}
            />
          </div>
        </section>

        <section>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Image au-dessus du titre</p>
          {coverImage ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <div className="relative h-28 w-full overflow-hidden bg-slate-100">
                <SafeCoverImage
                  src={coverImage}
                  alt="Image au-dessus du titre"
                  fill
                  onPermanentError={() => onChange({ imageAboveTitle: null })}
                />
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/0 opacity-0 transition hover:bg-black/40 hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
                  >
                    Changer l&apos;image
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ imageAboveTitle: null })}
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
                  onClick={() => setPickerOpen(true)}
                  className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Changer l&apos;image
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ imageAboveTitle: null })}
                  className="rounded-md px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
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
        </section>
      </div>

      <ImagePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(url: string) => {
          onChange({ imageAboveTitle: url })
          setPickerOpen(false)
        }}
        title="Choisir une image"
      />
    </aside>
  )
}
