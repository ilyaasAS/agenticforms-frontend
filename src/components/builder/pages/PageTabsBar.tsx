import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { FormPage } from '../../dashboard/forms/formData'

type PageTabsBarProps = {
  pages: FormPage[]
  activePageId: string
  onSelect: (pageId: string) => void
  onReorder: (fromIndex: number, toIndex: number) => void
  onSetAsFirst: (pageId: string) => void
  onRename: (pageId: string, title: string) => void
  onDuplicate: (pageId: string) => void
  onDelete: (pageId: string) => void
  onCopy: (pageId: string) => void
}

type MenuPosition = { top: number; left: number }

/**
 * Audit fix:
 * 1) Parent `draggable` + overflow-x-auto masquaient / cassaient le clic ···
 * 2) Menu porté via createPortal(document.body) pour éviter le clip du footer
 * 3) Outside-click ignore trigger + portal menu
 */
export function PageTabsBar({
  pages,
  activePageId,
  onSelect,
  onReorder,
  onRename,
  onDuplicate,
  onDelete,
  onCopy,
}: PageTabsBarProps) {
  const [menuPageId, setMenuPageId] = useState<string | null>(null)
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const menuRef = useRef<HTMLDivElement | null>(null)
  const renameInputRef = useRef<HTMLInputElement | null>(null)

  const closeMenu = useCallback(() => {
    setMenuPageId(null)
    setMenuPos(null)
  }, [])

  const updateMenuPosition = useCallback((pageId: string) => {
    const trigger = triggerRefs.current.get(pageId)
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const menuWidth = 208
    const gap = 6
    let left = rect.left
    left = Math.min(left, window.innerWidth - menuWidth - 8)
    left = Math.max(8, left)
    // Place above the trigger; if not enough room, drop below.
    const estimatedHeight = 180
    const openAbove = rect.top >= estimatedHeight + gap
    const top = openAbove ? rect.top - gap : rect.bottom + gap
    setMenuPos({
      top,
      left,
    })
  }, [])

  const openMenu = useCallback(
    (pageId: string) => {
      setMenuPageId(pageId)
      // Position after paint so the trigger ref is current.
      requestAnimationFrame(() => updateMenuPosition(pageId))
    },
    [updateMenuPosition],
  )

  useLayoutEffect(() => {
    if (menuPageId == null) return
    updateMenuPosition(menuPageId)
  }, [menuPageId, updateMenuPosition])

  useEffect(() => {
    if (menuPageId == null) return
    const openId = menuPageId

    function onScrollOrResize() {
      updateMenuPosition(openId)
    }

    function onDocPointerDown(event: PointerEvent) {
      const target = event.target as Node | null
      if (!target) return
      const trigger = triggerRefs.current.get(openId)
      if (trigger?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      closeMenu()
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeMenu()
    }

    window.addEventListener('resize', onScrollOrResize)
    window.addEventListener('scroll', onScrollOrResize, true)
    document.addEventListener('pointerdown', onDocPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('resize', onScrollOrResize)
      window.removeEventListener('scroll', onScrollOrResize, true)
      document.removeEventListener('pointerdown', onDocPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [closeMenu, menuPageId, updateMenuPosition])

  useEffect(() => {
    if (renamingId == null) return
    renameInputRef.current?.focus()
    renameInputRef.current?.select()
  }, [renamingId])

  function startRename(page: FormPage) {
    closeMenu()
    setRenamingId(page.id)
    setRenameValue(page.title || page.type)
  }

  function commitRename() {
    if (renamingId == null) return
    const title = renameValue.trim()
    if (title) onRename(renamingId, title)
    setRenamingId(null)
  }

  function handleCopy(pageId: string) {
    onCopy(pageId)
    closeMenu()
  }

  function handleDelete(page: FormPage) {
    closeMenu()
    if (pages.length <= 1) {
      window.alert('Il doit rester au moins une page.')
      return
    }
    const label = page.title || page.type
    if (window.confirm(`Supprimer la page « ${label} » ? Cette action est irréversible.`)) {
      onDelete(page.id)
    }
  }

  const menuPage = menuPageId ? pages.find((page) => page.id === menuPageId) : null

  return (
    <>
      {/* overflow visible: ne pas clipper (le menu est en portal de toute façon) */}
      <div className="flex max-w-full items-center gap-1 overflow-x-auto overflow-y-visible py-1">
        {pages.map((page, index) => {
          const active = page.id === activePageId
          const menuOpen = menuPageId === page.id
          const isRenaming = renamingId === page.id

          return (
            <div
              key={page.id}
              className="relative shrink-0"
              // Drag uniquement depuis le titre — pas depuis ··· (sinon le clic est mangé).
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragIndex == null || dragIndex === index) return
                onReorder(dragIndex, index)
                setDragIndex(null)
              }}
            >
              <div
                className={`flex items-center gap-0.5 rounded-lg transition ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                } ${dragIndex === index ? 'opacity-50' : ''}`}
              >
                {isRenaming ? (
                  <input
                    ref={renameInputRef}
                    value={renameValue}
                    onChange={(event) => setRenameValue(event.target.value)}
                    onBlur={commitRename}
                    onClick={(event) => event.stopPropagation()}
                    onPointerDown={(event) => event.stopPropagation()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        commitRename()
                      }
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        setRenamingId(null)
                      }
                    }}
                    className="w-28 rounded-lg bg-white px-2 py-1.5 text-sm text-slate-900 outline-none ring-2 ring-[#2563eb]/30"
                    aria-label="Renommer la page"
                  />
                ) : (
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'move'
                      setDragIndex(index)
                      closeMenu()
                    }}
                    onDragEnd={() => setDragIndex(null)}
                    onClick={() => {
                      closeMenu()
                      onSelect(page.id)
                    }}
                    className="cursor-grab px-3 py-2 text-sm font-medium active:cursor-grabbing"
                  >
                    {page.title || page.type}
                  </button>
                )}

                <button
                  type="button"
                  ref={(node) => {
                    if (node) triggerRefs.current.set(page.id, node)
                    else triggerRefs.current.delete(page.id)
                  }}
                  aria-label={`Options de la page ${page.title || page.type}`}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  data-page-menu-trigger={page.id}
                  draggable={false}
                  onDragStart={(event) => {
                    // Empêche le drag HTML5 de voler le clic.
                    event.preventDefault()
                    event.stopPropagation()
                  }}
                  onPointerDown={(event) => {
                    event.stopPropagation()
                  }}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    if (menuPageId === page.id) closeMenu()
                    else openMenu(page.id)
                  }}
                  className={`relative z-10 rounded-md px-1.5 py-1 text-xs leading-none ${
                    active
                      ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
                  }`}
                >
                  ···
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {menuPage && menuPos
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={`Actions page ${menuPage.title || menuPage.type}`}
              style={{
                position: 'fixed',
                top: menuPos.top,
                left: menuPos.left,
                zIndex: 9999,
                transform:
                  menuPos.top < (triggerRefs.current.get(menuPage.id)?.getBoundingClientRect().top ?? 0)
                    ? 'translateY(-100%)'
                    : undefined,
              }}
              className="w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-2xl"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => event.stopPropagation()}
            >
              <MenuItem icon="✏️" label="Renommer" onClick={() => startRename(menuPage)} />
              <MenuItem icon="📋" label="Copier" onClick={() => handleCopy(menuPage.id)} />
              <MenuItem
                icon="📄"
                label="Dupliquer"
                onClick={() => {
                  closeMenu()
                  onDuplicate(menuPage.id)
                }}
              />
              <div className="my-1 border-t border-slate-100" />
              <MenuItem
                icon="🗑️"
                label="Supprimer"
                danger
                onClick={() => handleDelete(menuPage)}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  )
}

function MenuItem({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: string
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onClick()
      }}
      className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition hover:bg-slate-50 ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700'
      }`}
    >
      <span className="w-4 shrink-0 text-center text-sm" aria-hidden>
        {icon}
      </span>
      <span className="font-medium">{label}</span>
    </button>
  )
}
