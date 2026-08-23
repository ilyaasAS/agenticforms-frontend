import { useCallback, useEffect, useLayoutEffect, useRef, useState, type DragEvent } from 'react'
import { createPortal } from 'react-dom'
import { MoreVertical } from 'lucide-react'
import type { FormPage } from '../../dashboard/forms/formData'
import { pageNavLabel } from '../../dashboard/forms/formData'
import { plainTextFromEndingHtml } from '../ending/sanitizeEndingHtml'
import { PageTypeGlyph } from './pageTypeIcons'
import { ConfirmActionModal } from '../../ui/ConfirmActionModal'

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

function pageTabLabel(page: FormPage): string {
  return plainTextFromEndingHtml(pageNavLabel(page)) || page.type
}

/** Cover / Login / Ending : figés comme Fillout (début / fin). */
function isPageLocked(page: FormPage): boolean {
  return page.type === 'cover' || page.type === 'login' || page.type === 'ending'
}

/** Zone déplaçable = entre login + covers et les endings. */
function movableRange(pages: FormPage[]): { first: number; last: number } {
  let first = 0
  while (
    first < pages.length &&
    (pages[first]?.type === 'login' ||
      pages[first]?.type === 'cover')
  ) {
    first += 1
  }
  let last = pages.length - 1
  while (last >= 0 && pages[last]?.type === 'ending') last -= 1
  return { first, last }
}

