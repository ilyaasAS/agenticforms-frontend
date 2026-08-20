import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'

import {
  CATALOG_MIME,
  ELEMENT_BADGE_BASE_CLASS,
  ELEMENT_BADGE_TONE_CLASS,
  ELEMENT_CATALOG,
  ELEMENT_CATEGORIES,
  ELEMENT_FEATURE_BADGE_CLASS,
  type CatalogElement,
  type ElementCatalogSection,
} from './elementCatalog'

type ElementsPanelProps = {
  onInsert: (element: CatalogElement) => void
  categoryIds?: Array<(typeof ELEMENT_CATEGORIES)[number]['id']>
  elementSections?: ElementCatalogSection[]
  excludePageFeatures?: boolean
  embedded?: boolean
}

function catalogElementById(id: string): CatalogElement | undefined {
  return ELEMENT_CATALOG.find((item) => item.id === id)
}

function resolveCatalogSections(
  categoryIds: Array<(typeof ELEMENT_CATEGORIES)[number]['id']> | undefined,
  elementSections: ElementCatalogSection[] | undefined,
  excludePageFeatures: boolean,
  query: string,
): Array<{ label: string; items: CatalogElement[] }> {
  const q = query.trim().toLowerCase()
  const matchesQuery = (item: CatalogElement) =>
    !q || item.label.toLowerCase().includes(q) || item.id.includes(q)
  const matchesFeature = (item: CatalogElement) =>
    !excludePageFeatures || !item.pageFeature

  if (elementSections?.length) {
    return elementSections
      .map((section) => ({
        label: section.label,
        items: section.elementIds
          .map((id) => catalogElementById(id))
          .filter((item): item is CatalogElement => Boolean(item))
          .filter(matchesFeature)
          .filter(matchesQuery),
      }))
      .filter((section) => section.items.length > 0)
  }

  const allowedCategories = categoryIds ?? ELEMENT_CATEGORIES.map((category) => category.id)
  return ELEMENT_CATEGORIES.filter((category) => allowedCategories.includes(category.id))
    .map((category) => ({
      label: category.label,
      items: ELEMENT_CATALOG.filter((item) => {
        if (item.category !== category.id) return false
        if (!matchesFeature(item)) return false
        return matchesQuery(item)
      }),
    }))
    .filter((category) => category.items.length > 0)
}

function ElementBadge({
  element,
  variant = 'grid',
}: {
  element: CatalogElement
  variant?: 'grid' | 'row'
}) {
  const toneClass = ELEMENT_BADGE_TONE_CLASS[element.badgeTone]
  const sizeClass =
    variant === 'row' ? ELEMENT_FEATURE_BADGE_CLASS : ELEMENT_BADGE_BASE_CLASS
  const badgeClass = `${sizeClass} ${toneClass}`
  const iconSize = variant === 'row' ? 16 : 18

  if (element.badgeTone === 'heading' || element.id === 'h1') {
    return (
      <span className={`${badgeClass} text-xs font-bold`} aria-hidden>
        H1
      </span>
    )
  }

  const Icon = element.icon
  if (!Icon) {
    return (
      <span className={`${badgeClass} text-[11px] font-bold`} aria-hidden>
        {element.label[0]}
      </span>
    )
  }

  return (
    <span className={badgeClass} aria-hidden>
      <Icon size={iconSize} strokeWidth={2} />
    </span>
  )
}

export function ElementsPanel({
  onInsert,
  categoryIds,
  elementSections,
  excludePageFeatures = false,
  embedded = false,
}: ElementsPanelProps) {
  const [query, setQuery] = useState('')

  const filteredByCategory = useMemo(
    () => resolveCatalogSections(categoryIds, elementSections, excludePageFeatures, query),
    [categoryIds, elementSections, excludePageFeatures, query],
  )

  const catalog = (
      <div className={embedded ? 'pb-2' : 'min-h-0 flex-1 overflow-y-auto px-4 pb-5'}>
        {filteredByCategory.map((category) => (
          <section key={category.label}>
            <p className="mt-5 mb-3 text-[11px] font-bold tracking-wider text-gray-400 uppercase">
              {category.label}
            </p>
            <div
              className={
                category.items.some((item) => item.fullWidth)
                  ? 'flex flex-col gap-2'
                  : 'grid grid-cols-3 gap-2.5'
              }
            >
              {category.items.map((element) => {
                const isFeature = Boolean(element.fullWidth)
                const clickOnly = Boolean(element.pageFeature)
                return (
                  <div
                    key={element.id}
                    role="button"
                    tabIndex={0}
                    draggable={!clickOnly}
                    onDragStart={
                      clickOnly
                        ? undefined
                        : (event) => {
                            event.stopPropagation()
                            try {
                              event.dataTransfer.clearData()
                            } catch {
                              // ignore
                            }
                            event.dataTransfer.setData('text/plain', element.id)
                            event.dataTransfer.setData(CATALOG_MIME, element.id)
                            event.dataTransfer.effectAllowed = 'copy'
                          }
                    }
                    onClick={() => onInsert(element)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        onInsert(element)
                      }
                    }}
                    title={
                      clickOnly
                        ? `${element.label} — cliquez pour ajouter (fixe en haut de page)`
                        : `${element.label} — cliquez ou glissez vers la page`
                    }
                    className={
                      isFeature
                        ? `flex w-full items-center gap-3 rounded-xl border border-[#e5e7eb] bg-white px-3 py-2.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition select-none hover:border-slate-300 hover:shadow-sm ${
                            clickOnly
                              ? 'cursor-pointer'
                              : 'cursor-grab active:cursor-grabbing'
                          }`
                        : `flex min-h-[4.75rem] flex-col items-center justify-center gap-1.5 rounded-xl border border-gray-100 bg-white px-1.5 py-3 text-center shadow-xs transition select-none hover:border-[#2563eb] hover:shadow-sm ${
                            clickOnly
                              ? 'cursor-pointer'
                              : 'cursor-grab active:cursor-grabbing'
                          }`
                    }
                  >
                    <ElementBadge
                      element={element}
                      variant={isFeature ? 'row' : 'grid'}
                    />
                    <span
                      className={
                        isFeature
                          ? 'min-w-0 flex-1 truncate text-[13px] leading-snug font-medium text-slate-800'
                          : 'max-w-full px-0.5 text-[11px] leading-tight font-semibold text-gray-800'
                      }
                    >
                      {element.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        ))}

        {filteredByCategory.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">Aucun élément trouvé.</p>
        ) : null}
      </div>
  )

  if (embedded) {
    return catalog
  }

  return (
    <aside className="flex h-full w-full flex-col bg-white">
      <div className="border-b border-gray-200 px-4 py-3">
        <div className="relative">
          <Search
            size={15}
            strokeWidth={2}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher des champs..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
          />
        </div>
      </div>

      {catalog}

      <p className="border-t border-gray-200 px-4 py-2.5 text-[10px] text-slate-400">
        Glissez un élément dans la zone d’édition, ou cliquez pour l’ajouter. La barre de
        progression s’ajoute uniquement au clic (fixe en haut).
      </p>
    </aside>
  )
}
