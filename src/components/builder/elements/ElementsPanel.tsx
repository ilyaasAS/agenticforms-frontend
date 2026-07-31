import { useMemo, useState } from 'react'
import {
  CATALOG_MIME,
  ELEMENT_CATALOG,
  ELEMENT_CATEGORIES,
  type CatalogElement,
  type ElementCategoryId,
} from './elementCatalog'

type ElementsPanelProps = {
  onInsert: (element: CatalogElement) => void
}

export function ElementsPanel({ onInsert }: ElementsPanelProps) {
  const [query, setQuery] = useState('')
  const [openCategory, setOpenCategory] = useState<ElementCategoryId | 'all'>('frequent')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ELEMENT_CATALOG.filter((item) => {
      if (openCategory !== 'all' && item.category !== openCategory) return false
      if (!q) return true
      return item.label.toLowerCase().includes(q) || item.id.includes(q)
    })
  }, [openCategory, query])

  return (
    <aside className="flex h-full w-full flex-col bg-white">
      <div className="border-b border-slate-100 px-3 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Elements</p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search…"
          className="mt-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-[#2563eb]"
        />
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-2 py-2">
        <button
          type="button"
          onClick={() => setOpenCategory('all')}
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
            openCategory === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
          }`}
        >
          All
        </button>
        {ELEMENT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setOpenCategory(cat.id)}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
              openCategory === cat.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {cat.label.split(' ')[0]}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {filtered.map((element) => (
          <button
            key={element.id}
            type="button"
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData(CATALOG_MIME, element.id)
              event.dataTransfer.effectAllowed = 'copy'
            }}
            onClick={() => onInsert(element)}
            className="flex w-full cursor-grab items-start gap-2 rounded-lg border border-transparent px-2.5 py-2 text-left transition hover:border-slate-200 hover:bg-slate-50 active:cursor-grabbing"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-bold text-slate-600">
              {element.label[0]}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-slate-800">{element.label}</span>
              {element.stub ? (
                <span className="text-[10px] font-medium uppercase tracking-wide text-amber-600">
                  Stub
                </span>
              ) : (
                <span className="text-[10px] text-slate-400">{element.fieldType}</span>
              )}
            </span>
          </button>
        ))}
        {filtered.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-slate-400">Aucun élément</p>
        ) : null}
      </div>
      <p className="border-t border-slate-100 px-3 py-2 text-[10px] text-slate-400">
        Glissez un élément dans la zone d’édition, ou cliquez pour l’ajouter.
      </p>
    </aside>
  )
}
