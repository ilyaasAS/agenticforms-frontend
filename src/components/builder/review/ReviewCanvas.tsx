import { useState, type ReactNode } from 'react'
import { Copy, GripVertical, Settings, Trash2 } from 'lucide-react'
import type { FormPage, FormQuestion, FormTheme } from '../../dashboard/forms/formData'
import {
  SecondaryBlockPreview,
} from '../ending/EndingCanvas'
import {
  createEndingBlock,
  type EndingBlock,
} from '../ending/endingTypes'
import type { Calculation } from '../logic/types'
import type { ReviewConfig, ReviewRow } from './reviewTypes'
import { reviewButtonTextColor } from './reviewTypes'
import { normalizeContentBlocks } from '../fields/formEndingBridge'

export type ReviewCanvasSelection =
  | { kind: 'block'; id: string }
  | { kind: 'summary' }
  | { kind: 'button' }

type ReviewCanvasProps = {
  contentBlocks: EndingBlock[]
  rows: ReviewRow[]
  config: ReviewConfig
  theme: FormTheme
  questions?: FormQuestion[]
  pages?: FormPage[]
  calculations?: Calculation[]
  selected: ReviewCanvasSelection | null
  settingsSelection: ReviewCanvasSelection | null
  onSelect: (selection: ReviewCanvasSelection | null) => void
  onOpenSettings: (selection: ReviewCanvasSelection) => void
  onUpdateBlock: (blockId: string, patch: Partial<EndingBlock>) => void
  onDuplicateBlock: (blockId: string) => void
  onDeleteBlock: (blockId: string) => void
  onPickImage?: (blockId: string) => void
}

