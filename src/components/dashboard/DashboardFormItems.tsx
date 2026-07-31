import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { DashboardForm } from './dashboardData'
import { FormDocumentIcon } from './DashboardIcons'

type FormCardProps = {
  form: DashboardForm
}

type FormListItemProps = FormCardProps & {
  onArchive?: (form: DashboardForm) => void
  onRestore?: (form: DashboardForm) => void
  onDelete?: (form: DashboardForm) => void
  busy?: boolean
}

function fieldCountLabel(count: number): string {
  return count <= 1 ? `${count} champ` : `${count} champs`
}

export function FormRecentCard({ form }: FormCardProps) {
  return (
    <Link
      to={`/dashboard/forms/${form.id}/edit`}
      className="flex min-w-[160px] flex-1 flex-col items-center rounded-xl border border-slate-200 bg-white px-4 py-6 text-center transition hover:border-slate-300 hover:shadow-sm sm:min-w-[180px]"
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-xl border border-slate-200 text-slate-500">
        <FormDocumentIcon className="h-8 w-8" />
      </div>
      <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">{form.title}</h3>
      <p className="mt-2 text-xs text-slate-500">
        Modifié il y a {form.modifiedAgo} · {fieldCountLabel(form.fieldCount)}
      </p>
      <span className="mt-2 text-[11px] font-medium text-slate-400">{form.status}</span>
    </Link>
  )
}

export function FormListItem({
  form,
  onArchive,
  onRestore,
  onDelete,
  busy = false,
}: FormListItemProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    function handlePointer(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointer)
    return () => document.removeEventListener('mousedown', handlePointer)
  }, [menuOpen])

  const isArchived = form.statusCode === 'ARCHIVED'

  return (
    <div className="flex w-full items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-4 sm:px-5">
      <Link
        to={`/dashboard/forms/${form.id}/edit`}
        className="flex min-w-0 flex-1 items-center gap-4 text-left transition hover:opacity-90"
      >
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500">
          <FormDocumentIcon className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
            {form.title}
          </h3>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Statut : {form.status} · {fieldCountLabel(form.fieldCount)} · Modifié il y a{' '}
            {form.modifiedAgo}
          </p>
        </div>
      </Link>

      <div className="relative shrink-0" ref={menuRef}>
        <button
          type="button"
          disabled={busy}
          aria-label="Actions du formulaire"
          onClick={() => setMenuOpen((open) => !open)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          ⋯
        </button>
        {menuOpen && (
          <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
            {isArchived ? (
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setMenuOpen(false)
                  onRestore?.(form)
                }}
              >
                Désarchiver
              </button>
            ) : (
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setMenuOpen(false)
                  onArchive?.(form)
                }}
              >
                Archiver
              </button>
            )}
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"
              onClick={() => {
                setMenuOpen(false)
                onDelete?.(form)
              }}
            >
              Supprimer…
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

type ConfirmDeleteModalProps = {
  form: DashboardForm
  busy?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDeleteFormModal({
  form,
  busy = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-base font-semibold text-slate-900">Supprimer le formulaire ?</h2>
        <p className="mt-2 text-sm text-slate-600">
          « {form.title} » sera définitivement supprimé, ainsi que tous ses champs. Cette action
          est irréversible.
        </p>
        {error && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {busy ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </div>
  )
}