/**
 * Barre d’onglets pages — UX Fillout :
 * - actif : MoreVertical à gauche (menu) + titre gras
 * - inactif : icône de type + titre grisé
 * - DnD : Cover 1er / Ending dernier (non déplaçables), le reste oui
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
  const [pageToDelete, setPageToDelete] = useState<FormPage | null>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [dragCard, setDragCard] = useState<{
    label: string
    width: number
    height: number
  } | null>(null)
  const dragIndexRef = useRef<number | null>(null)
  const dragCardElRef = useRef<HTMLDivElement | null>(null)
  const dragPointerRef = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 })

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
    const estimatedHeight = 180
    const openAbove = rect.top >= estimatedHeight + gap
    const top = openAbove ? rect.top - gap : rect.bottom + gap
    setMenuPos({ top, left })
  }, [])

  const openMenu = useCallback(
    (pageId: string) => {
      setMenuPageId(pageId)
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
    setRenameValue(pageTabLabel(page))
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
    if (pages.length <= 1) return
    setPageToDelete(page)
  }

  function confirmDeletePage() {
    if (!pageToDelete) return
    onDelete(pageToDelete.id)
    setPageToDelete(null)
  }

  function clampDropTarget(targetIndex: number): number | null {
    const from = dragIndexRef.current
    if (from == null) return null
    const { first, last } = movableRange(pages)
    if (first > last) return null
    if (from < first || from > last) return null
    // Drop sur Cover / Login → 1re position mobile ; sur Ending → dernière mobile
    let to = targetIndex
    if (pages[targetIndex]?.type === 'login' || pages[targetIndex]?.type === 'cover') to = first
    else if (pages[targetIndex]?.type === 'ending') to = last
    return Math.max(first, Math.min(to, last))
  }

  function handleDragOver(event: DragEvent, index: number) {
    const to = clampDropTarget(index)
    if (to == null) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setDropIndex(to)
  }

  function handleDrop(event: DragEvent, index: number) {
    event.preventDefault()
    const from = dragIndexRef.current
    const to = clampDropTarget(index)
    dragIndexRef.current = null
    setDragIndex(null)
    setDropIndex(null)
    if (from == null || to == null || from === to) return
    onReorder(from, to)
  }

  function clearDrag() {
    dragIndexRef.current = null
    setDragIndex(null)
    setDropIndex(null)
    setDragCard(null)
  }

  function updateDragCardPosition(clientX: number, clientY: number) {
    if (clientX === 0 && clientY === 0) return
    dragPointerRef.current.x = clientX
    dragPointerRef.current.y = clientY
    const el = dragCardElRef.current
    if (!el) return
    const { offsetX, offsetY } = dragPointerRef.current
    el.style.left = `${clientX - offsetX}px`
    el.style.top = `${clientY - offsetY}px`
  }

  function startPageDrag(event: DragEvent, page: FormPage, index: number, chip: HTMLElement | null) {
    if (isPageLocked(page) || renamingId === page.id) {
      event.preventDefault()
      return
    }
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', page.id)

    // Cache l’image native (souvent grisée) — on affiche notre carte flottante Fillout.
    const empty = document.createElement('div')
    empty.style.width = '1px'
    empty.style.height = '1px'
    empty.style.opacity = '0'
    document.body.appendChild(empty)
    event.dataTransfer.setDragImage(empty, 0, 0)
    window.setTimeout(() => empty.remove(), 0)

    if (chip) {
      const rect = chip.getBoundingClientRect()
      const offsetX = event.clientX - rect.left
      const offsetY = event.clientY - rect.top
      dragPointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        offsetX,
        offsetY,
      }
      setDragCard({
        label: pageTabLabel(page),
        width: rect.width,
        height: rect.height,
      })
    }

    dragIndexRef.current = index
    setDragIndex(index)
    closeMenu()
  }

  function handleDragMove(event: DragEvent) {
    if (dragIndexRef.current == null) return
    updateDragCardPosition(event.clientX, event.clientY)
  }

  const menuPage = menuPageId ? pages.find((page) => page.id === menuPageId) : null
  const { first: firstMovable, last: lastMovable } = movableRange(pages)

  return (
    <>
      <div
        className="flex max-w-full items-center gap-0.5 overflow-x-auto overflow-y-visible py-1"
        onDragOver={handleDragMove}
      >
        {pages.map((page, index) => {
          const active = page.id === activePageId
          const menuOpen = menuPageId === page.id
          const isRenaming = renamingId === page.id
          const locked = isPageLocked(page)
          const canDrag = !locked && !isRenaming
          const isDragging = dragIndex === index
          const isDropTarget =
            dropIndex === index && dragIndex != null && dragIndex !== index
          const showDropLineBefore =
            dragIndex != null &&
            dropIndex === index &&
            dragIndex !== index &&
            index >= firstMovable &&
            index <= lastMovable

          return (
            <div
              key={page.id}
              className="relative shrink-0"
              onDragOver={(event) => {
                handleDragMove(event)
                handleDragOver(event, index)
              }}
              onDrop={(event) => handleDrop(event, index)}
            >
              {showDropLineBefore ? (
                <span
                  className="pointer-events-none absolute top-1 bottom-2 -left-0.5 z-10 w-0.5 rounded-full bg-[#2563eb]"
                  aria-hidden
                />
              ) : null}
              <div
                draggable={canDrag}
                onDragStart={(event) => {
                  const chip = event.currentTarget as HTMLElement
                  startPageDrag(event, page, index, chip)
                }}
                onDrag={handleDragMove}
                onDragEnd={clearDrag}
                className={`relative flex items-center gap-1 rounded-lg px-1.5 py-1 transition ${
                  isDragging
                    ? 'scale-[0.98] border border-dashed border-slate-300 bg-slate-100/70 opacity-35 shadow-none'
                    : isDropTarget
                      ? 'bg-blue-50/60'
                      : active
                        ? 'bg-white'
                        : 'hover:bg-slate-50'
                } ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
              >
                {active && !isDragging ? (
                  <span
                    className="pointer-events-none absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-slate-900"
                    aria-hidden
                  />
                ) : null}
                {active ? (
                  <button
                    type="button"
                    ref={(node) => {
                      if (node) triggerRefs.current.set(page.id, node)
                      else triggerRefs.current.delete(page.id)
                    }}
                    aria-label={`Options de la page ${pageTabLabel(page)}`}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    data-page-menu-trigger={page.id}
                    draggable={false}
                    onDragStart={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      if (menuPageId === page.id) closeMenu()
                      else openMenu(page.id)
                    }}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 ${
                      menuOpen ? 'bg-slate-100 text-slate-800' : ''
                    }`}
                  >
                    <MoreVertical size={16} strokeWidth={2} aria-hidden />
                  </button>
                ) : (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center" aria-hidden>
                    <PageTypeGlyph type={page.type} iconSize={14} className="h-6 w-6" />
                  </span>
                )}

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
                    className="w-28 rounded-md bg-white px-2 py-1 text-sm text-slate-900 outline-none ring-2 ring-[#2563eb]/30"
                    aria-label="Renommer la page"
                  />
                ) : (
                  <button
                    type="button"
                    draggable={false}
                    onClick={() => {
                      closeMenu()
                      onSelect(page.id)
                    }}
                    className={`whitespace-nowrap px-1 py-1 text-sm ${
                      active
                        ? 'font-semibold text-slate-900'
                        : 'font-medium text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {pageTabLabel(page)}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {dragCard
        ? createPortal(
            <div
              ref={(node) => {
                dragCardElRef.current = node
                if (node) {
                  const { x, y, offsetX, offsetY } = dragPointerRef.current
                  node.style.left = `${x - offsetX}px`
                  node.style.top = `${y - offsetY}px`
                }
              }}
              aria-hidden
              className="pointer-events-none fixed z-[10000] flex items-center gap-1 rounded-[10px] border border-slate-200 bg-white px-1.5 py-1 shadow-[0_12px_28px_-6px_rgba(15,23,42,0.22),0_6px_12px_-6px_rgba(15,23,42,0.14)]"
              style={{
                width: dragCard.width,
                minHeight: dragCard.height,
                transform: 'rotate(1.5deg) scale(1.03)',
              }}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center text-slate-500">
                <MoreVertical size={16} strokeWidth={2} />
              </span>
              <span className="whitespace-nowrap px-1 py-1 text-sm font-semibold text-slate-900">
                {dragCard.label}
              </span>
            </div>,
            document.body,
          )
        : null}

      {menuPage && menuPos
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={`Actions page ${pageTabLabel(menuPage)}`}
              style={{
                position: 'fixed',
                top: menuPos.top,
                left: menuPos.left,
                zIndex: 9999,
                transform:
                  menuPos.top <
                  (triggerRefs.current.get(menuPage.id)?.getBoundingClientRect().top ?? 0)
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
              {pages.length > 1 ? (
                <>
                  <div className="my-1 border-t border-slate-100" />
                  <MenuItem
                    icon="🗑️"
                    label="Supprimer"
                    danger
                    onClick={() => handleDelete(menuPage)}
                  />
                </>
              ) : null}
            </div>,
            document.body,
          )
        : null}

      {pageToDelete ? (
        <ConfirmActionModal
          title={`Supprimer « ${pageTabLabel(pageToDelete)} »`}
          message="Toutes les questions posées sur cette page seront supprimées."
          onCancel={() => setPageToDelete(null)}
          onConfirm={confirmDeletePage}
        />
      ) : null}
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
