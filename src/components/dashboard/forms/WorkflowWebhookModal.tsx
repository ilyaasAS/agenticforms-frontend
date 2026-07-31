import { useState, type Dispatch, type SetStateAction } from 'react'

type WorkflowWebhookModalProps = {
  onClose: () => void
  onDone: () => void
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

type KvRow = {
  id: string
  key: string
  value: string
}

const valueSources = [
  { id: '', label: 'Sélectionner...' },
  { id: 'submission', label: 'Soumission complète' },
  { id: 'form_id', label: 'ID du formulaire' },
  { id: 'form_title', label: 'Titre du formulaire' },
  { id: 'email', label: 'Email du répondant' },
  { id: 'custom', label: 'Valeur personnalisée' },
]

function createRow(): KvRow {
  return { id: String(Date.now() + Math.random()), key: '', value: '' }
}

function KvSection({
  title,
  keyPlaceholder,
  rows,
  onChange,
  onAdd,
  onRemove,
}: {
  title: string
  keyPlaceholder: string
  rows: KvRow[]
  onChange: (id: string, patch: Partial<KvRow>) => void
  onAdd: () => void
  onRemove: (id: string) => void
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-800">{title}</p>
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="flex items-center gap-2">
            <input
              value={row.key}
              onChange={(event) => onChange(row.id, { key: event.target.value })}
              placeholder={keyPlaceholder}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
            />
            <span className="shrink-0 text-xs font-semibold text-slate-400">≫</span>
            <select
              value={row.value}
              onChange={(event) => onChange(row.id, { value: event.target.value })}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
            >
              {valueSources.map((source) => (
                <option key={source.id || 'empty'} value={source.id}>
                  {source.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onRemove(row.id)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-500"
              aria-label="Supprimer"
            >
              🗑
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="mt-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        + Ajouter
      </button>
    </div>
  )
}

export function WorkflowWebhookModal({ onClose, onDone }: WorkflowWebhookModalProps) {
  const [mode, setMode] = useState<'simple' | 'advanced'>('simple')
  const [url, setUrl] = useState('')
  const [method, setMethod] = useState<HttpMethod>('POST')
  const [bodyRows, setBodyRows] = useState<KvRow[]>([createRow()])
  const [paramRows, setParamRows] = useState<KvRow[]>([createRow()])
  const [headerRows, setHeaderRows] = useState<KvRow[]>([createRow()])
  const [cookieRows, setCookieRows] = useState<KvRow[]>([createRow()])

  function updateRows(
    setter: Dispatch<SetStateAction<KvRow[]>>,
    id: string,
    patch: Partial<KvRow>,
  ) {
    setter((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  const canDone = url.trim().length > 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative flex items-center justify-center border-b border-slate-100 px-5 py-4">
          <div className="inline-flex rounded-full bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('simple')}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                mode === 'simple' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Simple
            </button>
            <button
              type="button"
              onClick={() => setMode('advanced')}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                mode === 'advanced' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Avancé
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {mode === 'simple' ? (
            <div>
              <h2 className="text-lg font-semibold text-slate-900">URL du webhook</h2>
              <p className="mt-1 text-sm text-slate-500">
                L’endpoint vers lequel les réponses du formulaire seront envoyées
              </p>
              <label className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 focus-within:border-[#2563eb]">
                <span className="text-slate-400" aria-hidden="true">
                  🔗
                </span>
                <input
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://www.example.com/"
                  className="w-full border-0 bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-800">URL</label>
                <div className="relative">
                  <input
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder="https://www.example.com/"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 pr-9 text-sm outline-none focus:border-[#2563eb]"
                  />
                  {url ? (
                    <button
                      type="button"
                      onClick={() => setUrl('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                      aria-label="Effacer"
                    >
                      ✕
                    </button>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-800">
                  Méthode HTTP
                </label>
                <select
                  value={method}
                  onChange={(event) => setMethod(event.target.value as HttpMethod)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                >
                  {(['POST', 'GET', 'PUT', 'PATCH', 'DELETE'] as HttpMethod[]).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <KvSection
                title="Body"
                keyPlaceholder="Clé"
                rows={bodyRows}
                onChange={(id, patch) => updateRows(setBodyRows, id, patch)}
                onAdd={() => setBodyRows((current) => [...current, createRow()])}
                onRemove={(id) => setBodyRows((current) => current.filter((row) => row.id !== id))}
              />
              <KvSection
                title="Paramètres d’URL"
                keyPlaceholder="Paramètre d’URL"
                rows={paramRows}
                onChange={(id, patch) => updateRows(setParamRows, id, patch)}
                onAdd={() => setParamRows((current) => [...current, createRow()])}
                onRemove={(id) => setParamRows((current) => current.filter((row) => row.id !== id))}
              />
              <KvSection
                title="Headers"
                keyPlaceholder="Clé du header"
                rows={headerRows}
                onChange={(id, patch) => updateRows(setHeaderRows, id, patch)}
                onAdd={() => setHeaderRows((current) => [...current, createRow()])}
                onRemove={(id) =>
                  setHeaderRows((current) => current.filter((row) => row.id !== id))
                }
              />
              <KvSection
                title="Cookies"
                keyPlaceholder="Cookie"
                rows={cookieRows}
                onChange={(id, patch) => updateRows(setCookieRows, id, patch)}
                onAdd={() => setCookieRows((current) => [...current, createRow()])}
                onRemove={(id) =>
                  setCookieRows((current) => current.filter((row) => row.id !== id))
                }
              />
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            disabled={!canDone}
            onClick={onDone}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${
              canDone ? 'bg-slate-700 hover:bg-slate-800' : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Fait
          </button>
        </div>
      </div>
    </div>
  )
}
