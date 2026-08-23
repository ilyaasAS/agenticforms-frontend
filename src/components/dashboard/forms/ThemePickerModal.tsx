import { useMemo, useState, type ReactNode } from 'react'
import { Search, Sparkles, X } from 'lucide-react'
import { formThemes, getTheme, type FormTheme, type FormThemeId } from './formData'
import { AiThemeImageModal } from './AiThemeImageModal'
import { ComingSoonBadge } from '../create/ComingSoonGate'
import { SHOW_AI_FEATURES } from '../cdaUiFlags'

type ThemePickerPanelProps = {
  currentThemeId: FormThemeId
  onSelect: (themeId: FormThemeId) => void
  /** Applique un thème généré depuis une image Unsplash. */
  onApplyAiTheme?: (imageUrl: string) => void
  onClose: () => void
}

type ThemeTab = 'current' | 'all'

function ThemePreviewCard({
  theme,
  selected,
  badge,
  onClick,
  action,
}: {
  theme: FormTheme
  selected?: boolean
  badge?: string
  onClick?: () => void
  action?: ReactNode
}) {
  const content = (
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-slate-800">{theme.name}</p>
        <div className="flex shrink-0 items-center gap-1.5">
          {badge ? (
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-900"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
            >
              {badge}
            </span>
          ) : null}
          {action}
        </div>
      </div>
      <div
        className="flex items-center gap-2 rounded-lg p-3"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        <div
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded border px-2 py-1.5 text-[10px]"
          style={{
            backgroundColor: theme.inputBg,
            borderColor: theme.inputBorder,
            color: theme.mutedColor,
          }}
        >
          <span aria-hidden>✉</span>
          <span className="truncate">Texte</span>
        </div>
        <div
          className="h-7 w-10 shrink-0 rounded"
          style={{ backgroundColor: theme.buttonBg }}
          aria-hidden
        />
      </div>
    </>
  )

  if (!onClick) {
    return (
      <div
        className={`rounded-xl border p-3 ${selected ? 'border-2' : 'border-slate-200'}`}
        style={selected ? { borderColor: theme.buttonBg } : undefined}
      >
        {content}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border p-3 text-left transition ${
        selected ? 'border-2 shadow-sm' : 'border-slate-200 hover:border-slate-300'
      }`}
      style={selected ? { borderColor: theme.buttonBg } : undefined}
    >
      {content}
    </button>
  )
}

/** Panneau gauche — thèmes (style Fillout). */
export function ThemePickerPanel({
  currentThemeId,
  onSelect,
  onApplyAiTheme,
  onClose,
}: ThemePickerPanelProps) {
  const [tab, setTab] = useState<ThemeTab>('all')
  const [query, setQuery] = useState('')
  const [aiPickerOpen, setAiPickerOpen] = useState(false)
  const current = getTheme(currentThemeId)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return formThemes
    return formThemes.filter((theme) => theme.name.toLowerCase().includes(q))
  }, [query])

  return (
    <aside className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Thèmes</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label="Fermer les thèmes"
        >
          <X size={16} strokeWidth={2} />
        </button>
      </div>

      <div className="border-b border-slate-100 px-3 py-2">
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('current')}
            className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
              tab === 'current'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Actuel
          </button>
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
              tab === 'all'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tous les thèmes
          </button>
        </div>
      </div>

      {tab === 'current' ? (
        <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
          {onApplyAiTheme ? (
            <button
              type="button"
              disabled={!SHOW_AI_FEATURES}
              title={!SHOW_AI_FEATURES ? 'Bientôt disponible' : undefined}
              aria-label={!SHOW_AI_FEATURES ? 'Créer un thème avec l’IA — bientôt disponible' : undefined}
              onClick={() => {
                if (!SHOW_AI_FEATURES) return
                setAiPickerOpen(true)
              }}
              className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                SHOW_AI_FEATURES
                  ? 'border-violet-300 bg-white text-violet-700 hover:bg-violet-50'
                  : 'cursor-not-allowed border-slate-200 bg-white text-slate-400'
              }`}
            >
              {!SHOW_AI_FEATURES ? <ComingSoonBadge /> : null}
              <span className="inline-flex items-center gap-2">
                <Sparkles size={16} strokeWidth={2} aria-hidden />
                Créer un thème avec l&apos;IA
              </span>
            </button>
          ) : null}
          <ThemePreviewCard
            theme={current}
            selected
            badge="Actuel"
            action={
              <button
                type="button"
                onClick={() => setTab('all')}
                className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-semibold text-white hover:bg-slate-800"
              >
                Modifier
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="space-y-2 border-b border-slate-100 px-3 py-2">
            {onApplyAiTheme ? (
              <button
                type="button"
                disabled={!SHOW_AI_FEATURES}
                title={!SHOW_AI_FEATURES ? 'Bientôt disponible' : undefined}
                aria-label={!SHOW_AI_FEATURES ? 'Créer un thème avec l’IA — bientôt disponible' : undefined}
                onClick={() => {
                  if (!SHOW_AI_FEATURES) return
                  setAiPickerOpen(true)
                }}
                className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  SHOW_AI_FEATURES
                    ? 'border-violet-300 bg-white text-violet-700 hover:bg-violet-50'
                    : 'cursor-not-allowed border-slate-200 bg-white text-slate-400'
                }`}
              >
                {!SHOW_AI_FEATURES ? <ComingSoonBadge /> : null}
                <span className="inline-flex items-center gap-2">
                  <Sparkles size={16} strokeWidth={2} aria-hidden />
                  Créer un thème avec l&apos;IA
                </span>
              </button>
            ) : null}
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher un thème"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-8 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            {filtered.map((theme) => {
              const selected = theme.id === currentThemeId
              return (
                <ThemePreviewCard
                  key={theme.id}
                  theme={theme}
                  selected={selected}
                  badge={selected ? 'Actuel' : undefined}
                  onClick={() => onSelect(theme.id)}
                />
              )
            })}
            {filtered.length === 0 ? (
              <p className="px-1 py-6 text-center text-sm text-slate-500">Aucun thème trouvé.</p>
            ) : null}
          </div>
        </>
      )}

      {onApplyAiTheme && SHOW_AI_FEATURES ? (
        <AiThemeImageModal
          open={aiPickerOpen}
          onClose={() => setAiPickerOpen(false)}
          onSelect={onApplyAiTheme}
        />
      ) : null}
    </aside>
  )
}

/** @deprecated Utiliser ThemePickerPanel — conservé pour les imports existants. */
export const ThemePickerModal = ThemePickerPanel
