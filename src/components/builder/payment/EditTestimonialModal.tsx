import { useEffect, useId, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { ImagePickerModal } from '../cover/ImagePickerModal'
import { SafeCoverImage } from '../cover/SafeCoverImage'
import {
  DEFAULT_TESTIMONIAL,
  type PaymentTestimonial,
} from './paymentTypes'

type EditTestimonialModalProps = {
  initial: PaymentTestimonial
  onClose: () => void
  onSave: (next: PaymentTestimonial) => void
}

export function EditTestimonialModal({ initial, onClose, onSave }: EditTestimonialModalProps) {
  const titleId = useId()
  const [draft, setDraft] = useState<PaymentTestimonial>(() => ({
    ...DEFAULT_TESTIMONIAL,
    ...initial,
  }))
  const [imagePickerOpen, setImagePickerOpen] = useState(false)

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const canSave = draft.name.trim().length > 0 && draft.text.trim().length > 0

  return (
    <>
      <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/40 p-4">
        <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onClose} />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between px-5 pt-4 pb-3">
            <h2 id={titleId} className="text-base font-bold text-zinc-900">
              Modifier le témoignage
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-gray-100 hover:text-zinc-700"
              aria-label="Fermer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-6 px-5 pb-5 md:grid-cols-2">
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-zinc-800">
                  Nom <span className="text-rose-500">*</span>
                </span>
                <input
                  value={draft.name}
                  onChange={(event) => setDraft((c) => ({ ...c, name: event.target.value }))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-zinc-800">Identifiant</span>
                <input
                  value={draft.handle}
                  onChange={(event) => setDraft((c) => ({ ...c, handle: event.target.value }))}
                  placeholder="@lesliealexander"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-zinc-800">
                  Témoignage <span className="text-rose-500">*</span>
                </span>
                <textarea
                  value={draft.text}
                  onChange={(event) => setDraft((c) => ({ ...c, text: event.target.value }))}
                  rows={5}
                  className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400"
                />
              </label>
              <div>
                <span className="mb-1.5 block text-sm font-medium text-zinc-800">Photo de profil</span>
                <button
                  type="button"
                  onClick={() => setImagePickerOpen(true)}
                  className="group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
                >
                  {draft.imageUrl ? (
                    <>
                      <SafeCoverImage src={draft.imageUrl} alt="" className="h-full w-full object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
                        Changer
                      </span>
                    </>
                  ) : (
                    <span className="flex flex-col items-center text-slate-400">
                      <Upload size={18} />
                      <span className="mt-1 text-xs">Télécharger</span>
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div>
              <span className="mb-2 inline-flex rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                Aperçu
              </span>
              <div className="rounded-xl bg-[#5c2a2a] p-4 text-white shadow-inner">
                <p className="text-sm leading-relaxed italic opacity-95">*{draft.text.trim() || '…'}*</p>
                <div className="mt-4 flex items-center gap-3">
                  <span className="h-10 w-10 overflow-hidden rounded-full bg-white/20">
                    {draft.imageUrl ? (
                      <SafeCoverImage src={draft.imageUrl} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{draft.name.trim() || 'Nom'}</span>
                    <span className="block text-xs opacity-80">{draft.handle.trim() || '@handle'}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-5 py-3">
            <button
              type="button"
              disabled={!canSave}
              onClick={() =>
                onSave({
                  name: draft.name.trim(),
                  handle: draft.handle.trim() || DEFAULT_TESTIMONIAL.handle,
                  text: draft.text.trim(),
                  imageUrl: draft.imageUrl,
                })
              }
              className="rounded-lg bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>

      <ImagePickerModal
        open={imagePickerOpen}
        onClose={() => setImagePickerOpen(false)}
        onSelect={(url) => {
          setDraft((c) => ({ ...c, imageUrl: url }))
          setImagePickerOpen(false)
        }}
        title="Photo de profil"
      />
    </>
  )
}
