import { useState } from 'react'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import { CreateWorkspaceModal } from './CreateWorkspaceModal'

type WorkspaceSwitcherProps = {
  onMenuClose?: () => void
}

export function WorkspaceSwitcher({ onMenuClose }: WorkspaceSwitcherProps) {
  const {
    workspaces,
    activeWorkspaceId,
    activeWorkspace,
    isLoading,
    switchWorkspace,
  } = useWorkspace()

  const [isOpen, setIsOpen] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const label = activeWorkspace?.name ?? 'Espace de travail'

  async function handleSelect(workspaceId: number) {
    if (workspaceId === activeWorkspaceId) {
      setIsOpen(false)
      return
    }
    try {
      await switchWorkspace(workspaceId)
      setIsOpen(false)
      onMenuClose?.()
    } catch {
      // erreur gérée dans le contexte
    }
  }

  return (
    <>
      <div className="relative mb-6">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-left text-sm font-medium text-white transition hover:bg-white/10"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
        >
          <span className="min-w-0 truncate">{isLoading ? 'Chargement…' : label}</span>
          <svg
            viewBox="0 0 20 20"
            className={`h-4 w-4 shrink-0 text-white/70 transition ${isOpen ? 'rotate-180' : ''}`}
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.73a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.27a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        {isOpen && (
          <div
            className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-white/10 bg-slate-900 shadow-lg"
            role="listbox"
          >
            {workspaces.length === 0 ? (
              <p className="px-3 py-2 text-xs text-white/60">Aucun espace disponible.</p>
            ) : (
              workspaces.map((workspace) => (
                <button
                  key={workspace.id}
                  type="button"
                  role="option"
                  aria-selected={workspace.id === activeWorkspaceId}
                  onClick={() => handleSelect(workspace.id)}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-white/10 ${
                    workspace.id === activeWorkspaceId ? 'bg-white/10 text-white' : 'text-white/80'
                  }`}
                >
                  <span className="truncate font-medium">{workspace.name}</span>
                  <span className="shrink-0 text-[10px] uppercase tracking-wide text-white/50">
                    {workspace.myRole}
                  </span>
                </button>
              ))
            )}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false)
                setShowCreateModal(true)
              }}
              className="w-full border-t border-white/10 px-3 py-2.5 text-left text-sm font-medium text-[#93c5fd] transition hover:bg-white/5"
            >
              + Nouvel espace
            </button>
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateWorkspaceModal onClose={() => setShowCreateModal(false)} />
      )}
    </>
  )
}
