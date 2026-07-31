import { useState } from 'react'

type ImportAgenticFormModalProps = {
  onBack: () => void
  onClose: () => void
  onCreate: (payload: { name: string; fileName: string }) => void
}

export function ImportAgenticFormModal({
  onBack,
  onClose,
  onCreate,
}: ImportAgenticFormModalProps) {
  const [name, setName] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const canCreate = name.trim().length > 0 && Boolean(fileName)

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-agentic-title"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Retour"
          >
            ←
          </button>
          <h2 id="import-agentic-title" className="text-base font-semibold text-slate-900">
            Importer un formulaire AgenticForms
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <label className="block text-sm font-medium text-slate-800">
            Nom du formulaire <span className="text-red-500">*</span>
          </label>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nom du formulaire"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-amber-400"
          />

          <label className="mt-5 block text-sm font-medium text-slate-800">
            Export du formulaire <span className="text-red-500">*</span>
          </label>
          <label className="mt-2 flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center hover:bg-slate-100">
            <span className="text-3xl text-slate-500">📁</span>
            <span className="mt-2 text-sm font-medium text-slate-700">
              Glissez-déposez un fichier ou <span className="underline">parcourir</span>
            </span>
            <input
              type="file"
              accept=".json,.zip,.txt"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) {
                  setFileName(file.name)
                  if (!name.trim()) {
                    setName(file.name.replace(/\.[^.]+$/, ''))
                  }
                }
              }}
            />
          </label>
          {fileName ? (
            <p className="mt-2 text-sm text-violet-700">Fichier : {fileName}</p>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            disabled={!canCreate}
            onClick={() => {
              if (!fileName) return
              onCreate({ name: name.trim(), fileName })
            }}
            className={`rounded-lg px-5 py-2.5 text-sm font-semibold ${
              canCreate
                ? 'bg-amber-300 text-slate-900 hover:bg-amber-400'
                : 'cursor-not-allowed bg-amber-100 text-white'
            }`}
          >
            Créer →
          </button>
        </div>
      </div>
    </div>
  )
}
