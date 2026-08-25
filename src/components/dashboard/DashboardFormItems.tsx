import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { publicFormUrl } from '../../api/publicFormApi'
import type { DashboardForm } from './dashboardData'
import { useWorkspace } from '../../workspace/WorkspaceContext'
import { FormOptionIcon, SchedulingOptionIcon } from './create/CreateOptionIcons'
import { LinkIcon, MoreHorizontalIcon } from './DashboardIcons'

type FormCardProps = {
  form: DashboardForm
}

type FormItemActions = {
  onArchive?: (form: DashboardForm) => void
  onRestore?: (form: DashboardForm) => void
  onDelete?: (form: DashboardForm) => void
  onRename?: (form: DashboardForm) => void
  onDuplicate?: (form: DashboardForm) => void
  busy?: boolean
}

type FormListItemProps = FormCardProps & FormItemActions

function fieldCountLabel(count: number): string {
  return count <= 1 ? `${count} champ` : `${count} champs`
}

function formEditPath(formId: number, workspaceId: number | null): string {
  const base = `/dashboard/forms/${formId}/edit`
  return workspaceId != null ? `${base}?workspaceId=${workspaceId}` : base
}

function FormKindLogo({
  scheduling,
  size,
}: {
  scheduling: boolean
  size: 'sm' | 'md'
}) {
  const box = size === 'md' ? 'h-16 w-16' : 'h-12 w-12'
  const icon = size === 'md' ? 'h-8 w-8' : 'h-6 w-6'
  if (scheduling) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 ${box}`}
        aria-label="Planification"
        title="Planification"
      >
        <SchedulingOptionIcon className={icon} />
      </div>
    )
  }
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 ${box}`}
      aria-label="Formulaire"
      title="Formulaire"
    >
      <FormOptionIcon className={icon} />
    </div>
  )
}

const iconButtonClass =
  'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50'

function CopyPublicUrlButton({ form, busy = false }: { form: DashboardForm; busy?: boolean }) {
  const [copied, setCopied] = useState(false)

  if (!form.published) {
    return null
  }

  async function copyUrl() {
    const url = publicFormUrl(form.id)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore clipboard errors in unsupported environments
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      aria-label={copied ? 'Lien copié' : 'Copier l’URL'}
      onClick={() => void copyUrl()}
      className={`group/action relative ${iconButtonClass}`}
    >
      <ActionHint label={copied ? 'Lien copié' : 'Copier l’URL'} />
      <LinkIcon />
    </button>
  )
}

function ActionHint({ label }: { label: string }) {
  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-sm transition-opacity duration-150 group-hover/action:opacity-100">
      {label}
    </span>
  )
}

function FormCardMenu({
  form,
  busy = false,
  onArchive,
  onRestore,
  onDelete,
  onRename,
  onDuplicate,
  onOpenChange,
}: FormCardProps & FormItemActions & { onOpenChange?: (open: boolean) => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const isArchived = form.statusCode === 'ARCHIVED'

  function setOpen(open: boolean) {
    setMenuOpen(open)
    onOpenChange?.(open)
  }

  useEffect(() => {
    if (!menuOpen) return
    function handlePointer(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointer)
    return () => document.removeEventListener('mousedown', handlePointer)
  }, [menuOpen])

  function run(action?: (item: DashboardForm) => void) {
    setOpen(false)
    action?.(form)
  }

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        disabled={busy}
        aria-label="Plus d’actions"
        aria-expanded={menuOpen}
        onClick={() => setOpen(!menuOpen)}
        className={`group/action relative ${iconButtonClass}`}
      >
        {!menuOpen && <ActionHint label="Plus d’actions" />}
        <MoreHorizontalIcon />
      </button>
      {menuOpen && (
        <div className="absolute right-0 z-30 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => run(onRename)}
          >
            Renommer
          </button>
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => run(onDuplicate)}
          >
            Dupliquer
          </button>
          {isArchived ? (
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => run(onRestore)}
            >
              Désarchiver
            </button>
          ) : (
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => run(onArchive)}
            >
              Archiver
            </button>
          )}
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"
            onClick={() => run(onDelete)}
          >
            Supprimer…
          </button>
        </div>
      )}
    </div>
  )
}

function FormActionButtons(props: FormCardProps & FormItemActions) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div
      className={`flex shrink-0 items-center gap-1.5 transition-opacity duration-150 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100 ${
        menuOpen
          ? 'pointer-events-auto opacity-100'
          : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100'
      }`}
    >
      <CopyPublicUrlButton form={props.form} busy={props.busy} />
      <FormCardMenu {...props} onOpenChange={setMenuOpen} />
    </div>
  )
}

export function FormRecentCard({ form, ...actions }: FormListItemProps) {
  const { activeWorkspaceId } = useWorkspace()
  return (
    <div className="group relative flex min-w-[180px] flex-1 flex-col rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-sm sm:min-w-[200px]">
      <Link
        to={formEditPath(form.id, activeWorkspaceId)}
        className="flex flex-1 flex-col items-center px-4 pb-12 pt-6 text-center"
      >
        <div className="mb-4">
          <FormKindLogo scheduling={form.scheduling} size="md" />
        </div>
        <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">{form.title}</h3>
        <p className="mt-2 text-xs text-slate-500">
          Modifié il y a {form.modifiedAgo} · {fieldCountLabel(form.fieldCount)}
        </p>
        <span className="mt-2 text-[11px] font-medium text-slate-400">{form.status}</span>
      </Link>
      <div className="absolute bottom-3 right-3">
        <FormActionButtons form={form} {...actions} />
      </div>
    </div>
  )
}

export function FormListItem({ form, ...actions }: FormListItemProps) {
  const { activeWorkspaceId } = useWorkspace()
  return (
    <div className="group flex w-full items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-4 transition hover:border-slate-300 sm:px-5">
      <Link
        to={formEditPath(form.id, activeWorkspaceId)}
        className="flex min-w-0 flex-1 items-center gap-4 text-left transition hover:opacity-90"
      >
        <FormKindLogo scheduling={form.scheduling} size="sm" />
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
      <FormActionButtons form={form} {...actions} />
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
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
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
    </div>,
    document.body,
  )
}

type RenameModalProps = {
  form: DashboardForm
  busy?: boolean
  error?: string | null
  onSave: (title: string) => void
  onCancel: () => void
}

export function RenameFormModal({
  form,
  busy = false,
  error,
  onSave,
  onCancel,
}: RenameModalProps) {
  const [value, setValue] = useState(form.title)

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Renommer votre formulaire</h2>
          <button type="button" onClick={onCancel} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>
        <input
          autoFocus
          value={value}
          disabled={busy}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              onSave(value.trim() || form.title)
            }
          }}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 disabled:opacity-60"
        />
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
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onSave(value.trim() || form.title)}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Enregistrement…' : 'Continuer'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
