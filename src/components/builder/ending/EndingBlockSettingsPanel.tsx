import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import {
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  CircleHelp,
  Code2,
  CreditCard,
  Eye,
  FileText,
  FolderUp,
  GripVertical,
  Image,
  Loader2,
  Lock,
  Plus,
  Share2,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react'
import { absoluteMediaUrl, isMediaFileUrl, uploadMediaFile } from '../../../api/mediaApi'
import { toUserFacingErrorMessage } from '../../../api/client'
import { ensureHttpsRedirectUrl } from '../../../forms/navigateFormStep'
import type { FormQuestion } from '../../dashboard/forms/formData'
import { pageTypeOptions, type FormPageType } from '../../dashboard/forms/formData'
import {
  ENDING_MAIN_BLOCK_ID,
  isThanksBlock,
  normalizeEndingConfig,
  type EndingAlertType,
  type EndingBlock,
  type EndingBlockAlignment,
  type EndingBlockLevel,
  type EndingConfig,
  type EndingIconStyle,
  type EndingSocialLink,
} from './endingTypes'
import { ElementLogicFields } from '../logic/ElementLogicSection'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import {
  SOCIAL_PLATFORMS,
  SocialPlatformIcon,
  socialPlatformMeta,
  type SocialPlatformId,
} from './socialPlatforms'

export type EndingBlockSettingsPanelProps = {
  title?: string
  endingConfig: EndingConfig
  settingsBlockId: string | null
  /** Conservé pour compatibilité (références de champs retirées du panneau Titre). */
  questions?: FormQuestion[]
  /** Pages du formulaire (Étape du bouton Remplir à nouveau). */
  pages?: Array<{ id: string; type: string; title: string }>
  onChangeConfig: (next: EndingConfig) => void
  onUpdateBlock: (blockId: string, patch: Partial<EndingBlock>) => void
  /** Retour / désélection (ex. ChevronLeft). */
  onSelectBlock?: (blockId: string | null) => void
  onClose: () => void
  onDuplicateBlock?: (blockId: string) => void
  onCopyBlock?: (blockId: string) => void
  onMoveBlock?: (blockId: string) => void
  onDeleteBlock?: (blockId: string) => void
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? 'bg-[#2563eb]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <p className="mb-1.5 text-sm font-medium text-slate-800">{children}</p>
}

function TextInput({
  value,
  onChange,
  placeholder,
  withReference = true,
}: {
  value: string
  onChange: (next: string) => void
  placeholder?: string
  withReference?: boolean
}) {
  if (!withReference) {
    return (
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
      />
    )
  }
  return (
    <SettingsReferenceField
      label=""
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      live
      withReference
    />
  )
}

function SelectField<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (next: T) => void
  options: Array<{ value: T; label: string }>
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

function SettingsAccordion({
  title,
  defaultOpen = true,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  return (
    <details open={defaultOpen} className="group rounded-xl border border-slate-200">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          size={16}
          className="shrink-0 text-slate-400 transition group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="border-t border-slate-100 px-3 py-3">{children}</div>
    </details>
  )
}

function EndingLogicSection({
  block,
  onUpdate,
  hideAlwaysNote,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
  hideAlwaysNote?: string
}) {
  return (
    <SettingsAccordion title="Logique" defaultOpen>
      <ElementLogicFields
        hideAlways={block.hideAlways === true}
        hideMode={block.hideConditionMode === 'hide_when' ? 'hide_when' : 'show_when'}
        visibilityLogic={block.visibilityLogic ?? null}
        hideAlwaysNote={hideAlwaysNote}
        onPatch={(patch) =>
          onUpdate({
            ...(patch.hideAlways !== undefined ? { hideAlways: patch.hideAlways } : {}),
            ...(patch.hideMode !== undefined ? { hideConditionMode: patch.hideMode } : {}),
            ...(patch.visibilityLogic !== undefined
              ? { visibilityLogic: patch.visibilityLogic }
              : {}),
          })
        }
      />
    </SettingsAccordion>
  )
}

/** Paramètres Titre / Paragraphe — Basique + Logique (édition sur le canvas). */
function HeadingTitleSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const halfWidth = block.halfWidth === true

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-slate-800">Style</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Mettez le texte en surbrillance pour modifier la taille, l&apos;alignement et la
              couleur.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
              <span
                className="inline-flex text-slate-400"
                title="Affiche le bloc sur la moitié de la largeur de la page."
              >
                <CircleHelp size={14} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <ToggleSwitch
              label="Demi-largeur"
              checked={halfWidth}
              onChange={(next) => onUpdate({ halfWidth: next })}
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection block={block} onUpdate={onUpdate} />
    </div>
  )
}

/** Paramètres Bannière — type d’alerte + Basique / Logique (édition sur le canvas). */
function BannerSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const alertType: EndingAlertType = block.alertType ?? 'info'
  const halfWidth = block.halfWidth === true

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div>
            <FieldLabel>Type d&apos;alerte</FieldLabel>
            <SelectField<EndingAlertType>
              value={alertType}
              onChange={(next) => onUpdate({ alertType: next })}
              options={[
                { value: 'info', label: 'Info' },
                { value: 'warning', label: 'Avertissement' },
                { value: 'error', label: 'Erreur' },
                { value: 'success', label: 'Succès' },
              ]}
            />
          </div>

          <div>
            <p className="text-sm font-medium text-slate-800">Contenu</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Cliquez sur le texte de la page pour le modifier
            </p>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
              <span
                className="inline-flex text-slate-400"
                title="Affiche le bloc sur la moitié de la largeur de la page."
              >
                <CircleHelp size={14} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <ToggleSwitch
              label="Demi-largeur"
              checked={halfWidth}
              onChange={(next) => onUpdate({ halfWidth: next })}
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection block={block} onUpdate={onUpdate} />
    </div>
  )
}