function BlockChrome({
  selected,
  accentColor,
  leftChrome,
  rightChrome,
  onSelect,
  children,
}: {
  selected: boolean
  accentColor: string
  leftChrome: ReactNode
  rightChrome: ReactNode
  onSelect: () => void
  children: ReactNode
}) {
  const [hovered, setHovered] = useState(false)
  const showOutline = hovered || selected
  const showGrip = hovered || selected
  const showActions = selected

  return (
    <div
      className="relative"
      data-review-chrome
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className={`flex items-stretch rounded-xl border transition ${
          showOutline ? 'ring-1' : 'border-transparent'
        }`}
        style={
          showOutline
            ? { borderColor: accentColor, boxShadow: `0 0 0 1px ${accentColor}33` }
            : undefined
        }
        onClick={(event) => {
          event.stopPropagation()
          onSelect()
        }}
      >
        <div
          className={`flex w-7 shrink-0 items-center justify-center self-center ${
            showGrip ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          {leftChrome}
        </div>
        <div className="min-w-0 flex-1 py-2 pr-2">{children}</div>
      </div>
      <div
        className={`absolute top-2 left-full z-[60] ml-2 transition ${
          showActions ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        {rightChrome}
      </div>
    </div>
  )
}

function grip() {
  return (
    <span className="cursor-grab text-slate-400" aria-hidden>
      <GripVertical size={16} strokeWidth={2} />
    </span>
  )
}

/** Garantit un bloc Titre (heading) sur la page Revoir — même élément catalogue. */
export function ensureReviewContentBlocks(
  page: Pick<FormPage, 'title' | 'description' | 'contentBlocks'>,
): EndingBlock[] {
  // Déjà initialisé (même tableau vide après suppression) → ne pas recréer.
  if (page.contentBlocks != null) {
    return normalizeContentBlocks(page.contentBlocks)
  }

  const title = page.title?.trim() || 'Veuillez vérifier votre soumission.'
  const description = page.description?.trim() || 'Mettez à jour les informations si besoin.'
  const heading = createEndingBlock('heading', {
    label: 'Titre',
    text: title,
    description,
    alignment: 'left',
    level: 'h1',
  })
  return normalizeContentBlocks([heading])
}

/**
 * Canvas page Revoir (Fillout-like) :
 * - les blocs catalogue (Titre, etc.) avec paramètres / dupliquer / supprimer à droite
 * - le bloc « Revoir » (liste) avec paramètres à droite
 */
export function ReviewCanvas({
  contentBlocks,
  rows,
  config,
  theme,
  questions = [],
  pages = [],
  calculations = [],
  selected,
  settingsSelection,
  onSelect,
  onOpenSettings,
  onUpdateBlock,
  onDuplicateBlock,
  onDeleteBlock,
  onPickImage,
}: ReviewCanvasProps) {
  const showEdit = config.showEditButtons
  const accent = theme.buttonBg || '#2563eb'

  function blockActions(block: EndingBlock) {
    const settingsOpen =
      settingsSelection?.kind === 'block' && settingsSelection.id === block.id
    return (
      <div className="flex flex-col items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-md">
        <button
          type="button"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onOpenSettings({ kind: 'block', id: block.id })
          }}
          className={`flex h-8 w-8 items-center justify-center rounded-full ${
            settingsOpen ? 'bg-blue-50 text-[#2563eb]' : 'text-[#2563eb] hover:bg-slate-50'
          }`}
          aria-label="Paramètres"
          title="Paramètres"
        >
          <Settings size={16} strokeWidth={2} />
        </button>
        <button
          type="button"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onDuplicateBlock(block.id)
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-50"
          aria-label="Dupliquer"
          title="Dupliquer"
        >
          <Copy size={15} strokeWidth={2} />
        </button>
        <button
          type="button"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onDeleteBlock(block.id)
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50"
          aria-label="Supprimer"
          title="Supprimer"
        >
          <Trash2 size={15} strokeWidth={2} />
        </button>
      </div>
    )
  }

  const summarySettingsOpen = settingsSelection?.kind === 'summary'
  const buttonSettingsOpen = settingsSelection?.kind === 'button'
  const buttonBg = config.submitButtonBg?.trim() || theme.buttonBg
  const buttonFg = reviewButtonTextColor(config.submitButtonBg, theme.buttonText)

  return (
    <div
      className="relative w-full max-w-xl space-y-3 pr-14 text-left"
      style={{ color: theme.textColor }}
      onClick={() => onSelect(null)}
    >
      {contentBlocks.map((block) => {
        const isSelected = selected?.kind === 'block' && selected.id === block.id
        return (
          <BlockChrome
            key={block.id}
            selected={isSelected}
            accentColor={accent}
            leftChrome={grip()}
            rightChrome={blockActions(block)}
            onSelect={() => onSelect({ kind: 'block', id: block.id })}
          >
            <SecondaryBlockPreview
              block={block}
              theme={theme}
              questions={questions}
              pages={pages}
              calculations={calculations}
              onUpdate={(patch) => onUpdateBlock(block.id, patch)}
              onPickImage={() => onPickImage?.(block.id)}
            />
          </BlockChrome>
        )
      })}

      <BlockChrome
        selected={selected?.kind === 'summary'}
        accentColor={accent}
        leftChrome={grip()}
        rightChrome={
          <div className="flex flex-col items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-md">
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                onOpenSettings({ kind: 'summary' })
              }}
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                summarySettingsOpen ? 'bg-blue-50 text-[#2563eb]' : 'text-[#2563eb] hover:bg-slate-50'
              }`}
              aria-label="Paramètres"
              title="Paramètres"
            >
              <Settings size={16} strokeWidth={2} />
            </button>
          </div>
        }
        onSelect={() => onSelect({ kind: 'summary' })}
      >
        <div
          className="overflow-hidden rounded-2xl border"
          style={{ borderColor: theme.inputBorder, backgroundColor: theme.inputBg }}
        >
          {rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm" style={{ color: theme.mutedColor }}>
              Aucun champ à afficher. Cochez des champs dans les paramètres.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: theme.inputBorder }}>
              {rows.map((row) => (
                <li
                  key={
                    row.kind === 'scheduling'
                      ? `scheduling-${row.sourcePageId ?? row.label}`
                      : `field-${row.fieldId ?? row.label}`
                  }
                  className="flex items-start justify-between gap-4 px-4 py-3"
                  style={{ borderColor: theme.inputBorder }}
                >
                  <span className="shrink-0 text-sm font-medium">{row.label}</span>
                  <div className="flex min-w-0 flex-1 items-start justify-end gap-3">
                    <span
                      className={`min-w-0 text-right text-sm break-words ${
                        row.unanswered ? 'italic opacity-70' : ''
                      }`}
                      style={{ color: row.unanswered ? theme.mutedColor : theme.textColor }}
                    >
                      {row.value}
                    </span>
                    {showEdit ? (
                      <span
                        className="shrink-0 text-sm font-medium opacity-70"
                        style={{ color: theme.buttonBg }}
                      >
                        Modifier
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </BlockChrome>

      <BlockChrome
        selected={selected?.kind === 'button'}
        accentColor={accent}
        leftChrome={grip()}
        rightChrome={
          <div className="flex flex-col items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-md">
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                onOpenSettings({ kind: 'button' })
              }}
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                buttonSettingsOpen ? 'bg-blue-50 text-[#2563eb]' : 'text-[#2563eb] hover:bg-slate-50'
              }`}
              aria-label="Paramètres"
              title="Paramètres"
            >
              <Settings size={16} strokeWidth={2} />
            </button>
          </div>
        }
        onSelect={() => onSelect({ kind: 'button' })}
      >
        <div className="pt-1">
          <div
            className={
              config.submitButtonAlign === 'stretch'
                ? 'flex w-full flex-col items-stretch gap-2'
                : `flex flex-col gap-2 ${
                    config.submitButtonAlign === 'left'
                      ? 'items-start'
                      : config.submitButtonAlign === 'center'
                        ? 'items-center'
                        : 'items-end'
                  }`
            }
          >
            <button
              type="button"
              disabled
              className={`rounded-full px-6 py-3 text-sm font-semibold opacity-90 ${
                config.submitButtonAlign === 'stretch' ? 'w-full' : ''
              }`}
              style={{ backgroundColor: buttonBg, color: buttonFg }}
            >
              {config.submitButtonText || 'Soumettre'}
            </button>
            {config.showSkipButton ? (
              <span className="text-sm font-medium underline opacity-80" style={{ color: theme.mutedColor }}>
                {config.skipButtonText || 'Passer'}
              </span>
            ) : null}
          </div>
        </div>
      </BlockChrome>
    </div>
  )
}
