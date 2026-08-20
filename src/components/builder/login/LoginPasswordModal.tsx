import { useEffect, useId, useRef, useState } from 'react'
import { Loader2, Lock, X } from 'lucide-react'
import { toUserFacingErrorMessage } from '../../../api/client'
import { setFormLoginPassword } from '../../../api/formApi'

type LoginPasswordModalProps = {
  workspaceId: number
  formId: number
  onCancel: () => void
  onSaved: () => void
}

export function LoginPasswordModal({
  workspaceId,
  formId,
  onCancel,
  onSaved,
}: LoginPasswordModalProps) {
  const titleId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  async function commit() {
    const trimmed = password.trim()
    const trimmedConfirm = confirm.trim()
    if (!trimmed) {
      setError('Indiquez un mot de passe.')
      return
    }
    if (trimmed !== trimmedConfirm) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await setFormLoginPassword(workspaceId, formId, trimmed)
      onSaved()
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/40 p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 px-4 pb-3 pt-4">
          <span className="flex shrink-0 rounded-xl bg-violet-100 p-2 text-violet-600">
            <Lock size={18} strokeWidth={2} />
          </span>
          <h2 id={titleId} className="min-w-0 flex-1 text-left text-base font-bold text-zinc-900">
            Définir le mot de passe
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-gray-100 hover:text-zinc-700"
            aria-label="Fermer"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className="space-y-3 px-4 pb-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Mot de passe</span>
            <input
              ref={inputRef}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Confirmer le mot de passe</span>
            <input
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void commit()
                }
              }}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400"
            />
          </label>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 bg-gray-50 px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-gray-100 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => void commit()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-900 disabled:opacity-60"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  )
}