/** Paramètres Séparateur — libellé + Basique / Logique. */
function DividerSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const halfWidth = block.halfWidth === true

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div>
            <FieldLabel>Libellé</FieldLabel>
            <TextInput
              value={block.text ?? ''}
              onChange={(text) => onUpdate({ text })}
              placeholder="Optionnel"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
              <span
                className="inline-flex text-slate-400"
                title="Affiche le bloc sur la moitié de la largeur de la page."
              >
                <CircleHelp size={14} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <ToggleSwitch
              label="Demi-largeur"
              checked={halfWidth}
              onChange={(next) => onUpdate({ halfWidth: next })}
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection
        block={block}
        onUpdate={onUpdate}
        hideAlwaysNote="Le séparateur reste dans la configuration mais n'apparaît pas sur la page."
      />
    </div>
  )
}

/** Icônes d’alignement bouton — style Fillout (flèches). */
function UrlAlignIcon({ kind }: { kind: 'left' | 'center' | 'right' | 'stretch' }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 18 18',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  }
  if (kind === 'left') {
    return (
      <svg {...common}>
        <path d="M12.5 9H5.5" />
        <path d="M8 5.5 4.5 9 8 12.5" />
      </svg>
    )
  }
  if (kind === 'right') {
    return (
      <svg {...common}>
        <path d="M5.5 9h7" />
        <path d="M10 5.5 13.5 9 10 12.5" />
      </svg>
    )
  }
  if (kind === 'center') {
    return (
      <svg {...common}>
        <path d="M9 4.5v9" />
        <path d="M3.5 9H7" />
        <path d="M5.25 6.75 7.5 9 5.25 11.25" />
        <path d="M14.5 9H11" />
        <path d="M12.75 6.75 10.5 9 12.75 11.25" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M9 4.5v9" />
      <path d="M7.5 9H4" />
      <path d="M5.75 6.75 3.5 9 5.75 11.25" />
      <path d="M10.5 9H14" />
      <path d="M12.25 6.75 14.5 9 12.25 11.25" />
    </svg>
  )
}

/** Contrôle d’alignement bouton — style Fillout (flèches + segments). */
function ButtonAlignmentControl({
  value,
  onChange,
}: {
  value: EndingBlockAlignment
  onChange: (next: EndingBlockAlignment) => void
}) {
  const options: Array<{
    value: EndingBlockAlignment
    label: string
    kind: 'left' | 'center' | 'right' | 'stretch'
  }> = [
    { value: 'left', label: 'Gauche', kind: 'left' },
    { value: 'center', label: 'Centre', kind: 'center' },
    { value: 'right', label: 'Droite', kind: 'right' },
    { value: 'stretch', label: 'Pleine largeur', kind: 'stretch' },
  ]

  return (
    <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
      {options.map((option, index) => {
        const active = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            title={option.label}
            aria-label={option.label}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`relative flex h-9 flex-1 items-center justify-center transition ${
              index > 0 ? 'border-l border-slate-200' : ''
            } ${
              active
                ? 'z-[1] bg-white text-slate-900 shadow-[inset_0_0_0_1.5px_#0f172a]'
                : 'bg-transparent text-slate-400 hover:bg-white/70 hover:text-slate-600'
            }`}
          >
            <UrlAlignIcon kind={option.kind} />
          </button>
        )
      })}
    </div>
  )
}

/** Paramètres Bouton URL — comme Fillout, libellés FR. */
function UrlButtonSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const alignment: EndingBlockAlignment = block.alignment ?? 'center'
  const halfWidth = block.halfWidth === true
  const openInNewTab = block.openInNewTab === true
  const buttonColor = block.buttonColor?.trim() || '#2563eb'

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div>
            <FieldLabel>
              URL <span className="text-rose-500">*</span>
            </FieldLabel>
            <TextInput
              value={block.url ?? ''}
              onChange={(url) => onUpdate({ url })}
              placeholder="https://"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-800">Ouvrir dans un nouvel onglet</p>
            <ToggleSwitch
              label="Ouvrir dans un nouvel onglet"
              checked={openInNewTab}
              onChange={(next) => onUpdate({ openInNewTab: next })}
            />
          </div>

          <div>
            <FieldLabel>Texte du bouton</FieldLabel>
            <TextInput
              value={block.buttonText ?? block.text ?? ''}
              onChange={(buttonText) => onUpdate({ buttonText, text: buttonText })}
              placeholder="Cliquer ici"
            />
          </div>

          <div>
            <FieldLabel>Alignement</FieldLabel>
            <ButtonAlignmentControl
              value={alignment}
              onChange={(next) => onUpdate({ alignment: next })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-800">Couleur de fond</p>
            <label className="relative inline-flex h-8 w-10 cursor-pointer overflow-hidden rounded-md border border-slate-200 shadow-sm">
              <span
                className="absolute inset-0"
                style={{ backgroundColor: buttonColor }}
                aria-hidden
              />
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(buttonColor) ? buttonColor : '#2563eb'}
                onChange={(event) => onUpdate({ buttonColor: event.target.value })}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Couleur de fond"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
              <span
                className="inline-flex text-slate-400"
                title="Affiche le bloc sur la moitié de la largeur de la page."
              >
                <CircleHelp size={14} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <ToggleSwitch
              label="Demi-largeur"
              checked={halfWidth}
              onChange={(next) => onUpdate({ halfWidth: next })}
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection
        block={block}
        onUpdate={onUpdate}
        hideAlwaysNote="Le bouton reste dans la configuration mais n'apparaît pas sur la page."
      />
    </div>
  )
}

/** Icônes + couleurs des types de page (même style que le menu « Choisir un type »). */
const PAGE_TYPE_ICONS: Record<FormPageType, LucideIcon> = {
  form: FileText,
  cover: BookOpen,
  ending: CheckCircle2,
  review: Eye,
  payment: CreditCard,
  login: Lock,
  scheduling: Calendar,
}

function pageTypeMeta(type: string): { label: string; iconBg: string; Icon: LucideIcon } {
  const option = pageTypeOptions.find((item) => item.type === type)
  const typed = (option?.type ?? 'form') as FormPageType
  const Icon = PAGE_TYPE_ICONS[typed] ?? FileText
  if (type === 'form') {
    return {
      label: 'Page',
      iconBg: option?.iconBg ?? 'bg-amber-100 text-amber-600',
      Icon,
    }
  }
  return {
    label: option?.label ?? type,
    iconBg: option?.iconBg ?? 'bg-slate-100 text-slate-600',
    Icon,
  }
}

