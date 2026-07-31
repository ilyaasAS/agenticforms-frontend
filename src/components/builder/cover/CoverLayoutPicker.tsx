import type { CoverLayoutId } from './coverTypes'
import { COVER_LAYOUTS, isCustomCoverLayout } from './coverTypes'

type CoverLayoutPickerProps = {
  value: CoverLayoutId
  onChange: (layout: CoverLayoutId) => void
  onReset: () => void
}

const BLUE = '#3b82f6'
const GRAY_LINE = '#d1d5db'
const GRAY_PANEL = '#e5e7eb'

/** Option 1 — Centré / aucun média : rectangle vide. */
function IconCentered({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 44 36" className="h-full w-full" aria-hidden>
      <rect
        x="3"
        y="4"
        width="38"
        height="28"
        rx="3"
        fill={active ? BLUE : GRAY_PANEL}
        stroke={active ? '#2563eb' : '#e5e7eb'}
        strokeWidth="1.5"
      />
    </svg>
  )
}

/** Option 2 — Split gauche : média bleu | faux texte. */
function IconSplitLeft() {
  return (
    <svg viewBox="0 0 44 36" className="h-full w-full" aria-hidden>
      <rect x="3" y="4" width="38" height="28" rx="3" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="1" />
      <rect x="4" y="5" width="17" height="26" rx="2" fill={BLUE} />
      <rect x="25" y="12" width="12" height="2.5" rx="1" fill={GRAY_LINE} />
      <rect x="25" y="17.5" width="9" height="2.5" rx="1" fill={GRAY_LINE} />
    </svg>
  )
}

/** Option 3 — Split droite : faux texte | média bleu. */
function IconSplitRight() {
  return (
    <svg viewBox="0 0 44 36" className="h-full w-full" aria-hidden>
      <rect x="3" y="4" width="38" height="28" rx="3" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="1" />
      <rect x="7" y="12" width="12" height="2.5" rx="1" fill={GRAY_LINE} />
      <rect x="7" y="17.5" width="9" height="2.5" rx="1" fill={GRAY_LINE} />
      <rect x="23" y="5" width="17" height="26" rx="2" fill={BLUE} />
    </svg>
  )
}

/** Option 4 — Background / plein écran : icône Image (montagnes). */
function IconBackground() {
  return (
    <svg viewBox="0 0 44 36" className="h-full w-full" aria-hidden>
      <rect x="3" y="4" width="38" height="28" rx="3" fill="#f3f4f6" stroke="#e5e7eb" strokeWidth="1" />
      <path
        d="M10 26 L18 14 L24 22 L28 17 L34 26 Z"
        fill="#9ca3af"
        opacity="0.85"
      />
      <circle cx="30" cy="12" r="3" fill="#9ca3af" opacity="0.85" />
    </svg>
  )
}

function LayoutGlyph({ id, active }: { id: CoverLayoutId; active: boolean }) {
  switch (id) {
    case 'centered':
      return <IconCentered active={active} />
    case 'split-left':
      return <IconSplitLeft />
    case 'split-right':
      return <IconSplitRight />
    case 'card':
      return <IconBackground />
    default:
      return <IconCentered active={active} />
  }
}

function buttonClass(id: CoverLayoutId, active: boolean): string {
  const base =
    'flex h-9 w-11 items-center justify-center overflow-hidden rounded-lg border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40'

  if (!active) {
    return `${base} border-gray-200 bg-gray-100 hover:border-gray-300 hover:bg-gray-50`
  }

  if (id === 'centered') {
    return `${base} border-blue-600 bg-blue-500 shadow-sm`
  }

  return `${base} border-2 border-blue-500 bg-blue-50/20 shadow-sm`
}

export function CoverLayoutPicker({ value, onChange, onReset }: CoverLayoutPickerProps) {
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {COVER_LAYOUTS.map((layout) => {
          const active = value === layout.id
          return (
            <button
              key={layout.id}
              type="button"
              title={layout.label}
              onClick={() => onChange(layout.id)}
              className={buttonClass(layout.id, active)}
              aria-pressed={active}
              aria-label={layout.label}
            >
              <LayoutGlyph id={layout.id} active={active} />
            </button>
          )
        })}
      </div>
      {isCustomCoverLayout(value) ? (
        <button
          type="button"
          onClick={onReset}
          className="mt-2 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          ✕ Réinitialiser la disposition
        </button>
      ) : null}
    </div>
  )
}