/** Sélecteur d’étape avec logos Fillout (Couverture, Page, …). */
function RestartPagePicker({
  pages,
  value,
  onChange,
}: {
  pages: Array<{ id: string; type: string; title: string }>
  value?: string
  onChange: (pageId: string | undefined) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const selected = pages.find((page) => page.id === value)
  const selectedMeta = selected ? pageTypeMeta(selected.type) : null
  const selectedLabel = selected
    ? selected.type === 'form' && selected.title?.trim()
      ? selected.title.trim() === 'Questions' || selected.title.trim() === 'Page'
        ? 'Page'
        : selected.title.trim()
      : selectedMeta!.label
    : null

  useEffect(() => {
    if (!open) return
    function handlePointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full items-center gap-2.5 rounded-lg border bg-white px-2.5 py-2 text-left text-sm outline-none transition ${
          open
            ? 'border-[#2563eb] ring-2 ring-[#2563eb]/15'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        {selectedMeta && selectedLabel ? (
          <>
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${selectedMeta.iconBg}`}
              aria-hidden
            >
              <selectedMeta.Icon size={15} strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1 truncate font-medium text-slate-900">
              {selectedLabel}
            </span>
          </>
        ) : (
          <span className="min-w-0 flex-1 text-slate-400">Choisissez une page</span>
        )}
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {pages.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-500">Aucune page disponible</p>
          ) : (
            pages.map((page) => {
              const meta = pageTypeMeta(page.type)
              const active = page.id === value
              const label =
                page.type === 'form' && page.title?.trim()
                  ? page.title.trim() === 'Questions' || page.title.trim() === 'Page'
                    ? 'Page'
                    : page.title.trim()
                  : meta.label
              return (
                <button
                  key={page.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(page.id)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left transition ${
                    active ? 'bg-sky-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${meta.iconBg}`}
                    aria-hidden
                  >
                    <meta.Icon size={15} strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">
                    {label}
                  </span>
                </button>
              )
            })
          )}
        </div>
      ) : null}
    </div>
  )
}

/** Paramètres Remplir à nouveau — comme Fillout, libellés FR. */
function FillAgainSettings({
  block,
  onUpdate,
  pages,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
  pages: Array<{ id: string; type: string; title: string }>
}) {
  const alignment: EndingBlockAlignment = block.alignment ?? 'center'
  const halfWidth = block.halfWidth === true
  const restartFromPage = block.restartFromPage === true
  const buttonColor = block.buttonColor?.trim() || '#2563eb'
  const restartPages = pages.filter((page) => page.type !== 'ending')

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="text-sm font-medium text-slate-800">Commencez par la page</p>
              <span
                className="inline-flex text-slate-400"
                title="Recommence le formulaire à partir d’une page choisie."
              >
                <CircleHelp size={14} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <ToggleSwitch
              label="Commencez par la page"
              checked={restartFromPage}
              onChange={(next) =>
                onUpdate({
                  restartFromPage: next,
                  ...(next ? {} : { restartPageId: undefined }),
                })
              }
            />
          </div>

          {restartFromPage ? (
            <div>
              <FieldLabel>Étape</FieldLabel>
              <RestartPagePicker
                pages={restartPages}
                value={block.restartPageId}
                onChange={(restartPageId) => onUpdate({ restartPageId })}
              />
            </div>
          ) : null}

          <div>
            <FieldLabel>Texte</FieldLabel>
            <TextInput
              value={block.buttonText ?? block.text ?? ''}
              onChange={(buttonText) => onUpdate({ buttonText, text: buttonText })}
              placeholder="Remplir à nouveau"
            />
          </div>

          <div>
            <FieldLabel>Alignement</FieldLabel>
            <ButtonAlignmentControl
              value={alignment}
              onChange={(next) => onUpdate({ alignment: next })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-800">Couleur de fond</p>
            <label className="relative inline-flex h-8 w-10 cursor-pointer overflow-hidden rounded-md border border-slate-200 shadow-sm">
              <span
                className="absolute inset-0"
                style={{ backgroundColor: buttonColor }}
                aria-hidden
              />
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(buttonColor) ? buttonColor : '#2563eb'}
                onChange={(event) => onUpdate({ buttonColor: event.target.value })}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Couleur de fond"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
              <span
                className="inline-flex text-slate-400"
                title="Affiche le bloc sur la moitié de la largeur de la page."
              >
                <CircleHelp size={14} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <ToggleSwitch
              label="Demi-largeur"
              checked={halfWidth}
              onChange={(next) => onUpdate({ halfWidth: next })}
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection
        block={block}
        onUpdate={onUpdate}
        hideAlwaysNote="Le bouton reste dans la configuration mais n'apparaît pas sur la page."
      />
    </div>
  )
}

function CodeEditModal({
  title,
  value,
  placeholder,
  onSave,
  onClose,
}: {
  title: string
  value: string
  placeholder?: string
  onSave: (next: string) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(value)

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div
      data-ending-code-modal
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        // Fermer seulement si clic sur le fond, pas sur le dialogue
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-4">
          <textarea
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={placeholder}
            spellCheck={false}
            className="h-[50vh] w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs leading-relaxed text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              flushSync(() => {
                onSave(draft)
              })
              onClose()
            }}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Paramètres HTML — comme Fillout, libellés FR. */
function HtmlBlockSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const [editing, setEditing] = useState<'html' | 'css' | null>(null)
  const halfWidth = block.halfWidth === true
  const allowScripts = block.allowScripts === true
  const renderInIframe = block.renderInIframe !== false

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            HTML
          </p>
          <button
            type="button"
            onClick={() => setEditing('html')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
          >
            <Code2 size={16} strokeWidth={2} className="text-slate-500" aria-hidden />
            Modifier le HTML
          </button>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            CSS
          </p>
          <button
            type="button"
            onClick={() => setEditing('css')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
          >
            <Code2 size={16} strokeWidth={2} className="text-slate-500" aria-hidden />
            Modifier le CSS
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="text-sm font-medium text-slate-800">Autoriser les scripts et les iframes</p>
            <span
              className="inline-flex text-slate-400"
              title="Permet d’exécuter des scripts et d’afficher des iframes sur le formulaire publié."
            >
              <CircleHelp size={14} strokeWidth={2} aria-hidden />
            </span>
          </div>
          <ToggleSwitch
            label="Autoriser les scripts et les iframes"
            checked={allowScripts}
            onChange={(next) => onUpdate({ allowScripts: next })}
          />
        </div>

        {allowScripts ? (
          <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs leading-relaxed text-sky-800">
            <p>
              Les scripts ne s&apos;exécutent que sur votre formulaire publié, et non en mode aperçu
              ou dans l&apos;éditeur.
            </p>
            <p className="mt-2">
              Si vous ajoutez des références dans votre script, assurez-vous de bien comprendre les
              implications en matière de sécurité liées à l&apos;autorisation de saisie utilisateur
              dans vos scripts.
            </p>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
            <span
              className="inline-flex text-slate-400"
              title="Affiche le bloc sur la moitié de la largeur de la page."
            >
              <CircleHelp size={14} strokeWidth={2} aria-hidden />
            </span>
          </div>
          <ToggleSwitch
            label="Demi-largeur"
            checked={halfWidth}
            onChange={(next) => onUpdate({ halfWidth: next })}
          />
        </div>
      </div>

      <EndingLogicSection
        block={block}
        onUpdate={onUpdate}
        hideAlwaysNote="Le bloc reste dans la configuration mais n'apparaît pas sur la page."
      />

      <SettingsAccordion title="Avancé" defaultOpen>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="text-sm font-medium text-slate-800">Afficher dans une iframe</p>
            <span
              className="inline-flex text-slate-400"
              title="Recommandé. Utilisez une iframe pour afficher le bloc HTML."
            >
              <CircleHelp size={14} strokeWidth={2} aria-hidden />
            </span>
          </div>
          <ToggleSwitch
            label="Afficher dans une iframe"
            checked={renderInIframe}
            onChange={(next) => onUpdate({ renderInIframe: next })}
          />
        </div>
      </SettingsAccordion>

      {editing === 'html' ? (
        <CodeEditModal
          title="Modifier le HTML"
          value={block.html ?? ''}
          placeholder="<p>Votre HTML…</p>"
          onSave={(html) => onUpdate({ html })}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {editing === 'css' ? (
        <CodeEditModal
          title="Modifier le CSS"
          value={block.css ?? ''}
          placeholder="/* Votre CSS… */"
          onSave={(css) => onUpdate({ css })}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  )
}

/** Alignement 3 options (gauche / centre / droite) — réseaux sociaux Fillout. */
function SocialAlignmentControl({
  value,
  onChange,
}: {
  value: EndingBlockAlignment
  onChange: (next: EndingBlockAlignment) => void
}) {
  const options: Array<{ value: EndingBlockAlignment; label: string; kind: 'left' | 'center' | 'right' }> =
    [
      { value: 'left', label: 'Gauche', kind: 'left' },
      { value: 'center', label: 'Centre', kind: 'center' },
      { value: 'right', label: 'Droite', kind: 'right' },
    ]
  return (
    <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
      {options.map((option, index) => {
        const active = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            title={option.label}
            aria-label={option.label}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`relative flex h-9 flex-1 items-center justify-center transition ${
              index > 0 ? 'border-l border-slate-200' : ''
            } ${
              active
                ? 'z-[1] bg-white text-slate-900 shadow-[inset_0_0_0_1.5px_#0f172a]'
                : 'bg-transparent text-slate-400 hover:bg-white/70 hover:text-slate-600'
            }`}
          >
            <UrlAlignIcon kind={option.kind} />
          </button>
        )
      })}
    </div>
  )
}

function SocialLinkModal({
  open,
  existingPlatforms,
  editing,
  onClose,
  onSave,
}: {
  open: boolean
  existingPlatforms: SocialPlatformId[]
  editing: EndingSocialLink | null
  onClose: () => void
  onSave: (link: EndingSocialLink) => void
}) {
  const [step, setStep] = useState<'pick' | 'url'>(editing ? 'url' : 'pick')
  const [platform, setPlatform] = useState<SocialPlatformId | null>(editing?.platform ?? null)
  const [url, setUrl] = useState(editing?.url ?? '')

  useEffect(() => {
    if (!open) return
    setStep(editing ? 'url' : 'pick')
    setPlatform(editing?.platform ?? null)
    setUrl(editing?.url ?? '')
  }, [open, editing])

  if (!open) return null

  const meta = platform ? socialPlatformMeta(platform) : null

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ajouter un réseau social"
      data-ending-code-modal
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[min(90vh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
          {step === 'url' && !editing ? (
            <button
              type="button"
              onClick={() => setStep('pick')}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              aria-label="Retour"
            >
              <ChevronLeft size={18} strokeWidth={2} />
            </button>
          ) : (
            <span className="w-8" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">Ajouter un réseau social</p>
            {step === 'pick' ? (
              <p className="text-xs text-slate-500">Choisir une plateforme</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {step === 'pick' ? (
          <div className="overflow-y-auto p-4">
            <div className="grid grid-cols-4 gap-2">
              {SOCIAL_PLATFORMS.map((item) => {
                const used = existingPlatforms.includes(item.id) && item.id !== editing?.platform
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={used}
                    onClick={() => {
                      setPlatform(item.id)
                      setStep('url')
                    }}
                    className={`flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-3 text-center transition ${
                      used
                        ? 'cursor-not-allowed opacity-40'
                        : 'hover:border-violet-300 hover:bg-violet-50/50'
                    }`}
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                      <SocialPlatformIcon platform={item.id} size={18} />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-800">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4 p-4">
            <div className="flex flex-col items-center justify-center rounded-xl bg-slate-100 px-4 py-6">
              <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
                {platform ? <SocialPlatformIcon platform={platform} size={24} /> : null}
              </span>
              <p className="text-sm font-semibold text-slate-900">{meta?.label}</p>
            </div>
            <div>
              <FieldLabel>
                URL <span className="text-rose-500">*</span>
              </FieldLabel>
              <p className="mb-1.5 text-xs text-slate-500">
                Entrez l&apos;URL de votre profil sur les réseaux sociaux
              </p>
              <TextInput
                value={url}
                onChange={setUrl}
                placeholder="https://"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!platform || !url.trim()}
                onClick={() => {
                  if (!platform || !url.trim()) return
                  onSave({
                    id: editing?.id ?? `social-${platform}-${Date.now()}`,
                    platform,
                    url: ensureHttpsRedirectUrl(url.trim()) || url.trim(),
                  })
                }}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {editing ? 'Enregistrer' : 'Ajouter'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

/** Paramètres Réseaux sociaux — comme Fillout, libellés FR. */
function SocialBlockSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const links = block.socialLinks ?? []
  const alignment: EndingBlockAlignment =
    block.alignment === 'left' || block.alignment === 'right' ? block.alignment : 'center'
  const color = block.buttonColor?.trim() || '#ffffff'
  const iconStyle: EndingIconStyle = block.iconStyle ?? 'solid'

  const [modalOpen, setModalOpen] = useState(false)
  const [editingLink, setEditingLink] = useState<EndingSocialLink | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)

  function updateLinks(next: EndingSocialLink[]) {
    onUpdate({ socialLinks: next })
  }

  function moveLink(fromId: string, toId: string) {
    if (fromId === toId) return
    const from = links.findIndex((item) => item.id === fromId)
    const to = links.findIndex((item) => item.id === toId)
    if (from < 0 || to < 0) return
    const next = [...links]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    updateLinks(next)
  }

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div>
            <FieldLabel>Liens sociaux</FieldLabel>
            <div className="space-y-2">
              {links.map((link) => {
                const meta = socialPlatformMeta(link.platform)
                const hasUrl = Boolean(link.url.trim())
                return (
                  <div
                    key={link.id}
                    draggable
                    onDragStart={() => setDragId(link.id)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (dragId) moveLink(dragId, link.id)
                      setDragId(null)
                    }}
                    onDragEnd={() => setDragId(null)}
                    className="flex items-center gap-2"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                        <SocialPlatformIcon platform={link.platform} size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900">{meta.label}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLink(link)
                            setModalOpen(true)
                          }}
                          className={`block max-w-full truncate text-left text-xs font-medium ${
                            hasUrl ? 'text-slate-500' : 'text-[#2563eb]'
                          }`}
                        >
                          {hasUrl ? link.url : 'Ajouter un lien'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateLinks(links.filter((item) => item.id !== link.id))}
                        className="rounded p-1 text-slate-300 hover:bg-slate-50 hover:text-rose-500"
                        aria-label="Retirer"
                      >
                        <X size={14} strokeWidth={2} />
                      </button>
                    </div>
                    <span className="cursor-grab text-slate-300 active:cursor-grabbing" title="Réordonner">
                      <GripVertical size={16} strokeWidth={2} aria-hidden />
                    </span>
                  </div>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingLink(null)
                setModalOpen(true)
              }}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <Plus size={16} strokeWidth={2} aria-hidden />
              Ajouter un réseau social
            </button>
          </div>

          <div>
            <FieldLabel>Alignement</FieldLabel>
            <SocialAlignmentControl
              value={alignment}
              onChange={(next) => onUpdate({ alignment: next })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-800">Couleur</p>
            <label className="relative inline-flex h-8 w-10 cursor-pointer overflow-hidden rounded-md border border-slate-200 shadow-sm">
              <span className="absolute inset-0" style={{ backgroundColor: color }} aria-hidden />
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : '#ffffff'}
                onChange={(event) => onUpdate({ buttonColor: event.target.value })}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Couleur"
              />
            </label>
          </div>

          <div>
            <FieldLabel>Style</FieldLabel>
            <SelectField<EndingIconStyle>
              value={iconStyle}
              onChange={(next) => onUpdate({ iconStyle: next })}
              options={[
                { value: 'solid', label: 'Plein' },
                { value: 'outline', label: 'Contour' },
                { value: 'clear', label: 'Transparent' },
              ]}
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection block={block} onUpdate={onUpdate} />

      <SocialLinkModal
        open={modalOpen}
        existingPlatforms={links.map((item) => item.platform)}
        editing={editingLink}
        onClose={() => {
          setModalOpen(false)
          setEditingLink(null)
        }}
        onSave={(link) => {
          if (editingLink) {
            updateLinks(links.map((item) => (item.id === editingLink.id ? link : item)))
          } else {
            updateLinks([...links, link])
          }
          setModalOpen(false)
          setEditingLink(null)
        }}
      />
    </div>
  )
}

/** Paramètres Lecteur de PDF — comme Fillout, libellés FR. */
function PdfViewerBlockSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const maxHeight = block.maxHeight && block.maxHeight > 0 ? block.maxHeight : 400
  const src = (block.src || block.url || '').trim()

  const [fileMode, setFileMode] = useState<'upload' | 'link'>(() =>
    src && !isMediaFileUrl(src) ? 'link' : 'upload',
  )
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const progressTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (progressTimerRef.current != null) window.clearInterval(progressTimerRef.current)
    }
  }, [])

  function clearProgressTimer() {
    if (progressTimerRef.current != null) {
      window.clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
    }
  }

  async function handlePdfFile(file: File | null | undefined) {
    if (!file) return
    const lower = file.name.toLowerCase()
    if (file.type !== 'application/pdf' && !lower.endsWith('.pdf')) {
      setUploadError('Choisissez un fichier PDF.')
      return
    }
    if (file.size > 5_000_000) {
      setUploadError('Fichier trop volumineux (max 5 Mo).')
      return
    }

    setUploadError(null)
    setUploading(true)
    setUploadProgress(8)
    clearProgressTimer()
    progressTimerRef.current = window.setInterval(() => {
      setUploadProgress((prev) => (prev >= 92 ? prev : prev + Math.random() * 12))
    }, 180)

    try {
      const url = await uploadMediaFile(file)
      clearProgressTimer()
      setUploadProgress(100)
      onUpdate({ src: absoluteMediaUrl(url), url: absoluteMediaUrl(url), alt: file.name })
    } catch (error) {
      clearProgressTimer()
      setUploadError(toUserFacingErrorMessage(error))
    } finally {
      clearProgressTimer()
      setUploading(false)
      setUploadProgress(0)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function clearPdf() {
    onUpdate({ src: '', url: '', alt: '' })
    setUploadError(null)
  }

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div>
            <FieldLabel>Fichier</FieldLabel>
            <div className="mb-3 flex overflow-hidden rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                aria-pressed={fileMode === 'upload'}
                onClick={() => setFileMode('upload')}
                className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition ${
                  fileMode === 'upload'
                    ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Téléverser
              </button>
              <button
                type="button"
                aria-pressed={fileMode === 'link'}
                onClick={() => setFileMode('link')}
                className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition ${
                  fileMode === 'link'
                    ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Lien
              </button>
            </div>

            {fileMode === 'link' ? (
              <TextInput
                value={src}
                onChange={(next) => onUpdate({ src: next, url: next })}
                placeholder="https://…/document.pdf"
              />
            ) : (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(event) => void handlePdfFile(event.target.files?.[0])}
                />
                {src && isMediaFileUrl(src) && !uploading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
                    <Check size={16} className="shrink-0 text-emerald-600" strokeWidth={2.5} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {block.alt?.trim() || 'PDF téléversé'}
                      </p>
                      <p className="text-xs text-emerald-700">Téléversement terminé</p>
                    </div>
                    <button
                      type="button"
                      onClick={clearPdf}
                      className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                      aria-label="Retirer le PDF"
                    >
                      <X size={16} strokeWidth={2} />
                    </button>
                  </div>
                ) : uploading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3">
                    <Loader2 size={18} className="shrink-0 animate-spin text-[#2563eb]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {block.alt?.trim() || 'PDF'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Téléversement {Math.round(uploadProgress)}% — toucher pour annuler
                      </p>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onDragOver={(event) => {
                      event.preventDefault()
                      setDragOver(true)
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(event) => {
                      event.preventDefault()
                      setDragOver(false)
                      void handlePdfFile(event.dataTransfer.files?.[0])
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-6 text-center transition ${
                      dragOver
                        ? 'border-[#2563eb] bg-[#eff6ff]'
                        : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-white'
                    }`}
                  >
                    <FolderUp size={22} className="text-slate-400" strokeWidth={1.75} />
                    <p className="text-sm text-slate-600">
                      Glisser-déposer un fichier ou{' '}
                      <span className="font-semibold text-[#2563eb]">parcourir</span>
                    </p>
                  </button>
                )}
                {uploadError ? <p className="mt-2 text-xs text-rose-600">{uploadError}</p> : null}
              </div>
            )}
          </div>

          <div>
            <FieldLabel>Hauteur max</FieldLabel>
            <input
              type="number"
              min={120}
              max={1200}
              step={10}
              value={maxHeight}
              onChange={(event) => {
                const next = Number.parseInt(event.target.value, 10)
                onUpdate({ maxHeight: Number.isFinite(next) && next > 0 ? next : 400 })
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection
        block={block}
        onUpdate={onUpdate}
        hideAlwaysNote="Le lecteur reste dans la configuration mais n'apparaît pas sur la page."
      />
    </div>
  )
}

/** Paramètres Image — comme Fillout, libellés FR. */
function ImageBlockSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const alignment: EndingBlockAlignment = block.alignment ?? 'center'
  const halfWidth = block.halfWidth === true
  const maxHeight = block.maxHeight && block.maxHeight > 0 ? block.maxHeight : 200

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div>
            <FieldLabel>Alignement</FieldLabel>
            <ButtonAlignmentControl
              value={alignment}
              onChange={(next) => onUpdate({ alignment: next })}
            />
          </div>

          <div>
            <FieldLabel>Hauteur max</FieldLabel>
            <input
              type="number"
              min={40}
              max={1200}
              step={10}
              value={maxHeight}
              onChange={(event) => {
                const next = Number.parseInt(event.target.value, 10)
                onUpdate({ maxHeight: Number.isFinite(next) && next > 0 ? next : 200 })
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-1.5">
              <p className="text-sm font-medium text-slate-800">Texte alt</p>
              <span
                className="inline-flex text-slate-400"
                title="Description pour les technologies d’assistance telles qu’un lecteur d’écran."
              >
                <CircleHelp size={14} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <TextInput
              value={block.alt ?? ''}
              onChange={(alt) => onUpdate({ alt })}
              placeholder="Description de l’image"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
              <span
                className="inline-flex text-slate-400"
                title="Affiche le bloc sur la moitié de la largeur de la page."
              >
                <CircleHelp size={14} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <ToggleSwitch
              label="Demi-largeur"
              checked={halfWidth}
              onChange={(next) => onUpdate({ halfWidth: next })}
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection block={block} onUpdate={onUpdate} />

      <SettingsAccordion title="Avancé" defaultOpen>
        <div>
          <FieldLabel>URL du lien</FieldLabel>
          <TextInput
            value={block.url ?? ''}
            onChange={(url) => onUpdate({ url })}
            placeholder="https://"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Si renseignée, un clic sur l&apos;image ouvre ce lien.
          </p>
        </div>
      </SettingsAccordion>
    </div>
  )
}

/** Paramètres Vidéo — comme Fillout, libellés FR. */
function VideoBlockSettings({
  block,
  onUpdate,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
}) {
  const maxHeight = block.maxHeight && block.maxHeight > 0 ? block.maxHeight : 250

  return (
    <div className="space-y-6">
      <SettingsAccordion title="Basique" defaultOpen>
        <div className="space-y-4">
          <div>
            <FieldLabel>URL de la vidéo</FieldLabel>
            <TextInput
              value={block.src ?? block.url ?? ''}
              onChange={(src) => onUpdate({ src, url: src })}
              placeholder="https://www.youtube.com/watch?v=…"
            />
          </div>

          <div>
            <FieldLabel>Hauteur max</FieldLabel>
            <input
              type="number"
              min={80}
              max={1200}
              step={10}
              value={maxHeight}
              onChange={(event) => {
                const next = Number.parseInt(event.target.value, 10)
                onUpdate({ maxHeight: Number.isFinite(next) && next > 0 ? next : 250 })
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
            />
          </div>
        </div>
      </SettingsAccordion>

      <EndingLogicSection block={block} onUpdate={onUpdate} />
    </div>
  )
}

function MainThanksSettings({
  config,
  onPatch,
}: {
  config: EndingConfig
  onPatch: (partial: Partial<EndingConfig>) => void
}) {
  return (
    <>
      <p className="mb-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase">Basique</p>

      <div className="mb-5">
        <p className="text-sm font-medium text-slate-800">Titre et sous-titre</p>
        <p className="mt-0.5 text-xs text-slate-500">
          Cliquez sur le texte de la page pour le modifier
        </p>
      </div>

      <div className="space-y-4 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-800">Masquer l&apos;icône</p>
          <ToggleSwitch
            label="Masquer l'icône"
            checked={config.hideIcon === true}
            onChange={(hideIcon) => onPatch({ hideIcon })}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-800">Masquer le bouton AgenticForms</p>
          </div>
          <ToggleSwitch
            label="Masquer le bouton AgenticForms"
            checked={config.hideBranding === true}
            onChange={(hideBranding) => onPatch({ hideBranding })}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-800">Afficher les détails de la programmation</p>
          <ToggleSwitch
            label="Afficher les détails de la programmation"
            checked={config.showSchedulingDetails === true}
            onChange={(showSchedulingDetails) => onPatch({ showSchedulingDetails })}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-800">Afficher les détails de paiement</p>
          <ToggleSwitch
            label="Afficher les détails de paiement"
            checked={config.showPaymentDetails === true}
            onChange={(showPaymentDetails) => onPatch({ showPaymentDetails })}
          />
        </div>
      </div>
    </>
  )
}



function SecondaryBlockSettings({
  block,
  onUpdate,
  pages,
}: {
  block: EndingBlock
  onUpdate: (patch: Partial<EndingBlock>) => void
  pages: Array<{ id: string; type: string; title: string }>
}) {
  const alignment = block.alignment ?? 'center'
  const level = block.level ?? (block.type === 'heading' || block.type === 'title' ? 'h1' : 'body')

  if (block.type === 'heading' || block.type === 'title' || block.type === 'paragraph') {
    return <HeadingTitleSettings block={block} onUpdate={onUpdate} />
  }
  if (block.type === 'banner') {
    return <BannerSettings block={block} onUpdate={onUpdate} />
  }
  if (block.type === 'divider') {
    return <DividerSettings block={block} onUpdate={onUpdate} />
  }
  if (block.type === 'url_button') {
    return <UrlButtonSettings block={block} onUpdate={onUpdate} />
  }
  if (block.type === 'fill_again') {
    return <FillAgainSettings block={block} onUpdate={onUpdate} pages={pages} />
  }
  if (block.type === 'html') {
    return <HtmlBlockSettings block={block} onUpdate={onUpdate} />
  }
  if (block.type === 'video') {
    return <VideoBlockSettings block={block} onUpdate={onUpdate} />
  }
  if (block.type === 'image') {
    return <ImageBlockSettings block={block} onUpdate={onUpdate} />
  }
  if (block.type === 'pdf_viewer') {
    return <PdfViewerBlockSettings block={block} onUpdate={onUpdate} />
  }
  if (block.type === 'social') {
    return <SocialBlockSettings block={block} onUpdate={onUpdate} />
  }

  switch (block.type) {
    case 'text':
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel>Texte</FieldLabel>
            <textarea
              value={block.text ?? ''}
              onChange={(event) => onUpdate({ text: event.target.value })}
              rows={4}
              className="w-full resize-y rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
            />
          </div>
          <div>
            <FieldLabel>Alignement</FieldLabel>
            <SelectField<EndingBlockAlignment>
              value={alignment}
              onChange={(next) => onUpdate({ alignment: next })}
              options={[
                { value: 'left', label: 'Gauche' },
                { value: 'center', label: 'Centre' },
                { value: 'right', label: 'Droite' },
                { value: 'justify', label: 'Justifié' },
              ]}
            />
          </div>
          <div>
            <FieldLabel>Niveau / taille</FieldLabel>
            <SelectField<EndingBlockLevel>
              value={level}
              onChange={(next) => onUpdate({ level: next })}
              options={[
                { value: 'h1', label: 'Titre 1' },
                { value: 'h2', label: 'Titre 2' },
                { value: 'h3', label: 'Titre 3' },
                { value: 'h4', label: 'Titre 4' },
                { value: 'h5', label: 'Titre 5' },
                { value: 'body', label: 'Normal' },
              ]}
            />
          </div>
        </div>
      )

    case 'cta':
    case 'send_response':
    case 'download_pdf':
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel>Libellé du bouton</FieldLabel>
            <TextInput
              value={block.buttonText ?? block.text ?? ''}
              onChange={(buttonText) => onUpdate({ buttonText, text: buttonText })}
              placeholder="Cliquer ici"
            />
          </div>
          {block.type === 'cta' || block.type === 'send_response' ? (
            <div>
              <FieldLabel>Lien de redirection</FieldLabel>
              <TextInput
                value={block.url ?? ''}
                onChange={(url) => onUpdate({ url })}
                placeholder="https://"
              />
            </div>
          ) : null}
          <div>
            <FieldLabel>Alignement</FieldLabel>
            <SelectField<EndingBlockAlignment>
              value={alignment}
              onChange={(next) => onUpdate({ alignment: next })}
              options={[
                { value: 'left', label: 'Gauche' },
                { value: 'center', label: 'Centre' },
                { value: 'right', label: 'Droite' },
                { value: 'justify', label: 'Justifié' },
              ]}
            />
          </div>
        </div>
      )

    default:
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel>Texte</FieldLabel>
            <TextInput
              value={block.text ?? block.label ?? ''}
              onChange={(text) => onUpdate({ text })}
            />
          </div>
          <div>
            <FieldLabel>Alignement</FieldLabel>
            <SelectField<EndingBlockAlignment>
              value={alignment}
              onChange={(next) => onUpdate({ alignment: next })}
              options={[
                { value: 'left', label: 'Gauche' },
                { value: 'center', label: 'Centre' },
                { value: 'right', label: 'Droite' },
                { value: 'justify', label: 'Justifié' },
              ]}
            />
          </div>
        </div>
      )
  }
}

/** Volet droit — options Merci ou configuration dynamique d’un bloc secondaire (V16). */
export function EndingBlockSettingsPanel({
  title = 'Merci',
  endingConfig,
  settingsBlockId,
  questions: _questions = [],
  pages = [],
  onChangeConfig,
  onUpdateBlock,
  onSelectBlock: _onSelectBlock,
  onClose,
  onDuplicateBlock,
  onCopyBlock,
  onMoveBlock,
  onDeleteBlock,
}: EndingBlockSettingsPanelProps) {
  void _questions
  void _onSelectBlock
  const config = normalizeEndingConfig(endingConfig)
  const blocks = config.blocks ?? []
  const selected =
    settingsBlockId && settingsBlockId !== ENDING_MAIN_BLOCK_ID
      ? blocks.find((block) => block.id === settingsBlockId)
      : null
  const isMain =
    !settingsBlockId ||
    settingsBlockId === ENDING_MAIN_BLOCK_ID ||
    (selected != null && isThanksBlock(selected))
  const isHeading =
    selected != null && (selected.type === 'heading' || selected.type === 'title')
  const isParagraph = selected != null && selected.type === 'paragraph'
  const isBanner = selected != null && selected.type === 'banner'
  const isDivider = selected != null && selected.type === 'divider'
  const isUrlButton = selected != null && selected.type === 'url_button'
  const isFillAgain = selected != null && selected.type === 'fill_again'
  const isHtml = selected != null && selected.type === 'html'
  const isVideo = selected != null && selected.type === 'video'
  const isImage = selected != null && selected.type === 'image'
  const isPdfViewer = selected != null && selected.type === 'pdf_viewer'
  const isSocial = selected != null && selected.type === 'social'
  const isTextBlock =
    isHeading ||
    isParagraph ||
    isBanner ||
    isDivider ||
    isUrlButton ||
    isFillAgain ||
    isHtml ||
    isVideo ||
    isImage ||
    isPdfViewer ||
    isSocial

  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (menuRef.current?.contains(event.target as Node)) return
      setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  function patchConfig(partial: Partial<EndingConfig>) {
    onChangeConfig(normalizeEndingConfig({ ...config, ...partial }))
  }

  const headerTitle = isHeading
    ? 'Titre'
    : isParagraph
      ? 'Paragraphe'
      : isBanner
        ? 'Bannière'
        : isDivider
          ? 'Séparateur'
          : isUrlButton
            ? 'Bouton URL'
            : isFillAgain
              ? 'Remplir à nouveau'
              : isHtml
                ? 'HTML'
                : isVideo
                  ? 'Vidéo'
                  : isImage
                    ? 'Image'
                    : isPdfViewer
                      ? 'Lecteur de PDF'
                      : isSocial
                        ? 'Réseaux sociaux'
                        : isMain
                          ? title
                          : title

  const headerIcon = isImage ? (
    <Image size={16} strokeWidth={2.5} aria-hidden />
  ) : isVideo ? (
    <Video size={16} strokeWidth={2.5} aria-hidden />
  ) : isPdfViewer ? (
    <FileText size={16} strokeWidth={2.5} aria-hidden />
  ) : isSocial ? (
    <Share2 size={16} strokeWidth={2.5} aria-hidden />
  ) : isHtml ? (
    <Code2 size={16} strokeWidth={2.5} aria-hidden />
  ) : isHeading || isParagraph || isBanner ? (
    <FileText size={16} strokeWidth={2.5} aria-hidden />
  ) : isMain ? null : (
    <FileText size={16} strokeWidth={2.5} aria-hidden />
  )

  const headerIconTone = isImage || isVideo || isPdfViewer || isSocial
    ? 'bg-[#f3e8ff] text-[#a855f7]'
    : isHtml
      ? 'bg-[#e0e7ff] text-[#4f46e5]'
      : 'bg-[#dcfce7] text-[#16a34a]'

  const showBlockMenu =
    selected != null &&
    isTextBlock &&
    (onDuplicateBlock != null ||
      onCopyBlock != null ||
      onMoveBlock != null ||
      onDeleteBlock != null)

  return (
    <aside
      data-ending-settings-panel
      className="flex w-72 shrink-0 flex-col border-l border-slate-200 bg-white"
    >
      <header className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          {isMain ? (
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-rose-100"
              aria-hidden
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-rose-500 text-rose-500">
                <Check size={12} strokeWidth={3} />
              </span>
            </span>
          ) : (
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${headerIconTone}`}
              aria-hidden
            >
              {headerIcon}
            </span>
          )}
          <p className="truncate text-sm font-semibold text-slate-900">{headerTitle}</p>
        </div>
        <div className="relative flex items-center gap-1" ref={menuRef}>
          {showBlockMenu ? (
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Plus"
            >
              ···
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer les paramètres"
          >
            ✕
          </button>
          {menuOpen && showBlockMenu && selected ? (
            <div className="absolute right-0 top-8 z-20 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              {onDuplicateBlock ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onDuplicateBlock(selected.id)
                  }}
                  className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  Dupliquer
                </button>
              ) : null}
              {onCopyBlock ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onCopyBlock(selected.id)
                  }}
                  className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  Copie l'élément
                </button>
              ) : null}
              {onMoveBlock ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onMoveBlock(selected.id)
                  }}
                  className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  Se déplacer
                </button>
              ) : null}
              {onDeleteBlock ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onDeleteBlock(selected.id)
                  }}
                  className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  Supprimer
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {isMain || !selected ? (
          <MainThanksSettings config={config} onPatch={patchConfig} />
        ) : (
          <SecondaryBlockSettings
            block={selected}
            pages={pages}
            onUpdate={(patch) => onUpdateBlock(selected.id, patch)}
          />
        )}
      </div>
    </aside>
  )
}
