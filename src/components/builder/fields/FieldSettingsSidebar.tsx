import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ElementLogicFields } from '../logic/ElementLogicSection'
import { LogicReferencePicker } from '../logic/LogicReferencePicker'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import { ConditionalLogicBuilder } from '../logic/ConditionalLogicBuilder'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'
import { ArrowDownUp, AlignLeft, BarChart2, Calculator, Calendar, CalendarClock, CalendarRange, Check, CheckSquare, ChevronDown, CircleDollarSign, CircleHelp, Clock, Equal, FileSearch, FileText, GitFork, Grid2X2, Image, Link, Lock, Mail, MapPin, MessageSquare, Mic, Palette, PenLine, Phone, ShieldCheck, SlidersHorizontal, SquareChevronDown, Star, Table, ToggleLeft, Trash2, Upload, X } from 'lucide-react'
import type {
  AddressSubfield,
  FieldSettings,
  UpdateFormFieldPayload,
} from '../../../forms/types'
import {
  parseVisibilityLogic,
  visibilityLogicHasRules,
  type VisibilityGroup,
} from '../../../forms/visibilityLogic'
import type { FormQuestion } from '../../dashboard/forms/formData'
import { fieldTypeDisplayName, SIMILAR_FIELD_CATALOG_IDS } from './fieldTypeLabels'
import { ELEMENT_CATALOG } from '../elements/elementCatalog'
import {
  ADDRESS_COUNTRIES,
  ADDRESS_SUBFIELD_OPTIONS,
  DEFAULT_ADDRESS_REQUIRED_SUBFIELDS,
} from './addressField'
import { resolveCaptchaVersion } from './captchaField'
import { resolveLocationButtonLabel } from './locationField'
import {
  DEFAULT_DROPDOWN_OPTIONS,
  DEFAULT_MULTIPLE_CHOICE_OPTIONS,
  OTHER_OPTION_LABEL,
  parseBulkOptions,
  resolveChoiceOptionsLayout,
  resolveChoiceStyle,
  syncOptionValues,
} from './multipleChoiceField'
import {
  DEFAULT_RANKING_ERROR,
  DEFAULT_RANKING_OPTIONS,
  isDynamicRankingOptions,
  parseDynamicOptionsFieldId,
} from './rankingField'
import {
  DEFAULT_STAR_COLOR,
  DEFAULT_STAR_COUNT,
  allowHalfStars,
  isRatingEditable,
  resolveStarColor,
  resolveStarCount,
} from './ratingField'
import {
  DEFAULT_SLIDER_MAX,
  DEFAULT_SLIDER_MIN,
  DEFAULT_SLIDER_STEP,
  resolveSliderLeftLabel,
  resolveSliderMax,
  resolveSliderMin,
  resolveSliderRightLabel,
  resolveSliderStep,
  showSliderAsPercentage,
  showSliderCurrentValue,
} from './sliderField'
import {
  DEFAULT_SCALE_END,
  DEFAULT_SCALE_START,
  resolveScaleEnd,
  resolveScaleLeftLabel,
  resolveScaleRightLabel,
  resolveScaleStart,
} from './opinionScaleField'
import {
  SubmissionPickerAdvancedSettings,
  SubmissionPickerBasicSettings,
  SubmissionPickerButtonsSettings,
  SubmissionPickerCreateSettings,
  SubmissionPickerValidationSettings,
} from './SubmissionPickerSettings'
import {
  SubformAppearanceSettings,
  SubformBasicSettings,
  SubformValidationSettings,
} from './SubformSettings'
import { TableBasicSettings, TableValidationSettings } from './TableSettings'
import {
  DEFAULT_IMAGE_HEIGHT,
  DEFAULT_OPTION_BG,
  DEFAULT_PICTURE_CHOICE_OPTIONS,
  resolveImageHeight,
  resolveOptionBgColor,
  resolvePictureLayout,
  syncOptionImages,
} from './pictureChoiceField'
import { isCheckboxDefaultOn } from './checkboxField'
import { allowMatrixMultiple } from './choiceMatrixField'
import {
  DATE_FORMAT_OPTIONS,
  WEEK_START_OPTIONS,
  isCustomDateFormat,
  resolveDateFormat,
  resolveFirstDayOfWeek,
} from './dateField'
import {
  DATETIME_DATE_FORMAT_OPTIONS,
  TIME_FORMAT_OPTIONS,
  isCustomTimeFormat,
  resolveTimeFormat,
  resolveTimeStepMinutes,
} from './dateTimeField'
import { isSwitchDefaultOn } from './switchField'
import { resolveVoiceButtonLabel } from './voiceField'
import { resolveTextareaRows } from './longAnswerField'
import {
  CURRENCY_FORMAT_OPTIONS,
  resolveConvertCurrency,
  resolveConvertToCurrency,
  resolveCurrencyCode,
  resolveCurrencyFormat,
  resolveCurrencyFormatEnabled,
} from './currencyField'
import {
  PHONE_COUNTRIES,
  resolveHideCountrySelection,
  resolvePhoneCountry,
  resolvePhoneDefaultCountryEnabled,
} from './phoneField'
import {
  resolveSectionCollapsible,
  resolveSectionColor,
} from './sectionCollapseField'
import {
  DEFAULT_MAX_FILES,
  DEFAULT_MAX_FILE_SIZE_MB,
  FILE_TYPE_OPTIONS,
  formatFileSizeLimitLabel,
  resolveAcceptedFileTypes,
  resolveLimitFileSize,
  resolveMaxFileSizeMb,
  resolveShowUploadLimits,
} from './fileField'
import {
  DEFAULT_SIGNATURE_HEADER,
  resolveShowSignatureType,
  resolveShowSignatureUpload,
  resolveSignatureHeader,
} from './signatureField'


function PortalOverlay({ children }: { children: ReactNode }) {
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 p-4"
      data-form-settings-panel
      role="dialog"
      aria-modal="true"
    >
      {children}
    </div>,
    document.body,
  )
}


type FieldSettingsSidebarProps = {
  question: FormQuestion
  onClose: () => void
  onUpdate: (fieldId: number, payload: UpdateFormFieldPayload) => Promise<void>
  onDuplicate: (question: FormQuestion) => Promise<void>
  onCopy?: (question: FormQuestion) => void
  onMove?: (question: FormQuestion) => void
  onDelete: (fieldId: number) => Promise<void>
  onChangeType: (fieldId: number, catalogId: string) => Promise<void>
  isSaving?: boolean
  workspaceId?: number | null
  currentFormId?: number | null
}

type AccordionId =
  | 'basic'
  | 'logic'
  | 'advanced'
  | 'layout'
  | 'format'
  | 'range'
  | 'validation'
  | 'autocomplete'
  | 'placeholders'
  | 'defaults'
  | 'verification'
  | 'fileSize'
  | 'buttons'
  | 'createEntries'
  | 'appearance'

function ComingSoonBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-slate-200/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 ${className}`}
      title="Bientôt disponible"
    >
      <Lock size={10} strokeWidth={2.5} aria-hidden />
      Bientôt
    </span>
  )
}

/** Validation « Condition » pas encore branchée — code gardé, accès bloqué. */
function ComingSoonConditionBlock() {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5">
        <p className="text-sm font-medium text-slate-800">Règle de validation</p>
        <ComingSoonBadge />
      </div>
      <button
        type="button"
        disabled
        title="Bientôt disponible"
        className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-500 opacity-70"
      >
        <Lock size={14} strokeWidth={2} aria-hidden />
        Modifier la logique conditionnelle
      </button>
    </div>
  )
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      title={disabled ? 'Bientôt disponible' : undefined}
      onClick={() => {
        if (disabled) return
        onChange(!checked)
      }}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        disabled ? 'cursor-not-allowed opacity-60' : ''
      } ${checked ? 'bg-[#2563eb]' : 'bg-slate-300'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function SettingsAccordion({
  title,
  open,
  onToggle,
  badge,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  badge?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-semibold text-slate-800"
      >
        <span className="flex min-w-0 items-center gap-2">
          {title}
          {badge}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open ? <div className="space-y-4 border-t border-slate-100 px-3 py-3">{children}</div> : null}
    </section>
  )
}

function parseLengthSetting(value: string): number | string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (trimmed.includes('{{')) return trimmed
  const asNumber = Number(trimmed)
  return Number.isFinite(asNumber) ? asNumber : trimmed
}

function FieldInput({
  label,
  value,
  onChange,
  type = 'text',
  hint,
  placeholder,
  live = false,
  /** Affiche le bouton bleu + et le raccourci @. Défaut : oui pour les champs texte. */
  withReference,
  excludeFieldId = null,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  hint?: string
  placeholder?: string
  /** Si true, enregistre en direct (debounce) pour synchroniser le canvas. */
  live?: boolean
  withReference?: boolean
  excludeFieldId?: number | null
}) {
  return (
    <SettingsReferenceField
      label={label}
      value={value}
      onChange={onChange}
      type={type}
      hint={hint}
      placeholder={placeholder}
      live={live}
      withReference={withReference ?? type === 'text'}
      excludeFieldId={excludeFieldId}
    />
  )
}

function ValidationConditionField({
  logic,
  onChange,
  excludeFieldId,
}: {
  logic: VisibilityGroup | null | undefined
  onChange: (next: VisibilityGroup | null) => void
  excludeFieldId?: number | null
}) {
  const { questions, form } = useFormEditor()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const parsed = parseVisibilityLogic(logic) ?? logic ?? null
  const hasRules = visibilityLogicHasRules(parsed)

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-800">Règle de validation</p>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-[#2563eb] hover:bg-slate-50"
      >
        <GitFork size={16} strokeWidth={2} aria-hidden />
        {hasRules ? 'Modifier la logique conditionnelle' : 'Définir la logique conditionnelle'}
      </button>
      <ConditionalLogicBuilder
        open={open}
        onClose={() => setOpen(false)}
        logic={parsed}
        onChange={onChange}
        questions={questions}
        pages={form.pages}
        calculations={form.calculations}
        excludeFieldId={excludeFieldId}
        anchorRef={buttonRef}
        title="Ce champ est valide lorsque"
      />
    </div>
  )
}

function StaticLogicSection({
  settings,
  open,
  onToggle,
  onPatch,
}: {
  settings: FieldSettings
  open: boolean
  onToggle: () => void
  onPatch: (partial: Partial<FieldSettings>) => void
}) {
  return (
    <SettingsAccordion title="Logique" open={open} onToggle={onToggle}>
      <ElementLogicFields
        hideAlways={Boolean(settings.hideAlways)}
        hideMode={settings.hideMode === 'hide_when' ? 'hide_when' : 'show_when'}
        visibilityLogic={settings.visibilityLogic ?? null}
        onPatch={(patch) => {
          const next: Partial<FieldSettings> = {}
          if (patch.hideAlways !== undefined) next.hideAlways = patch.hideAlways
          if (patch.hideMode !== undefined) next.hideMode = patch.hideMode
          if (patch.visibilityLogic !== undefined) next.visibilityLogic = patch.visibilityLogic
          onPatch(next)
        }}
      />
    </SettingsAccordion>
  )
}

/** Panneau paramètres champ — style Fillout (Réponse courte / Adresse…). */
export function FieldSettingsSidebar({
  question,
  onClose,
  onUpdate,
  onDuplicate,
  onCopy,
  onMove,
  onDelete,
  onChangeType,
  isSaving: _isSaving,
  workspaceId = null,
  currentFormId = null,
}: FieldSettingsSidebarProps) {
  void _isSaving
  const { questions, form } = useFormEditor()
  const dynamicOptionsAnchorRef = useRef<HTMLButtonElement | null>(null)
  const [dynamicOptionsPickerOpen, setDynamicOptionsPickerOpen] = useState(false)
  const [open, setOpen] = useState<Record<AccordionId, boolean>>({
    basic: true,
    logic: true,
    advanced: false,
    layout: false,
    format: false,
    range: false,
    validation: false,
    autocomplete: false,
    placeholders: false,
    defaults: false,
    verification: false,
    fileSize: false,
    buttons: false,
    createEntries: false,
    appearance: false,
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [typeOpen, setTypeOpen] = useState(false)
  const [requiredPickerOpen, setRequiredPickerOpen] = useState(false)
  const [mappingIndex, setMappingIndex] = useState<number | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [fileTypesOpen, setFileTypesOpen] = useState(false)
  const [tableAddColumnSignal, setTableAddColumnSignal] = useState(0)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const requiredPickerRef = useRef<HTMLDivElement | null>(null)
  const fileTypesRef = useRef<HTMLDivElement | null>(null)

  const settings: FieldSettings = question.settings ?? {}
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const fieldType = question.fieldType ?? 'TEXT'
  const isShortAnswer = fieldType === 'TEXT'
  const isLongAnswer = fieldType === 'TEXTAREA'
  const isRichText = fieldType === 'RICH_TEXT'
  const isNumber = fieldType === 'NUMBER'
  const isCurrency = fieldType === 'CURRENCY'
  const isEmail = fieldType === 'EMAIL'
  const isPhone = fieldType === 'PHONE'
  const isUrl = fieldType === 'URL'
  const isColor = fieldType === 'COLOR'
  const isPassword = fieldType === 'PASSWORD'
  const isFile = fieldType === 'FILE'
  const isSignature = fieldType === 'SIGNATURE'
  const isRanking = fieldType === 'RANKING'
  const isRating = fieldType === 'RATING'
  const isSlider = fieldType === 'SLIDER'
  const isOpinion = fieldType === 'OPINION_SCALE'
  const isSubmissionPicker = fieldType === 'SUBMISSION_PICKER'
  const isSubform = fieldType === 'SUBFORM'
  const isTable = fieldType === 'TABLE'
  const isSectionCollapse = fieldType === 'SECTION_COLLAPSE'
  const isAddress = fieldType === 'ADDRESS'
  const isCaptcha = fieldType === 'CAPTCHA'
  const isLocation = fieldType === 'LOCATION'
  const isVoice = fieldType === 'VOICE'
  const isMultipleChoice = fieldType === 'SINGLE_CHOICE'
  const isCheckboxes = fieldType === 'MULTIPLE_CHOICE'
  const isDropdown = fieldType === 'DROPDOWN'
  const isMultiselect = fieldType === 'MULTISELECT'
  const isSwitch = fieldType === 'SWITCH'
  const isCheckbox = fieldType === 'CHECKBOX'
  const isPictureChoice = fieldType === 'PICTURE_CHOICE'
  const isChoiceMatrix = fieldType === 'CHOICE_MATRIX'
  const isDate = fieldType === 'DATE'
  const isDateTime = fieldType === 'DATE_TIME'
  const isTime = fieldType === 'TIME'
  const isDateRange = fieldType === 'DATE_RANGE'
  const validationPattern = settings.validationPattern ?? 'none'
  const fixedCountry = settings.fixedCountry === true
  const country = settings.country?.trim() || 'France'
  const showAddressLine2 = settings.showAddressLine2 === true
  const captchaVersion = resolveCaptchaVersion(settings)
  const locationButtonLabel = resolveLocationButtonLabel(settings)
  const voiceButtonLabel = resolveVoiceButtonLabel(settings)
  const choiceStyle = resolveChoiceStyle(settings)
  const optionsLayout = resolveChoiceOptionsLayout(settings)
  const choiceOptions = question.options?.length
    ? question.options
    : isRanking
      ? DEFAULT_RANKING_OPTIONS
      : isPictureChoice
        ? DEFAULT_PICTURE_CHOICE_OPTIONS
        : isDropdown || isMultiselect
          ? DEFAULT_DROPDOWN_OPTIONS
          : DEFAULT_MULTIPLE_CHOICE_OPTIONS
  const optionValues = settings.optionValues ?? choiceOptions
  const dynamicOptionsEnabled = isDynamicRankingOptions(settings)
  const dynamicOptionsSourceLabel = useMemo(() => {
    const source = settings.dynamicOptionsSource?.trim() ?? ''
    if (!source) return null
    const fieldId = parseDynamicOptionsFieldId(source)
    if (fieldId != null) {
      const sourceQuestion = questions.find((item) => item.id_question === fieldId)
      return sourceQuestion?.texte_question?.trim() || `Champ ${fieldId}`
    }
    if (/^\{\{\s*url\./i.test(source)) {
      return source.replace(/^\{\{\s*url\./i, '').replace(/\s*\}\}$/, '')
    }
    return source
  }, [questions, settings.dynamicOptionsSource])
  const imageHeight = resolveImageHeight(settings)
  const optionBgColor = resolveOptionBgColor(settings)
  const pictureLayout = resolvePictureLayout(settings)
  const requiredSubfields =
    settings.requiredSubfields ??
    (question.required ? DEFAULT_ADDRESS_REQUIRED_SUBFIELDS : [])

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      const target = event.target as Node
      if (
        menuRef.current?.contains(target) ||
        requiredPickerRef.current?.contains(target) ||
        fileTypesRef.current?.contains(target)
      ) {
        return
      }
      setMenuOpen(false)
      setTypeOpen(false)
      setRequiredPickerOpen(false)
      setFileTypesOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  useEffect(() => {
    function onAddColumn() {
      setTableAddColumnSignal((current) => current + 1)
    }
    window.addEventListener('af-table-add-column', onAddColumn)
    return () => window.removeEventListener('af-table-add-column', onAddColumn)
  }, [])

  async function patchSettings(partial: Partial<FieldSettings>) {
    await onUpdate(question.id_question, {
      settings: { ...settingsRef.current, ...partial },
    })
  }

  async function patchBasic(partial: UpdateFormFieldPayload) {
    await onUpdate(question.id_question, partial)
  }

  async function patchChoiceOptions(nextOptions: string[]) {
    const cleaned = nextOptions.map((item) => item.trim()).filter(Boolean)
    const finalOptions =
      cleaned.length > 0
        ? cleaned
        : isRanking
          ? DEFAULT_RANKING_OPTIONS
          : isPictureChoice
            ? DEFAULT_PICTURE_CHOICE_OPTIONS
            : isDropdown || isMultiselect
              ? DEFAULT_DROPDOWN_OPTIONS
              : DEFAULT_MULTIPLE_CHOICE_OPTIONS
    const currentSettings = settingsRef.current
    const nextValues = syncOptionValues(
      finalOptions,
      choiceOptions,
      currentSettings.optionValues,
    )
    const nextImages = isPictureChoice
      ? syncOptionImages(finalOptions, choiceOptions, currentSettings.optionImages)
      : currentSettings.optionImages
    await onUpdate(question.id_question, {
      options: finalOptions,
      settings: {
        ...currentSettings,
        optionValues: nextValues,
        ...(isPictureChoice ? { optionImages: nextImages } : null),
      },
    })
  }

  function toggle(id: AccordionId) {
    setOpen((current) => ({ ...current, [id]: !current[id] }))
  }

  function toggleRequiredSubfield(id: AddressSubfield) {
    const current = new Set(requiredSubfields)
    if (current.has(id)) current.delete(id)
    else current.add(id)
    void patchSettings({ requiredSubfields: [...current] })
  }

  const similarTypeOptions = useMemo(() => {
    const ids = SIMILAR_FIELD_CATALOG_IDS[fieldType] ?? []
    return ids
      .map((id) => ELEMENT_CATALOG.find((item) => item.id === id))
      .filter((item): item is NonNullable<typeof item> => item != null)
      .filter((element) => !element.stub)
      .filter(
        (element) =>
          !(
            element.fieldType === fieldType &&
            (question.uiComponent ?? '') === element.id
          ),
      )
  }, [fieldType, question.uiComponent])

  const headerTitle = isSectionCollapse
    ? 'Effondrement de la section'
    : isSubmissionPicker
    ? 'Sélecteur de soumissions'
    : isSubform
    ? 'Sous-formulaire'
    : isTable
    ? 'Tableau'
    : isOpinion
    ? "Échelle d'opinion"
    : isSlider
    ? 'Curseur'
    : isRating
    ? 'Évaluation par étoiles'
    : isRanking
    ? 'Classement'
    : isSignature
    ? 'Signature'
    : isFile
    ? 'Téléchargeur de fichiers'
    : isPassword
    ? 'Mot de passe'
    : isColor
    ? 'Sélecteur de couleurs'
    : isUrl
    ? 'Entrée URL'
    : isPhone
    ? 'Numéro de téléphone'
    : isEmail
    ? 'E-mail'
    : isDateRange
      ? 'Période couverte'
      : isTime
      ? "Sélecteur d'heure"
      : isDateTime
      ? "Sélecteur de date et d'heure"
      : isDate
      ? 'Sélecteur de date'
      : isChoiceMatrix
      ? 'Matrice de choix'
      : isCheckboxes
      ? 'Cases à cocher'
      : isCheckbox
      ? 'Case à cocher'
      : isSwitch
      ? 'Changer'
      : isMultiselect
        ? 'Sélection multiple'
        : isPictureChoice
          ? "Choix d'image"
          : isDropdown
            ? 'Dérouler'
            : isMultipleChoice
              ? 'Choix multiple'
              : isVoice
                ? 'Enregistrement vocal'
                : isLocation
                  ? 'Coordonnées de localisation'
                  : isCaptcha
                    ? 'Captcha'
                    : isAddress
                      ? 'Adresse'
                      : isRichText
                        ? 'Texte enrichi'
                        : isNumber
                          ? 'Nombre'
                          : isCurrency
                            ? 'Devise'
                        : isLongAnswer
                        ? 'Réponse longue'
                        : isShortAnswer
                        ? 'Réponse courte'
                        : fieldTypeDisplayName(fieldType)

  return (
    <aside
      data-form-settings-panel
      className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white"
    >
      <header className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-md ${
                isDate || isDateTime || isTime || isDateRange
                  ? 'bg-[#f3e8ff] text-[#9333ea]'
                  : isSectionCollapse
                    ? 'bg-[#fce7f3] text-[#db2777]'
                  : isTable
                    ? 'bg-[#dbeafe] text-[#2563eb]'
                  : isRating || isRanking || isSlider || isOpinion || isSubmissionPicker || isSubform
                    ? 'bg-[#fee2e2] text-[#ef4444]'
                  : isNumber || isCurrency
                    ? 'bg-[#e0e7ff] text-[#4f46e5]'
                  : isPictureChoice ||
                      isDropdown ||
                      isMultiselect ||
                      isSwitch ||
                      isCheckbox ||
                      isCheckboxes ||
                      isChoiceMatrix
                    ? 'bg-[#ffedd5] text-[#ea580c]'
                    : isEmail || isPhone || isUrl || isColor || isPassword || isFile || isSignature || isCaptcha || isAddress || isLocation || isVoice
                      ? 'bg-[#cffafe] text-[#0891b2]'
                      : isMultipleChoice
                        ? 'bg-[#fef3c7] text-[#d97706]'
                        : 'bg-[#dcfce7] text-[#16a34a]'
              }`}
            >
              {isDateRange ? (
                <CalendarRange size={16} strokeWidth={2.5} aria-hidden />
              ) : isTime ? (
                <Clock size={16} strokeWidth={2.5} aria-hidden />
              ) : isDateTime ? (
                <CalendarClock size={16} strokeWidth={2.5} aria-hidden />
              ) : isDate ? (
                <Calendar size={16} strokeWidth={2.5} aria-hidden />
              ) : isSectionCollapse ? (
                <SquareChevronDown size={16} strokeWidth={2.5} aria-hidden />
              ) : isSubmissionPicker ? (
                <FileSearch size={16} strokeWidth={2.5} aria-hidden />
              ) : isSubform ? (
                <MessageSquare size={16} strokeWidth={2.5} aria-hidden />
              ) : isTable ? (
                <Table size={16} strokeWidth={2.5} aria-hidden />
              ) : isOpinion ? (
                <BarChart2 size={16} strokeWidth={2.5} aria-hidden />
              ) : isSlider ? (
                <SlidersHorizontal size={16} strokeWidth={2.5} aria-hidden />
              ) : isRating ? (
                <Star size={16} strokeWidth={2.5} aria-hidden />
              ) : isRanking ? (
                <ArrowDownUp size={16} strokeWidth={2.5} aria-hidden />
              ) : isCurrency ? (
                <CircleDollarSign size={16} strokeWidth={2.5} aria-hidden />
              ) : isNumber ? (
                <Calculator size={16} strokeWidth={2.5} aria-hidden />
              ) : isChoiceMatrix ? (
                <Grid2X2 size={16} strokeWidth={2.5} aria-hidden />
              ) : isCheckboxes ? (
                <CheckSquare size={16} strokeWidth={2.5} aria-hidden />
              ) : isCheckbox ? (
                <Check size={16} strokeWidth={2.5} aria-hidden />
              ) : isSwitch ? (
                <ToggleLeft size={16} strokeWidth={2.5} aria-hidden />
              ) : isMultiselect ? (
                <ArrowDownUp size={16} strokeWidth={2.5} aria-hidden />
              ) : isPictureChoice ? (
                <Image size={16} strokeWidth={2.5} aria-hidden />
              ) : isDropdown ? (
                <SquareChevronDown size={16} strokeWidth={2.5} aria-hidden />
              ) : isSignature ? (
                <PenLine size={16} strokeWidth={2.5} aria-hidden />
              ) : isFile ? (
                <Upload size={16} strokeWidth={2.5} aria-hidden />
              ) : isPassword ? (
                <Lock size={16} strokeWidth={2.5} aria-hidden />
              ) : isColor ? (
                <Palette size={16} strokeWidth={2.5} aria-hidden />
              ) : isUrl ? (
                <Link size={16} strokeWidth={2.5} aria-hidden />
              ) : isPhone ? (
                <Phone size={16} strokeWidth={2.5} aria-hidden />
              ) : isEmail ? (
                <Mail size={16} strokeWidth={2.5} aria-hidden />
              ) : isMultipleChoice ? (
                <MessageSquare size={16} strokeWidth={2.5} aria-hidden />
              ) : isCaptcha ? (
                <ShieldCheck size={16} strokeWidth={2.5} aria-hidden />
              ) : isVoice ? (
                <Mic size={16} strokeWidth={2.5} aria-hidden />
              ) : isAddress || isLocation ? (
                <MapPin size={16} strokeWidth={2.5} aria-hidden />
              ) : isRichText ? (
                <FileText size={16} strokeWidth={2.5} aria-hidden />
              ) : isLongAnswer ? (
                <AlignLeft size={16} strokeWidth={2.5} aria-hidden />
              ) : (
                <Equal size={16} strokeWidth={2.5} aria-hidden />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{headerTitle}</p>
            </div>
          </div>
        </div>
        <div className="relative flex items-center gap-1" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              if (menuOpen || typeOpen) {
                setMenuOpen(false)
                setTypeOpen(false)
              } else {
                setMenuOpen(true)
              }
            }}
            className="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Plus"
            aria-expanded={menuOpen || typeOpen}
          >
            ···
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
          {typeOpen ? (
            <div className="absolute right-0 top-8 z-20 max-h-72 w-52 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              {similarTypeOptions.map((element) => (
                <MenuBtn
                  key={element.id}
                  label={element.label}
                  onClick={() => {
                    setTypeOpen(false)
                    void onChangeType(question.id_question, element.id)
                  }}
                />
              ))}
            </div>
          ) : menuOpen ? (
            <div className="absolute right-0 top-8 z-20 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              <MenuBtn
                label="Dupliquer"
                onClick={() => {
                  setMenuOpen(false)
                  void onDuplicate(question)
                }}
              />
              {onCopy ? (
                <MenuBtn
                  label="Copie l'élément"
                  onClick={() => {
                    setMenuOpen(false)
                    onCopy(question)
                  }}
                />
              ) : null}
              {onMove ? (
                <MenuBtn
                  label="Se déplacer"
                  onClick={() => {
                    setMenuOpen(false)
                    onMove(question)
                  }}
                />
              ) : null}
              {similarTypeOptions.length > 0 ? (
                <MenuBtn
                  label="Changer le type"
                  onClick={() => {
                    setMenuOpen(false)
                    setTypeOpen(true)
                  }}
                />
              ) : null}
              <MenuBtn
                label="Supprimer"
                danger
                onClick={() => {
                  setMenuOpen(false)
                  void onDelete(question.id_question)
                }}
              />
            </div>
          ) : null}
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {isAddress ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Pays fixe</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Masque le sélecteur de pays et utilise le pays choisi."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Pays fixe"
                  checked={fixedCountry}
                  onChange={(checked) => void patchSettings({ fixedCountry: checked })}
                />
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">Pays</span>
                <select
                  value={country}
                  onChange={(event) => void patchSettings({ country: event.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  {ADDRESS_COUNTRIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Obligatoire</p>
                <ToggleSwitch
                  label="Obligatoire"
                  checked={Boolean(question.required)}
                  onChange={(checked) => {
                    void onUpdate(question.id_question, {
                      required: checked,
                      settings: {
                        ...settings,
                        ...(checked && !(settings.requiredSubfields?.length)
                          ? { requiredSubfields: DEFAULT_ADDRESS_REQUIRED_SUBFIELDS }
                          : {}),
                      },
                    })
                  }}
                />
              </div>

              {question.required ? (
                <div>
                  <p className="mb-1.5 text-sm font-medium text-slate-800">
                    Champs obligatoires
                  </p>
                  <div className="relative" ref={requiredPickerRef}>
                    <button
                      type="button"
                      onClick={() => setRequiredPickerOpen((value) => !value)}
                      className="flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-left"
                    >
                      {requiredSubfields.length === 0 ? (
                        <span className="text-sm text-slate-400">Choisir…</span>
                      ) : (
                        requiredSubfields.map((id) => {
                          const meta = ADDRESS_SUBFIELD_OPTIONS.find((item) => item.id === id)
                          return (
                            <span
                              key={id}
                              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                            >
                              {meta?.label ?? id}
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  toggleRequiredSubfield(id)
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault()
                                    event.stopPropagation()
                                    toggleRequiredSubfield(id)
                                  }
                                }}
                                className="text-slate-400 hover:text-slate-700"
                                aria-label={`Retirer ${meta?.label ?? id}`}
                              >
                                <X size={12} strokeWidth={2} />
                              </span>
                            </span>
                          )
                        })
                      )}
                      <ChevronDown
                        size={14}
                        className="ml-auto shrink-0 text-slate-400"
                        aria-hidden
                      />
                    </button>
                    {requiredPickerOpen ? (
                      <div
                        className="absolute z-30 mt-1 max-h-48 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
                        onMouseDown={(event) => event.stopPropagation()}
                      >
                        {ADDRESS_SUBFIELD_OPTIONS.filter(
                          (item) => item.id !== 'address2' || showAddressLine2,
                        ).map((item) => {
                          const checked = requiredSubfields.includes(item.id)
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => toggleRequiredSubfield(item.id)}
                              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                            >
                              {item.label}
                              {checked ? (
                                <span className="text-[#2563eb]">✓</span>
                              ) : null}
                            </button>
                          )
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <FieldInput
                label="Texte d'invite"
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Afficher la deuxième ligne d&apos;adresse
                </p>
                <ToggleSwitch
                  label="Afficher la deuxième ligne d'adresse"
                  checked={showAddressLine2}
                  onChange={(checked) => void patchSettings({ showAddressLine2: checked })}
                />
              </div>
              <FieldInput
                label="Adresse par défaut"
                value={settings.defaultAddress ?? ''}
                onChange={(value) => void patchSettings({ defaultAddress: value })}
              />
              {showAddressLine2 ? (
                <FieldInput
                  label="Adresse ligne 2 par défaut"
                  value={settings.defaultAddress2 ?? ''}
                  onChange={(value) => void patchSettings({ defaultAddress2: value })}
                />
              ) : null}
              <FieldInput
                label="Ville par défaut"
                value={settings.defaultCity ?? ''}
                onChange={(value) => void patchSettings({ defaultCity: value })}
              />
              <FieldInput
                label="Code postal par défaut"
                value={settings.defaultZip ?? ''}
                onChange={(value) => void patchSettings({ defaultZip: value })}
              />
              <FieldInput
                label="État par défaut"
                value={settings.defaultState ?? ''}
                onChange={(value) => void patchSettings({ defaultState: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la validation échoue."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Saisie automatique"
              open={open.autocomplete}
              onToggle={() => toggle('autocomplete')}
              badge={<ComingSoonBadge />}
            >
              <p className="text-xs text-slate-500">
                Autocomplétion d&apos;adresse bientôt disponible.
              </p>
              <button
                type="button"
                disabled
                title="Bientôt disponible"
                className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-500 opacity-70"
              >
                <Lock size={14} strokeWidth={2} aria-hidden />
                Configurer
                <ComingSoonBadge />
              </button>
            </SettingsAccordion>
          </>
        ) : isVoice ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Libellé du bouton"
                value={voiceButtonLabel}
                onChange={(value) => void patchSettings({ buttonLabel: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Obligatoire</p>
                <ToggleSwitch
                  label="Obligatoire"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si l’enregistrement vocal est manquant."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Transcription (navigateur)"
              open={open.autocomplete}
              onToggle={() => toggle('autocomplete')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">
                    Activer la transcription
                  </p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Convertit l’audio en texte via la reconnaissance vocale du navigateur (pas un modèle IA serveur)."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Activer la transcription"
                  checked={settings.enableTranscription === true}
                  onChange={(checked) =>
                    void patchSettings({ enableTranscription: checked })
                  }
                />
              </div>
            </SettingsAccordion>
          </>
        ) : isLocation ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Libellé du bouton"
                value={locationButtonLabel}
                onChange={(value) => void patchSettings({ buttonLabel: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Obligatoire</p>
                <ToggleSwitch
                  label="Obligatoire"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la localisation est manquante ou refusée."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isCaptcha ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="mb-1.5 text-sm font-medium text-slate-800">Version</p>
                <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    aria-pressed={captchaVersion === 'invisible'}
                    onClick={() => void patchSettings({ captchaVersion: 'invisible' })}
                    className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition ${
                      captchaVersion === 'invisible'
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Invisible
                  </button>
                  <button
                    type="button"
                    aria-pressed={captchaVersion === 'checkbox'}
                    onClick={() => void patchSettings({ captchaVersion: 'checkbox' })}
                    className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition ${
                      captchaVersion === 'checkbox'
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Case à cocher
                  </button>
                </div>
              </div>

              {captchaVersion === 'checkbox' ? (
                <>
                  <FieldInput
                    label="Libellé"
                    value={question.texte_question}
                    onChange={(value) => void patchBasic({ label: value })}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                      <span
                        className="inline-flex text-slate-400"
                        title="Affiche le champ sur la moitié de la largeur de la page."
                      >
                        <CircleHelp size={14} strokeWidth={2} aria-hidden />
                      </span>
                    </div>
                    <ToggleSwitch
                      label="Demi-largeur"
                      checked={Boolean(settings.halfWidth)}
                      onChange={(checked) => void patchSettings({ halfWidth: checked })}
                    />
                  </div>
                </>
              ) : null}
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la vérification Captcha échoue."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isPictureChoice ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Peut choisir plusieurs</p>
                <ToggleSwitch
                  label="Peut choisir plusieurs"
                  checked={settings.allowMultiple === true}
                  onChange={(checked) => void patchSettings({ allowMultiple: checked })}
                />
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Couleur de fond des options
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={optionBgColor}
                    onChange={(event) =>
                      void patchSettings({ optionBgColor: event.target.value })
                    }
                    className="h-9 w-12 cursor-pointer rounded-md border border-slate-200 bg-white p-1"
                    aria-label="Couleur de fond des options"
                  />
                  <input
                    type="text"
                    value={optionBgColor}
                    onChange={(event) =>
                      void patchSettings({ optionBgColor: event.target.value || DEFAULT_OPTION_BG })
                    }
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                  />
                </div>
              </label>

              <div>
                <p className="text-sm font-medium text-slate-800">Options</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Valeur par défaut"
                live
                value={settings.defaultValue ?? ''}
                hint="Libellé d’une option préselectionnée (ex. Option 1)."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Obligatoire</p>
                <ToggleSwitch
                  label="Obligatoire"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Mise en page"
              open={open.layout}
              onToggle={() => toggle('layout')}
            >
              <FieldInput
                label="Hauteur de l'image"
                type="number"
                value={String(imageHeight)}
                onChange={(value) =>
                  void patchSettings({
                    imageHeight:
                      value === '' ? DEFAULT_IMAGE_HEIGHT : Math.max(40, Number(value) || DEFAULT_IMAGE_HEIGHT),
                  })
                }
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium leading-snug text-slate-800">
                  Une image par ligne sur les appareils mobiles
                </p>
                <ToggleSwitch
                  label="Une image par ligne sur mobile"
                  checked={settings.onePerLineMobile === true}
                  onChange={(checked) => void patchSettings({ onePerLineMobile: checked })}
                />
              </div>

              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-800">
                  Mise en page
                  <span
                    className="inline-flex text-slate-400"
                    title="Disposition des cartes d’options."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </span>
                <select
                  value={pictureLayout}
                  onChange={(event) =>
                    void patchSettings({
                      pictureLayout: event.target.value === 'compact' ? 'compact' : 'normal',
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="normal">Normale</option>
                  <option value="compact">Compacte</option>
                </select>
              </label>
            </SettingsAccordion>

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Valeurs personnalisées</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Associe une valeur interne différente du libellé affiché."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Valeurs personnalisées"
                  checked={settings.customValues === true}
                  onChange={(checked) =>
                    void patchSettings({
                      customValues: checked,
                      optionValues: checked
                        ? syncOptionValues(choiceOptions, choiceOptions, optionValues)
                        : settings.optionValues,
                    })
                  }
                />
              </div>

              {settings.customValues === true ? (
                <div className="space-y-2">
                  {choiceOptions.map((option, index) => (
                    <div
                      key={`${option}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2"
                    >
                      <p className="min-w-0 truncate text-sm text-slate-800">{option}</p>
                      <button
                        type="button"
                        onClick={() => setMappingIndex(index)}
                        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-[#2563eb] hover:bg-slate-50"
                      >
                        Modifier
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Ordre aléatoire</p>
                <ToggleSwitch
                  label="Ordre aléatoire"
                  checked={settings.randomizeOrder === true}
                  onChange={(checked) => void patchSettings({ randomizeOrder: checked })}
                />
              </div>
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si aucune option n’est sélectionnée."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            {mappingIndex != null && choiceOptions[mappingIndex] != null ? (
              <PortalOverlay>
                <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      Modifier les correspondances
                    </p>
                    <button
                      type="button"
                      onClick={() => setMappingIndex(null)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Fermer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <FieldInput
                      label="Libellé"
                      value={choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const next = [...choiceOptions]
                        next[mappingIndex] = value
                        void patchChoiceOptions(next)
                      }}
                    />
                    <FieldInput
                      label="Valeur"
                      value={optionValues[mappingIndex] ?? choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const nextValues = [...optionValues]
                        while (nextValues.length < choiceOptions.length) {
                          nextValues.push(choiceOptions[nextValues.length]!)
                        }
                        nextValues[mappingIndex] = value
                        void patchSettings({ optionValues: nextValues })
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMappingIndex(null)}
                    className="mt-4 w-full rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    Terminé
                  </button>
                </div>
              </PortalOverlay>
            ) : null}
          </>
        ) : isCheckbox ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Valeur par défaut</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="État initial de la case quand le répondant ouvre le formulaire."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Valeur par défaut"
                  checked={isCheckboxDefaultOn(settings)}
                  onChange={(checked) =>
                    void patchSettings({ defaultValue: checked ? 'true' : '' })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si le champ est requis et que la case n’est pas cochée."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isSwitch ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Valeur par défaut</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="État initial du bouton quand le répondant ouvre le formulaire."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Valeur par défaut"
                  checked={isSwitchDefaultOn(settings)}
                  onChange={(checked) =>
                    void patchSettings({ defaultValue: checked ? 'true' : '' })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Obligatoire</p>
                <ToggleSwitch
                  label="Obligatoire"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si le champ est obligatoire et que le bouton reste désactivé."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isMultiselect ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Texte d'invite"
                live
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />

              <DropdownOptionsEditor
                options={choiceOptions}
                onCommit={(next) => void patchChoiceOptions(next)}
                onOpenBulk={() => {
                  setBulkText(choiceOptions.join('\n'))
                  setBulkOpen(true)
                }}
              />

              <FieldInput
                label="Valeur par défaut"
                live
                value={settings.defaultValue ?? ''}
                hint="Libellés séparés par des virgules (ex. Option 1, Option 2)."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Obligatoire</p>
                <ToggleSwitch
                  label="Obligatoire"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Ordre aléatoire</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Mélange l’ordre des options pour chaque répondant."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Ordre aléatoire"
                  checked={settings.randomizeOrder === true}
                  onChange={(checked) => void patchSettings({ randomizeOrder: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium leading-snug text-slate-800">
                    Préserver l&apos;ordre des questions par valeur
                  </p>
                  <span
                    className="inline-flex shrink-0 text-slate-400"
                    title="Conserve l’ordre dans lequel les options ont été sélectionnées."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Préserver l'ordre des questions par valeur"
                  checked={settings.preserveValueOrder === true}
                  onChange={(checked) => void patchSettings({ preserveValueOrder: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Valeurs personnalisées</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Associe une valeur interne différente du libellé affiché."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Valeurs personnalisées"
                  checked={settings.customValues === true}
                  onChange={(checked) =>
                    void patchSettings({
                      customValues: checked,
                      optionValues: checked
                        ? syncOptionValues(choiceOptions, choiceOptions, optionValues)
                        : settings.optionValues,
                    })
                  }
                />
              </div>

              {settings.customValues === true ? (
                <div className="space-y-2">
                  {choiceOptions.map((option, index) => (
                    <div
                      key={`${option}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2"
                    >
                      <p className="min-w-0 truncate text-sm text-slate-800">{option}</p>
                      <button
                        type="button"
                        onClick={() => setMappingIndex(index)}
                        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-[#2563eb] hover:bg-slate-50"
                      >
                        Modifier
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Sélections minimales"
                type="number"
                hint="Nombre minimum d’options à sélectionner."
                value={settings.minSelections != null ? String(settings.minSelections) : ''}
                onChange={(value) =>
                  void patchSettings({
                    minSelections: value === '' ? null : Math.max(0, Number(value) || 0),
                  })
                }
              />
              <FieldInput
                label="Sélections maximales"
                type="number"
                hint="Nombre maximum d’options sélectionnables."
                value={settings.maxSelections != null ? String(settings.maxSelections) : ''}
                onChange={(value) =>
                  void patchSettings({
                    maxSelections: value === '' ? null : Math.max(1, Number(value) || 1),
                  })
                }
              />
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si le nombre de sélections est invalide."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            {mappingIndex != null && choiceOptions[mappingIndex] != null ? (
              <PortalOverlay>
                <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      Modifier les correspondances
                    </p>
                    <button
                      type="button"
                      onClick={() => setMappingIndex(null)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Fermer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <FieldInput
                      label="Libellé"
                      value={choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const next = [...choiceOptions]
                        next[mappingIndex] = value
                        void patchChoiceOptions(next)
                      }}
                    />
                    <FieldInput
                      label="Valeur"
                      value={optionValues[mappingIndex] ?? choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const nextValues = [...optionValues]
                        while (nextValues.length < choiceOptions.length) {
                          nextValues.push(choiceOptions[nextValues.length]!)
                        }
                        nextValues[mappingIndex] = value
                        void patchSettings({ optionValues: nextValues })
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMappingIndex(null)}
                    className="mt-4 w-full rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    Terminé
                  </button>
                </div>
              </PortalOverlay>
            ) : null}

            {bulkOpen ? (
              <PortalOverlay>
                <div
                  className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  <p className="text-sm font-semibold text-slate-900">Ajout en vrac</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Une option par ligne. Remplace la liste actuelle.
                  </p>
                  <textarea
                    value={bulkText}
                    onChange={(event) => setBulkText(event.target.value)}
                    rows={8}
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 caret-slate-900 outline-none placeholder:text-slate-400 focus:border-[#2563eb]"
                  />
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkOpen(false)}
                      className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = parseBulkOptions(bulkText)
                        if (next.length > 0) void patchChoiceOptions(next)
                        setBulkOpen(false)
                      }}
                      className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                    >
                      Appliquer
                    </button>
                  </div>
                </div>
              </PortalOverlay>
            ) : null}
          </>
        ) : isDropdown ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Texte d'invite"
                live
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />

              <DropdownOptionsEditor
                options={choiceOptions}
                onCommit={(next) => void patchChoiceOptions(next)}
                onOpenBulk={() => {
                  setBulkText(choiceOptions.join('\n'))
                  setBulkOpen(true)
                }}
              />

              <FieldInput
                label="Valeur par défaut"
                live
                value={settings.defaultValue ?? ''}
                hint="Libellé d’une option préselectionnée (ex. Option 1)."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Option « {OTHER_OPTION_LABEL} »
                </p>
                <ToggleSwitch
                  label={`Option ${OTHER_OPTION_LABEL}`}
                  checked={settings.allowOther === true}
                  onChange={(checked) => void patchSettings({ allowOther: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Obligatoire</p>
                <ToggleSwitch
                  label="Obligatoire"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Ordre aléatoire</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Mélange l’ordre des options pour chaque répondant."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Ordre aléatoire"
                  checked={settings.randomizeOrder === true}
                  onChange={(checked) => void patchSettings({ randomizeOrder: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Valeurs personnalisées</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Associe une valeur interne différente du libellé affiché."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Valeurs personnalisées"
                  checked={settings.customValues === true}
                  onChange={(checked) =>
                    void patchSettings({
                      customValues: checked,
                      optionValues: checked
                        ? syncOptionValues(choiceOptions, choiceOptions, optionValues)
                        : settings.optionValues,
                    })
                  }
                />
              </div>

              {settings.customValues === true ? (
                <div className="space-y-2">
                  {choiceOptions.map((option, index) => (
                    <div
                      key={`${option}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2"
                    >
                      <p className="min-w-0 truncate text-sm text-slate-800">{option}</p>
                      <button
                        type="button"
                        onClick={() => setMappingIndex(index)}
                        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-[#2563eb] hover:bg-slate-50"
                      >
                        Modifier
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si aucune option n’est sélectionnée."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            {mappingIndex != null && choiceOptions[mappingIndex] != null ? (
              <PortalOverlay>
                <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      Modifier les correspondances
                    </p>
                    <button
                      type="button"
                      onClick={() => setMappingIndex(null)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Fermer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <FieldInput
                      label="Libellé"
                      value={choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const next = [...choiceOptions]
                        next[mappingIndex] = value
                        void patchChoiceOptions(next)
                      }}
                    />
                    <FieldInput
                      label="Valeur"
                      value={optionValues[mappingIndex] ?? choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const nextValues = [...optionValues]
                        while (nextValues.length < choiceOptions.length) {
                          nextValues.push(choiceOptions[nextValues.length]!)
                        }
                        nextValues[mappingIndex] = value
                        void patchSettings({ optionValues: nextValues })
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMappingIndex(null)}
                    className="mt-4 w-full rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    Terminé
                  </button>
                </div>
              </PortalOverlay>
            ) : null}

            {bulkOpen ? (
              <PortalOverlay>
                <div
                  className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  <p className="text-sm font-semibold text-slate-900">Ajout en vrac</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Une option par ligne. Remplace la liste actuelle.
                  </p>
                  <textarea
                    value={bulkText}
                    onChange={(event) => setBulkText(event.target.value)}
                    rows={8}
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 caret-slate-900 outline-none placeholder:text-slate-400 focus:border-[#2563eb]"
                  />
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkOpen(false)}
                      className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = parseBulkOptions(bulkText)
                        if (next.length > 0) void patchChoiceOptions(next)
                        setBulkOpen(false)
                      }}
                      className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                    >
                      Appliquer
                    </button>
                  </div>
                </div>
              </PortalOverlay>
            ) : null}
          </>
        ) : isChoiceMatrix ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Peut-on en sélectionner plusieurs ?
                </p>
                <ToggleSwitch
                  label="Peut-on en sélectionner plusieurs ?"
                  checked={allowMatrixMultiple(settings)}
                  onChange={(checked) => void patchSettings({ allowMultiple: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si une ligne requise n’a pas de réponse."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isCheckboxes ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div>
                <p className="text-sm font-medium text-slate-800">Options</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Libellés d’options présélectionnées, séparés par des virgules (ex. Option 1, Option 2)."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Option « {OTHER_OPTION_LABEL} »</p>
                <ToggleSwitch
                  label={`Option ${OTHER_OPTION_LABEL}`}
                  checked={settings.allowOther === true}
                  onChange={(checked) => void patchSettings({ allowOther: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Valeurs personnalisées</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Associe une valeur technique à chaque option affichée."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Valeurs personnalisées"
                  checked={settings.customValues === true}
                  onChange={(checked) =>
                    void patchSettings({
                      customValues: checked,
                      optionValues: checked
                        ? syncOptionValues(choiceOptions, choiceOptions, optionValues)
                        : settings.optionValues,
                    })
                  }
                />
              </div>

              {settings.customValues === true ? (
                <div className="space-y-2">
                  {choiceOptions.map((option, index) => (
                    <div
                      key={`${option}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2"
                    >
                      <p className="min-w-0 truncate text-sm text-slate-800">{option}</p>
                      <button
                        type="button"
                        onClick={() => setMappingIndex(index)}
                        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-[#2563eb] hover:bg-slate-50"
                      >
                        Modifier
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Ordre aléatoire</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Mélange l’ordre des options pour chaque répondant."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Ordre aléatoire"
                  checked={settings.randomizeOrder === true}
                  onChange={(checked) => void patchSettings({ randomizeOrder: checked })}
                />
              </div>
            </SettingsAccordion>

            <SettingsAccordion
              title="Mise en page"
              open={open.layout}
              onToggle={() => toggle('layout')}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Mise en page
                </span>
                <select
                  value={optionsLayout}
                  onChange={(event) =>
                    void patchSettings({
                      optionsLayout: event.target.value as 'wrap' | 'single' | 'two',
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="wrap">Envelopper</option>
                  <option value="single">Colonne unique</option>
                  <option value="two">Deux colonnes</option>
                </select>
              </label>
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Sélections minimales"
                type="number"
                hint="Nombre minimum d’options à sélectionner."
                value={settings.minSelections != null ? String(settings.minSelections) : ''}
                onChange={(value) =>
                  void patchSettings({
                    minSelections: value === '' ? null : Math.max(0, Number(value) || 0),
                  })
                }
              />
              <FieldInput
                label="Sélections maximales"
                type="number"
                hint="Nombre maximum d’options sélectionnables."
                value={settings.maxSelections != null ? String(settings.maxSelections) : ''}
                onChange={(value) =>
                  void patchSettings({
                    maxSelections: value === '' ? null : Math.max(1, Number(value) || 1),
                  })
                }
              />
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si le nombre de sélections est invalide."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            {mappingIndex != null && choiceOptions[mappingIndex] != null ? (
              <PortalOverlay>
                <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      Modifier les correspondances
                    </p>
                    <button
                      type="button"
                      onClick={() => setMappingIndex(null)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Fermer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <FieldInput
                      label="Libellé"
                      value={choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const next = [...choiceOptions]
                        next[mappingIndex] = value
                        void patchChoiceOptions(next)
                      }}
                    />
                    <FieldInput
                      label="Valeur"
                      value={optionValues[mappingIndex] ?? choiceOptions[mappingIndex] ?? ''}
                      onChange={(value) => {
                        const next = [...optionValues]
                        while (next.length < choiceOptions.length) {
                          next.push(choiceOptions[next.length] ?? '')
                        }
                        next[mappingIndex] = value
                        void patchSettings({ optionValues: next })
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMappingIndex(null)}
                    className="mt-4 w-full rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    Terminé
                  </button>
                </div>
              </PortalOverlay>
            ) : null}
          </>
        ) : isMultipleChoice ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                value={settings.caption ?? ''}
                live
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div>
                <p className="mb-1.5 text-sm font-medium text-slate-800">Style</p>
                <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    aria-pressed={choiceStyle === 'bubble'}
                    onClick={() => void patchSettings({ choiceStyle: 'bubble' })}
                    className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition ${
                      choiceStyle === 'bubble'
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Bulle
                  </button>
                  <button
                    type="button"
                    aria-pressed={choiceStyle === 'standard'}
                    onClick={() => void patchSettings({ choiceStyle: 'standard' })}
                    className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition ${
                      choiceStyle === 'standard'
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Standard
                  </button>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-800">Options</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Libellé d’une option présélectionnée (ex. Option 1)."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Option « {OTHER_OPTION_LABEL} »</p>
                <ToggleSwitch
                  label={`Option ${OTHER_OPTION_LABEL}`}
                  checked={settings.allowOther === true}
                  onChange={(checked) => void patchSettings({ allowOther: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Ordre aléatoire</p>
                <ToggleSwitch
                  label="Ordre aléatoire"
                  checked={settings.randomizeOrder === true}
                  onChange={(checked) => void patchSettings({ randomizeOrder: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Valeurs personnalisées</p>
                <ToggleSwitch
                  label="Valeurs personnalisées"
                  checked={settings.customValues === true}
                  onChange={(checked) =>
                    void patchSettings({
                      customValues: checked,
                      optionValues: checked
                        ? syncOptionValues(choiceOptions, choiceOptions, optionValues)
                        : settings.optionValues,
                    })
                  }
                />
              </div>

              {settings.customValues === true ? (
                <div className="space-y-2">
                  {choiceOptions.map((option, index) => (
                    <div
                      key={`${option}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2"
                    >
                      <p className="min-w-0 truncate text-sm text-slate-800">{option}</p>
                      <button
                        type="button"
                        onClick={() => setMappingIndex(index)}
                        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-[#2563eb] hover:bg-slate-50"
                      >
                        Modifier
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </SettingsAccordion>

            <SettingsAccordion
              title="Mise en page"
              open={open.layout}
              onToggle={() => toggle('layout')}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Mise en page
                </span>
                <select
                  value={optionsLayout}
                  onChange={(event) =>
                    void patchSettings({
                      optionsLayout: event.target.value as 'wrap' | 'single' | 'two',
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="wrap">Envelopper</option>
                  <option value="single">Colonne unique</option>
                  <option value="two">Deux colonnes</option>
                </select>
              </label>
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si aucune option n’est sélectionnée."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            {mappingIndex != null && choiceOptions[mappingIndex] != null ? (
              <PortalOverlay>
                <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      Modifier les correspondances
                    </p>
                    <button
                      type="button"
                      onClick={() => setMappingIndex(null)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Fermer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <FieldInput
                      label="Libellé"
                      value={choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const next = [...choiceOptions]
                        next[mappingIndex] = value
                        void patchChoiceOptions(next)
                      }}
                    />
                    <FieldInput
                      label="Valeur"
                      value={optionValues[mappingIndex] ?? choiceOptions[mappingIndex]!}
                      onChange={(value) => {
                        const nextValues = [...optionValues]
                        while (nextValues.length < choiceOptions.length) {
                          nextValues.push(choiceOptions[nextValues.length]!)
                        }
                        nextValues[mappingIndex] = value
                        void patchSettings({ optionValues: nextValues })
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMappingIndex(null)}
                    className="mt-4 w-full rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    Terminé
                  </button>
                </div>
              </PortalOverlay>
            ) : null}
          </>
        ) : isDateTime ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Ex. 2025-01-05T17:00 ou 2025-01-05 5:00 PM."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <FieldInput
                label="Pas (minutes)"
                type="number"
                value={String(resolveTimeStepMinutes(settings))}
                onChange={(value) =>
                  void patchSettings({
                    timeStepMinutes:
                      value === '' ? 15 : Math.max(1, Math.min(60, Number(value) || 15)),
                  })
                }
              />
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Format"
              open={open.format}
              onToggle={() => toggle('format')}
            >
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">Format de date</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">Coutume</span>
                    <ToggleSwitch
                      label="Coutume"
                      checked={isCustomDateFormat(settings)}
                      onChange={(checked) =>
                        void patchSettings({
                          dateFormatCustom: checked,
                          dateFormat: checked ? 'custom' : 'MM/DD/YYYY',
                        })
                      }
                    />
                  </div>
                </div>
                {isCustomDateFormat(settings) ? (
                  <FieldInput
                    label="Format personnalisé"
                    value={settings.customDateFormat ?? ''}
                    onChange={(value) => void patchSettings({ customDateFormat: value })}
                  />
                ) : (
                  <select
                    value={
                      resolveDateFormat(settings) === 'custom'
                        ? 'MM/DD/YYYY'
                        : resolveDateFormat(settings)
                    }
                    onChange={(event) =>
                      void patchSettings({
                        dateFormat: event.target.value as
                          | 'MM/DD/YYYY'
                          | 'DD/MM/YYYY'
                          | 'YYYY-MM-DD'
                          | 'YYYY/MM/DD'
                          | 'DD.MM.YYYY'
                          | 'MMM D, YYYY'
                          | 'MMMM D, YYYY',
                        dateFormatCustom: false,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                  >
                    {DATETIME_DATE_FORMAT_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Premier jour de la semaine
                </span>
                <select
                  value={resolveFirstDayOfWeek(settings)}
                  onChange={(event) =>
                    void patchSettings({
                      firstDayOfWeek: event.target.value as
                        | 'sunday'
                        | 'monday'
                        | 'tuesday'
                        | 'wednesday'
                        | 'thursday'
                        | 'friday'
                        | 'saturday',
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  {WEEK_START_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">Format de l'heure</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">Coutume</span>
                    <ToggleSwitch
                      label="Coutume"
                      checked={isCustomTimeFormat(settings)}
                      onChange={(checked) =>
                        void patchSettings({
                          timeFormatCustom: checked,
                          timeFormat: checked ? 'custom' : 'h:mm A',
                        })
                      }
                    />
                  </div>
                </div>
                {isCustomTimeFormat(settings) ? (
                  <FieldInput
                    label="Format d'heure personnalisé"
                    value={settings.customTimeFormat ?? ''}
                    onChange={(value) => void patchSettings({ customTimeFormat: value })}
                  />
                ) : (
                  <select
                    value={
                      resolveTimeFormat(settings) === 'custom'
                        ? 'h:mm A'
                        : resolveTimeFormat(settings)
                    }
                    onChange={(event) =>
                      void patchSettings({
                        timeFormat: event.target.value as 'h:mm A' | 'HH:mm',
                        timeFormatCustom: false,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                  >
                    {TIME_FORMAT_OPTIONS.filter((item) => item.value !== 'custom').map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </SettingsAccordion>

            <SettingsAccordion
              title="Gamme"
              open={open.range}
              onToggle={() => toggle('range')}
            >
              <FieldInput
                label="Date minimale"
                value={settings.minDate ?? ''}
                onChange={(value) => void patchSettings({ minDate: value })}
              />
              <FieldInput
                label="Date maximale"
                value={settings.maxDate ?? ''}
                onChange={(value) => void patchSettings({ maxDate: value })}
              />
              <FieldInput
                label="Temps minimum"
                value={settings.minTime ?? ''}
                hint="Ex. 15:00 ou 3pm."
                onChange={(value) => void patchSettings({ minTime: value })}
              />
              <FieldInput
                label="Durée maximale"
                value={settings.maxTime ?? ''}
                hint="Heure maximale autorisée (ex. 15:00 ou 3pm)."
                onChange={(value) => void patchSettings({ maxTime: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={settings.validationPattern ?? 'none'}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="regex">Expressions régulières</option>
                  <option value="condition">Condition</option>
                </select>
              </label>
              {(settings.validationPattern ?? 'none') === 'regex' ? (
                <FieldInput
                  label="Expression régulière"
                  value={settings.validationRegex ?? ''}
                  onChange={(value) => void patchSettings({ validationRegex: value })}
                />
              ) : null}
              {(settings.validationPattern ?? 'none') === 'condition' ? (
                <ComingSoonConditionBlock />
              ) : null}
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la date/heure est invalide ou hors plage."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isTime ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Espace réservé"
                live
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />
              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Ex. 5:00 PM ou 17:00."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />
              <FieldInput
                label="Pas (minutes)"
                type="number"
                value={String(resolveTimeStepMinutes(settings))}
                onChange={(value) =>
                  void patchSettings({
                    timeStepMinutes:
                      value === '' ? 15 : Math.max(1, Math.min(60, Number(value) || 15)),
                  })
                }
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Format"
              open={open.format}
              onToggle={() => toggle('format')}
            >
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">Format de l'heure</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">Coutume</span>
                    <ToggleSwitch
                      label="Coutume"
                      checked={isCustomTimeFormat(settings)}
                      onChange={(checked) =>
                        void patchSettings({
                          timeFormatCustom: checked,
                          timeFormat: checked ? 'custom' : 'h:mm A',
                        })
                      }
                    />
                  </div>
                </div>
                {isCustomTimeFormat(settings) ? (
                  <FieldInput
                    label="Format d'heure personnalisé"
                    value={settings.customTimeFormat ?? ''}
                    onChange={(value) => void patchSettings({ customTimeFormat: value })}
                  />
                ) : (
                  <select
                    value={
                      resolveTimeFormat(settings) === 'custom'
                        ? 'h:mm A'
                        : resolveTimeFormat(settings)
                    }
                    onChange={(event) =>
                      void patchSettings({
                        timeFormat: event.target.value as 'h:mm A' | 'HH:mm',
                        timeFormatCustom: false,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                  >
                    {TIME_FORMAT_OPTIONS.filter((item) => item.value !== 'custom').map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </SettingsAccordion>

            <SettingsAccordion
              title="Gamme"
              open={open.range}
              onToggle={() => toggle('range')}
            >
              <FieldInput
                label="Temps minimum"
                value={settings.minTime ?? ''}
                placeholder="3pm or 15:00:00"
                onChange={(value) => void patchSettings({ minTime: value })}
              />
              <FieldInput
                label="Durée maximale"
                value={settings.maxTime ?? ''}
                placeholder="3pm or 15:00:00"
                onChange={(value) => void patchSettings({ maxTime: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={settings.validationPattern ?? 'none'}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="regex">Expressions régulières</option>
                  <option value="condition">Condition</option>
                </select>
              </label>
              {(settings.validationPattern ?? 'none') === 'regex' ? (
                <FieldInput
                  label="Expression régulière"
                  value={settings.validationRegex ?? ''}
                  onChange={(value) => void patchSettings({ validationRegex: value })}
                />
              ) : null}
              {(settings.validationPattern ?? 'none') === 'condition' ? (
                <ComingSoonConditionBlock />
              ) : null}
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si l'heure est invalide ou hors plage."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isDateRange ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Espaces réservés"
              open={open.placeholders}
              onToggle={() => toggle('placeholders')}
            >
              <FieldInput
                label="Espace réservé au début"
                live
                value={settings.startPlaceholder ?? ''}
                placeholder="Date de début"
                onChange={(value) => void patchSettings({ startPlaceholder: value })}
              />
              <FieldInput
                label="Espace réservé de fin"
                live
                value={settings.endPlaceholder ?? ''}
                placeholder="Date de fin"
                onChange={(value) => void patchSettings({ endPlaceholder: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Valeurs par défaut"
              open={open.defaults}
              onToggle={() => toggle('defaults')}
            >
              <FieldInput
                label="Date de début par défaut"
                type="date"
                value={settings.defaultStartDate ?? ''}
                onChange={(value) => void patchSettings({ defaultStartDate: value })}
              />
              <FieldInput
                label="Date de fin par défaut"
                type="date"
                value={settings.defaultEndDate ?? ''}
                onChange={(value) => void patchSettings({ defaultEndDate: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Format"
              open={open.format}
              onToggle={() => toggle('format')}
            >
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">Format de date</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">Coutume</span>
                    <ToggleSwitch
                      label="Coutume"
                      checked={isCustomDateFormat(settings)}
                      onChange={(checked) =>
                        void patchSettings({
                          dateFormatCustom: checked,
                          dateFormat: checked ? 'custom' : 'MM/DD/YYYY',
                        })
                      }
                    />
                  </div>
                </div>
                {isCustomDateFormat(settings) ? (
                  <FieldInput
                    label="Format personnalisé"
                    value={settings.customDateFormat ?? ''}
                    onChange={(value) => void patchSettings({ customDateFormat: value })}
                  />
                ) : (
                  <select
                    value={
                      resolveDateFormat(settings) === 'custom'
                        ? 'MM/DD/YYYY'
                        : resolveDateFormat(settings)
                    }
                    onChange={(event) =>
                      void patchSettings({
                        dateFormat: event.target.value as
                          | 'MM/DD/YYYY'
                          | 'DD/MM/YYYY'
                          | 'YYYY-MM-DD'
                          | 'YYYY/MM/DD'
                          | 'DD.MM.YYYY'
                          | 'MMM D, YYYY'
                          | 'MMMM D, YYYY',
                        dateFormatCustom: false,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                  >
                    {DATETIME_DATE_FORMAT_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Premier jour de la semaine
                </span>
                <select
                  value={resolveFirstDayOfWeek(settings)}
                  onChange={(event) =>
                    void patchSettings({
                      firstDayOfWeek: event.target.value as
                        | 'sunday'
                        | 'monday'
                        | 'tuesday'
                        | 'wednesday'
                        | 'thursday'
                        | 'friday'
                        | 'saturday',
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  {WEEK_START_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </SettingsAccordion>

            <SettingsAccordion
              title="Gamme"
              open={open.range}
              onToggle={() => toggle('range')}
            >
              <FieldInput
                label="Date minimale"
                type="date"
                value={settings.minDate ?? ''}
                onChange={(value) => void patchSettings({ minDate: value })}
              />
              <FieldInput
                label="Date maximale"
                type="date"
                value={settings.maxDate ?? ''}
                onChange={(value) => void patchSettings({ maxDate: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la période est invalide ou hors plage."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={settings.validationPattern ?? 'none'}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="condition">Condition</option>
                </select>
              </label>
              {(settings.validationPattern ?? 'none') === 'condition' ? (
                <ComingSoonConditionBlock />
              ) : null}
            </SettingsAccordion>
          </>
        ) : isDate ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Espace réservé"
                live
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />
              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Date ISO AAAA-MM-JJ (ex. 2025-01-05)."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Format"
              open={open.format}
              onToggle={() => toggle('format')}
            >
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">Format de date</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">Coutume</span>
                    <ToggleSwitch
                      label="Coutume"
                      checked={isCustomDateFormat(settings)}
                      onChange={(checked) =>
                        void patchSettings({
                          dateFormatCustom: checked,
                          dateFormat: checked ? 'custom' : 'MM/DD/YYYY',
                        })
                      }
                    />
                  </div>
                </div>
                {isCustomDateFormat(settings) ? (
                  <FieldInput
                    label="Format personnalisé"
                    value={settings.customDateFormat ?? ''}
                    onChange={(value) => void patchSettings({ customDateFormat: value })}
                  />
                ) : (
                  <select
                    value={resolveDateFormat(settings) === 'custom' ? 'MM/DD/YYYY' : resolveDateFormat(settings)}
                    onChange={(event) =>
                      void patchSettings({
                        dateFormat: event.target.value as 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD',
                        dateFormatCustom: false,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                  >
                    {DATE_FORMAT_OPTIONS.filter((item) => item.value !== 'custom').map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Premier jour de la semaine
                </span>
                <select
                  value={resolveFirstDayOfWeek(settings)}
                  onChange={(event) =>
                    void patchSettings({
                      firstDayOfWeek: event.target.value as
                        | 'sunday'
                        | 'monday'
                        | 'tuesday'
                        | 'wednesday'
                        | 'thursday'
                        | 'friday'
                        | 'saturday',
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  {WEEK_START_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </SettingsAccordion>

            <SettingsAccordion
              title="Gamme"
              open={open.range}
              onToggle={() => toggle('range')}
            >
              <FieldInput
                label="Date minimale"
                value={settings.minDate ?? ''}
                onChange={(value) => void patchSettings({ minDate: value })}
              />
              <FieldInput
                label="Date maximale"
                value={settings.maxDate ?? ''}
                onChange={(value) => void patchSettings({ maxDate: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={settings.validationPattern ?? 'none'}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="regex">Expressions régulières</option>
                  <option value="condition">Condition</option>
                </select>
              </label>
              {(settings.validationPattern ?? 'none') === 'regex' ? (
                <FieldInput
                  label="Expression régulière"
                  value={settings.validationRegex ?? ''}
                  onChange={(value) => void patchSettings({ validationRegex: value })}
                />
              ) : null}
              {(settings.validationPattern ?? 'none') === 'condition' ? (
                <ComingSoonConditionBlock />
              ) : null}
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la date est invalide ou hors plage."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isRichText ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="HTML ou texte prérempli dans l’éditeur enrichi."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={validationPattern}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="condition">Condition</option>
                </select>
              </label>
              {validationPattern === 'condition' ? (
                <ValidationConditionField
                  logic={settings.validationLogic}
                  excludeFieldId={question.id_question}
                  onChange={(next) => void patchSettings({ validationLogic: next })}
                />
              ) : null}
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la validation échoue."
                excludeFieldId={question.id_question}
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isLongAnswer ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Espace réservé"
                live
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />
              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Valeur préremplie quand le répondant ouvre le formulaire."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />
              <FieldInput
                label="Rangées"
                type="number"
                value={String(resolveTextareaRows(settings))}
                onChange={(value) =>
                  void patchSettings({
                    rows:
                      value === ''
                        ? 4
                        : Math.max(1, Math.min(30, Number(value) || 4)),
                  })
                }
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Longueur minimale"
                withReference
                excludeFieldId={question.id_question}
                value={settings.minLength != null ? String(settings.minLength) : ''}
                onChange={(value) =>
                  void patchSettings({
                    minLength: parseLengthSetting(value),
                  })
                }
              />
              <FieldInput
                label="Longueur maximale"
                withReference
                excludeFieldId={question.id_question}
                value={settings.maxLength != null ? String(settings.maxLength) : ''}
                onChange={(value) =>
                  void patchSettings({
                    maxLength: parseLengthSetting(value),
                  })
                }
              />

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={validationPattern}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="regex">Expressions régulières</option>
                  <option value="condition">Condition</option>
                </select>
              </label>

              {validationPattern === 'regex' ? (
                <FieldInput
                  label="Expression régulière"
                  excludeFieldId={question.id_question}
                  value={settings.validationRegex ?? ''}
                  onChange={(value) => void patchSettings({ validationRegex: value })}
                />
              ) : null}

              {validationPattern === 'condition' ? (
                <ValidationConditionField
                  logic={settings.validationLogic}
                  excludeFieldId={question.id_question}
                  onChange={(next) => void patchSettings({ validationLogic: next })}
                />
              ) : null}

              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la validation échoue."
                excludeFieldId={question.id_question}
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isNumber ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Espace réservé"
                live
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />
              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Valeur numérique préremplie quand le répondant ouvre le formulaire."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={validationPattern}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="regex">Expressions régulières</option>
                  <option value="condition">Condition</option>
                </select>
              </label>

              {validationPattern === 'regex' ? (
                <FieldInput
                  label="Expression régulière"
                  value={settings.validationRegex ?? ''}
                  onChange={(value) => void patchSettings({ validationRegex: value })}
                />
              ) : null}

              {validationPattern === 'condition' ? (
                <ComingSoonConditionBlock />
              ) : null}

              <FieldInput
                label="Message d'erreur"
                hint="Affiché si la valeur numérique est invalide."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isCurrency ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Espace réservé"
                live
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />
              <FieldInput
                label="Code de devise"
                value={resolveCurrencyCode(settings)}
                hint="Code ISO à 3 lettres (ex. USD, EUR, INR)."
                onChange={(value) =>
                  void patchSettings({ currencyCode: value.trim().toUpperCase() || 'USD' })
                }
              />
              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Montant prérempli (ex. 45 ou 45.00)."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Convertir la devise</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche une estimation convertie sous le champ (taux approximatifs)."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Convertir la devise"
                  checked={resolveConvertCurrency(settings)}
                  onChange={(checked) => void patchSettings({ convertCurrency: checked })}
                />
              </div>

              {resolveConvertCurrency(settings) ? (
                <FieldInput
                  label="Devise à convertir en"
                  value={resolveConvertToCurrency(settings)}
                  hint="Code ISO de la devise cible (ex. EUR, INR)."
                  onChange={(value) =>
                    void patchSettings({
                      convertToCurrency: value.trim().toUpperCase() || 'EUR',
                    })
                  }
                />
              ) : null}

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Format"
              open={open.format}
              onToggle={() => toggle('format')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Format de devise</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Applique un format d’affichage régional au montant."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Format de devise"
                  checked={resolveCurrencyFormatEnabled(settings)}
                  onChange={(checked) =>
                    void patchSettings({ currencyFormatEnabled: checked })
                  }
                />
              </div>

              {resolveCurrencyFormatEnabled(settings) ? (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-800">Format</span>
                  <select
                    value={resolveCurrencyFormat(settings)}
                    onChange={(event) =>
                      void patchSettings({
                        currencyFormat: event.target.value as 'us' | 'europe' | 'canada',
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                  >
                    {CURRENCY_FORMAT_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={validationPattern}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="regex">Expressions régulières</option>
                  <option value="condition">Condition</option>
                </select>
              </label>

              {validationPattern === 'regex' ? (
                <FieldInput
                  label="Expressions régulières"
                  value={settings.validationRegex ?? ''}
                  onChange={(value) => void patchSettings({ validationRegex: value })}
                />
              ) : null}

              {validationPattern === 'condition' ? (
                <ComingSoonConditionBlock />
              ) : null}

              <FieldInput
                label="Message d'erreur"
                hint="Affiché si le montant est invalide."
                value={settings.errorMessage ?? ''}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isColor ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si aucune couleur valide n’est choisie."
                value={settings.errorMessage ?? ''}
                placeholder="Veuillez choisir une couleur valide."
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isSectionCollapse ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <FieldInput
                label="Étiquette"
                live
                value={question.texte_question}
                onChange={(value) => void patchBasic({ label: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Couleur</p>
                <label className="relative inline-flex h-8 w-10 cursor-pointer overflow-hidden rounded-md border border-slate-200 shadow-sm">
                  <span
                    className="absolute inset-0"
                    style={{ backgroundColor: resolveSectionColor(settings) }}
                    aria-hidden
                  />
                  <input
                    type="color"
                    value={resolveSectionColor(settings)}
                    onChange={(event) =>
                      void patchSettings({ sectionColor: event.target.value })
                    }
                    className="absolute inset-0 cursor-pointer opacity-0"
                    aria-label="Couleur"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Est pliable</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Permet au répondant de replier ou déplier les champs sous cette section."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Est pliable"
                  checked={resolveSectionCollapsible(settings)}
                  onChange={(checked) => void patchSettings({ isCollapsible: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />
          </>
        ) : isPhone ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label="Texte d'invite"
                live
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />
              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                hint="Numéro prérempli quand le répondant ouvre le formulaire."
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Pays par défaut</p>
                <ToggleSwitch
                  label="Pays par défaut"
                  checked={resolvePhoneDefaultCountryEnabled(settings)}
                  onChange={(checked) =>
                    void patchSettings({ phoneDefaultCountryEnabled: checked })
                  }
                />
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Pays par défaut
                </span>
                <select
                  value={resolvePhoneCountry(settings)}
                  onChange={(event) =>
                    void patchSettings({ phoneCountry: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  {PHONE_COUNTRIES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.flag} {item.code} ({item.dial}) — {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Obligatoire</p>
                <ToggleSwitch
                  label="Obligatoire"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Masquer la sélection du pays
                </p>
                <ToggleSwitch
                  label="Masquer la sélection du pays"
                  checked={resolveHideCountrySelection(settings)}
                  onChange={(checked) =>
                    void patchSettings({ hideCountrySelection: checked })
                  }
                />
              </div>
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Longueur minimale"
                withReference
                excludeFieldId={question.id_question}
                value={settings.minLength != null ? String(settings.minLength) : ''}
                onChange={(value) =>
                  void patchSettings({
                    minLength: parseLengthSetting(value),
                  })
                }
              />
              <FieldInput
                label="Longueur maximale"
                withReference
                excludeFieldId={question.id_question}
                value={settings.maxLength != null ? String(settings.maxLength) : ''}
                onChange={(value) =>
                  void patchSettings({
                    maxLength: parseLengthSetting(value),
                  })
                }
              />

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={validationPattern}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="regex">Regex</option>
                  <option value="condition">Condition</option>
                </select>
              </label>

              {validationPattern === 'regex' ? (
                <FieldInput
                  label="Expression régulière (Regex)"
                  hint="Expression régulière utilisée pour valider le numéro."
                  value={settings.validationRegex ?? ''}
                  placeholder="^[0-9+()\\-\\s]*$"
                  onChange={(value) => void patchSettings({ validationRegex: value })}
                />
              ) : null}

              {validationPattern === 'condition' ? (
                <ComingSoonConditionBlock />
              ) : null}

              <FieldInput
                label="Message d'erreur"
                hint="Affiché si le numéro est invalide."
                value={settings.errorMessage ?? ''}
                placeholder="Veuillez saisir un numéro de téléphone valide."
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Vérification SMS"
              open={open.verification}
              onToggle={() => toggle('verification')}
              badge={<ComingSoonBadge />}
            >
              <p className="text-xs text-slate-500">
                Vérification SMS bientôt disponible.
              </p>
              <button
                type="button"
                disabled
                title="Bientôt disponible"
                className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-500 opacity-70"
              >
                <Lock size={14} strokeWidth={2} aria-hidden />
                Configurer la vérification
              </button>
            </SettingsAccordion>
          </>
        ) : isTable ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <TableBasicSettings
                settings={settings}
                required={Boolean(question.required)}
                addColumnSignal={tableAddColumnSignal}
                onPatchSettings={(partial) => void patchSettings(partial)}
                onPatchRequired={(next) => void patchBasic({ required: next })}
              />
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <TableValidationSettings
                settings={settings}
                onPatchSettings={(partial) => void patchSettings(partial)}
              />
            </SettingsAccordion>
          </>
        ) : isSubform ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <SubformBasicSettings
                settings={settings}
                workspaceId={workspaceId}
                currentFormId={currentFormId}
                required={Boolean(question.required)}
                onPatchSettings={(partial) => void patchSettings(partial)}
                onPatchRequired={(next) => void patchBasic({ required: next })}
              />
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Apparence"
              open={open.appearance}
              onToggle={() => toggle('appearance')}
            >
              <SubformAppearanceSettings
                settings={settings}
                onPatchSettings={(partial) => void patchSettings(partial)}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <SubformValidationSettings
                settings={settings}
                onPatchSettings={(partial) => void patchSettings(partial)}
              />
            </SettingsAccordion>
          </>
        ) : isSubmissionPicker ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <SubmissionPickerBasicSettings
                settings={settings}
                workspaceId={workspaceId}
                currentFormId={currentFormId}
                required={Boolean(question.required)}
                onPatchSettings={(partial) => void patchSettings(partial)}
                onPatchRequired={(next) => void patchBasic({ required: next })}
              />
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Affichage des boutons"
              open={open.buttons}
              onToggle={() => toggle('buttons')}
            >
              <SubmissionPickerButtonsSettings
                settings={settings}
                onPatchSettings={(partial) => void patchSettings(partial)}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <SubmissionPickerValidationSettings
                settings={settings}
                onPatchSettings={(partial) => void patchSettings(partial)}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Créer des entrées"
              open={open.createEntries}
              onToggle={() => toggle('createEntries')}
              badge={<ComingSoonBadge />}
            >
              <SubmissionPickerCreateSettings
                settings={settings}
                onPatchSettings={(partial) => void patchSettings(partial)}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <SubmissionPickerAdvancedSettings
                settings={settings}
                workspaceId={workspaceId}
                onPatchSettings={(partial) => void patchSettings(partial)}
              />
            </SettingsAccordion>
          </>
        ) : isOpinion ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <FieldInput
                label="Valeur par défaut"
                type="number"
                hint="Note présélectionnée sur l’échelle."
                value={settings.defaultValue ?? ''}
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <FieldInput
                label="Échelle de départ"
                type="number"
                value={String(resolveScaleStart(settings))}
                onChange={(value) =>
                  void patchSettings({
                    scaleStart:
                      value === ''
                        ? DEFAULT_SCALE_START
                        : Math.round(Number(value) || DEFAULT_SCALE_START),
                  })
                }
              />

              <FieldInput
                label="Extrémité de l'échelle"
                type="number"
                value={String(resolveScaleEnd(settings))}
                onChange={(value) =>
                  void patchSettings({
                    scaleEnd:
                      value === ''
                        ? DEFAULT_SCALE_END
                        : Math.round(Number(value) || DEFAULT_SCALE_END),
                  })
                }
              />

              <FieldInput
                label="Étiquette gauche"
                live
                value={resolveScaleLeftLabel(settings)}
                onChange={(value) => void patchSettings({ scaleLeftLabel: value })}
              />

              <FieldInput
                label="Étiquette droite"
                live
                value={resolveScaleRightLabel(settings)}
                onChange={(value) => void patchSettings({ scaleRightLabel: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si aucune note n’est choisie."
                value={settings.errorMessage ?? ''}
                placeholder="Veuillez choisir une note."
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isSlider ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <FieldInput
                label="Valeur par défaut"
                type="number"
                value={settings.defaultValue ?? ''}
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <FieldInput
                label="Minimum"
                type="number"
                value={String(resolveSliderMin(settings))}
                onChange={(value) =>
                  void patchSettings({
                    sliderMin:
                      value === '' ? DEFAULT_SLIDER_MIN : Number(value),
                  })
                }
              />

              <FieldInput
                label="Maximum"
                type="number"
                value={String(resolveSliderMax(settings))}
                onChange={(value) =>
                  void patchSettings({
                    sliderMax:
                      value === '' ? DEFAULT_SLIDER_MAX : Number(value),
                  })
                }
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Afficher la valeur actuelle
                </p>
                <ToggleSwitch
                  label="Afficher la valeur actuelle"
                  checked={showSliderCurrentValue(settings)}
                  onChange={(checked) =>
                    void patchSettings({ showCurrentValue: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Afficher la valeur en pourcentage
                </p>
                <ToggleSwitch
                  label="Afficher la valeur en pourcentage"
                  checked={showSliderAsPercentage(settings)}
                  onChange={(checked) =>
                    void patchSettings({ showAsPercentage: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <FieldInput
                label="Taille du pas"
                type="number"
                value={String(resolveSliderStep(settings))}
                onChange={(value) =>
                  void patchSettings({
                    sliderStep:
                      value === ''
                        ? DEFAULT_SLIDER_STEP
                        : Math.max(0.01, Number(value) || DEFAULT_SLIDER_STEP),
                  })
                }
              />
              <FieldInput
                label="Étiquette gauche"
                live
                value={resolveSliderLeftLabel(settings)}
                onChange={(value) => void patchSettings({ sliderLeftLabel: value })}
              />
              <FieldInput
                label="Étiquette droite"
                live
                value={resolveSliderRightLabel(settings)}
                onChange={(value) => void patchSettings({ sliderRightLabel: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si aucune valeur n’est choisie."
                value={settings.errorMessage ?? ''}
                placeholder="Veuillez choisir une valeur."
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isRating ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <FieldInput
                label="Valeur par défaut"
                type="number"
                hint="Note initiale affichée (ex. 3 ou 2.5 si demi-étoiles)."
                value={settings.defaultValue ?? ''}
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <FieldInput
                label="Nombre d'étoiles"
                type="number"
                value={String(resolveStarCount(settings))}
                onChange={(value) =>
                  void patchSettings({
                    starCount:
                      value === ''
                        ? DEFAULT_STAR_COUNT
                        : Math.min(10, Math.max(1, Number(value) || DEFAULT_STAR_COUNT)),
                  })
                }
              />

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Couleur des étoiles
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={resolveStarColor(settings)}
                    onChange={(event) =>
                      void patchSettings({ starColor: event.target.value })
                    }
                    className="h-9 w-12 cursor-pointer rounded-md border border-slate-200 bg-white p-1"
                    aria-label="Couleur des étoiles"
                  />
                  <input
                    type="text"
                    value={resolveStarColor(settings)}
                    onChange={(event) =>
                      void patchSettings({
                        starColor: event.target.value || DEFAULT_STAR_COLOR,
                      })
                    }
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                  />
                </div>
              </label>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Modifiable</p>
                <ToggleSwitch
                  label="Modifiable"
                  checked={isRatingEditable(settings)}
                  onChange={(checked) => void patchSettings({ ratingEditable: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Autoriser les demi-étoiles
                </p>
                <ToggleSwitch
                  label="Autoriser les demi-étoiles"
                  checked={allowHalfStars(settings)}
                  onChange={(checked) => void patchSettings({ allowHalfStars: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si aucune note n’est choisie."
                value={settings.errorMessage ?? ''}
                placeholder="Veuillez choisir une note."
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isRanking ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <div>
                <p className="text-sm font-medium text-slate-800">Options</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Ordre aléatoire</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Mélange l’ordre des options pour chaque répondant."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Ordre aléatoire"
                  checked={settings.randomizeOrder === true}
                  onChange={(checked) => void patchSettings({ randomizeOrder: checked })}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <p className="text-sm font-medium text-slate-800">Options dynamiques</p>
                    <span
                      className="inline-flex text-slate-400"
                      title="Alimente les options depuis une autre réponse (ex. cases à cocher) ou un paramètre URL."
                    >
                      <CircleHelp size={14} strokeWidth={2} aria-hidden />
                    </span>
                  </div>
                  <ToggleSwitch
                    label="Options dynamiques"
                    checked={dynamicOptionsEnabled}
                    onChange={(checked) => {
                      void patchSettings({
                        dynamicOptions: checked,
                        dynamicOptionsSource: checked
                          ? settings.dynamicOptionsSource ?? null
                          : null,
                      })
                      if (!checked) setDynamicOptionsPickerOpen(false)
                    }}
                  />
                </div>

                {dynamicOptionsEnabled ? (
                  <div className="space-y-1.5">
                    <button
                      ref={dynamicOptionsAnchorRef}
                      type="button"
                      onClick={() => setDynamicOptionsPickerOpen((current) => !current)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-sm outline-none hover:border-slate-300 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
                    >
                      <span
                        className={
                          dynamicOptionsSourceLabel
                            ? 'truncate font-medium text-slate-800'
                            : 'truncate text-slate-400'
                        }
                      >
                        {dynamicOptionsSourceLabel ?? 'Choisissez les options'}
                      </span>
                      <ChevronDown size={16} className="shrink-0 text-slate-400" aria-hidden />
                    </button>
                    <p className="text-xs text-slate-500">
                      Source = réponses d’un champ (cases à cocher, choix multiple…) ou paramètre URL.
                    </p>
                    <LogicReferencePicker
                      open={dynamicOptionsPickerOpen}
                      onClose={() => setDynamicOptionsPickerOpen(false)}
                      onSelect={(item) => {
                        void patchSettings({
                          dynamicOptions: true,
                          dynamicOptionsSource: item.insertText,
                        })
                        setDynamicOptionsPickerOpen(false)
                      }}
                      questions={questions}
                      pages={form.pages}
                      calculations={form.calculations ?? []}
                      excludeFieldId={question.id_question}
                      anchorRef={dynamicOptionsAnchorRef}
                    />
                  </div>
                ) : null}
              </div>
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si le classement est incomplet."
                value={settings.errorMessage ?? ''}
                placeholder={DEFAULT_RANKING_ERROR}
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isSignature ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <FieldInput
                label="En-tête contextuel de la signature"
                live
                value={resolveSignatureHeader(settings)}
                placeholder={DEFAULT_SIGNATURE_HEADER}
                onChange={(value) => void patchSettings({ signatureHeader: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Afficher"
              open={open.layout}
              onToggle={() => toggle('layout')}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Afficher l&apos;option de téléchargement
                </p>
                <ToggleSwitch
                  label="Afficher l'option de téléchargement"
                  checked={resolveShowSignatureUpload(settings)}
                  onChange={(checked) =>
                    void patchSettings({ showSignatureUpload: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Afficher l&apos;option de type
                </p>
                <ToggleSwitch
                  label="Afficher l'option de type"
                  checked={resolveShowSignatureType(settings)}
                  onChange={(checked) =>
                    void patchSettings({ showSignatureType: checked })
                  }
                />
              </div>
            </SettingsAccordion>

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si aucune signature n’est fournie."
                value={settings.errorMessage ?? ''}
                placeholder="Veuillez fournir une signature."
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : isFile ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Étiquette</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />

              <FieldInput
                label="Valeur par défaut"
                value={settings.defaultValue ?? ''}
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />
              <div className="rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-xs leading-relaxed text-[#1e40af]">
                Remarque : La valeur par défaut doit être une liste d&apos;URL et de noms de
                fichiers pouvant être extraite d&apos;une intégration tierce.
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">Requis</p>
                <ToggleSwitch
                  label="Requis"
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              <FieldInput
                label="Fichiers minimaux"
                withReference
                excludeFieldId={question.id_question}
                value={settings.minFiles != null ? String(settings.minFiles) : ''}
                onChange={(value) =>
                  void patchSettings({
                    minFiles: parseLengthSetting(value),
                  })
                }
              />
              <FieldInput
                label="Fichiers max"
                withReference
                excludeFieldId={question.id_question}
                value={settings.maxFiles != null ? String(settings.maxFiles) : String(DEFAULT_MAX_FILES)}
                onChange={(value) => {
                  const parsed = parseLengthSetting(value)
                  void patchSettings({
                    maxFiles:
                      parsed == null
                        ? DEFAULT_MAX_FILES
                        : typeof parsed === 'number'
                          ? Math.max(1, parsed)
                          : parsed,
                  })
                }}
              />
              <FieldInput
                label="Message d'erreur"
                hint="Affiché si le téléversement est invalide."
                excludeFieldId={question.id_question}
                value={settings.errorMessage ?? ''}
                placeholder="Veuillez téléverser un fichier valide."
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>

            <SettingsAccordion
              title="Taille du fichier"
              open={open.fileSize}
              onToggle={() => toggle('fileSize')}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Taille maximale du fichier
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {formatFileSizeLimitLabel(resolveMaxFileSizeMb(settings))}
                  </p>
                </div>
                <button
                  type="button"
                  disabled
                  title="Bientôt disponible"
                  className="inline-flex shrink-0 cursor-not-allowed items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-500 opacity-80"
                >
                  <Lock size={12} strokeWidth={2.5} aria-hidden />
                  Passez à 1 Go
                </button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Limiter la taille des fichiers
                </p>
                <ToggleSwitch
                  label="Limiter la taille des fichiers"
                  checked={resolveLimitFileSize(settings)}
                  onChange={(checked) =>
                    void patchSettings({
                      limitFileSize: checked,
                      maxFileSizeMb: checked
                        ? resolveMaxFileSizeMb(settings) || DEFAULT_MAX_FILE_SIZE_MB
                        : settings.maxFileSizeMb,
                    })
                  }
                />
              </div>

              {resolveLimitFileSize(settings) ? (
                <FieldInput
                  label="Taille max (Mo)"
                  type="number"
                  value={String(resolveMaxFileSizeMb(settings))}
                  onChange={(value) =>
                    void patchSettings({
                      maxFileSizeMb:
                        value === ''
                          ? DEFAULT_MAX_FILE_SIZE_MB
                          : Math.max(1, Number(value) || 1),
                    })
                  }
                />
              ) : null}

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  Afficher les limites de téléchargement
                </p>
                <ToggleSwitch
                  label="Afficher les limites de téléchargement"
                  checked={resolveShowUploadLimits(settings)}
                  onChange={(checked) => void patchSettings({ showUploadLimits: checked })}
                />
              </div>
            </SettingsAccordion>

            <SettingsAccordion
              title="Avancé"
              open={open.advanced}
              onToggle={() => toggle('advanced')}
            >
              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">
                    Limiter les types de fichiers acceptés
                  </p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Restreint les extensions que le répondant peut téléverser."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <div className="relative" ref={fileTypesRef}>
                  <button
                    type="button"
                    onClick={() => setFileTypesOpen((v) => !v)}
                    className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-sm"
                  >
                    <span
                      className={
                        resolveAcceptedFileTypes(settings).length === 0
                          ? 'text-slate-400'
                          : 'text-slate-800'
                      }
                    >
                      {resolveAcceptedFileTypes(settings).length === 0
                        ? 'Choisissez les types de fichiers'
                        : resolveAcceptedFileTypes(settings)
                            .map(
                              (id) =>
                                FILE_TYPE_OPTIONS.find((item) => item.id === id)?.label ?? id,
                            )
                            .join(', ')}
                    </span>
                    <ChevronDown size={16} className="shrink-0 text-slate-400" aria-hidden />
                  </button>
                  {fileTypesOpen ? (
                    <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                      {FILE_TYPE_OPTIONS.map((option) => {
                        const selected = resolveAcceptedFileTypes(settings).includes(option.id)
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => {
                              const current = new Set(resolveAcceptedFileTypes(settings))
                              if (current.has(option.id)) current.delete(option.id)
                              else current.add(option.id)
                              void patchSettings({ acceptedFileTypes: [...current] })
                            }}
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-slate-800 hover:bg-slate-50"
                          >
                            <span>{option.label}</span>
                            {selected ? (
                              <Check size={14} className="text-[#2563eb]" aria-hidden />
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              </div>
            </SettingsAccordion>
          </>
        ) : isShortAnswer || isEmail || isUrl || isPassword ? (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {isUrl || isPassword ? 'Étiquette' : 'Libellé'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>

              <FieldInput
                label="Légende"
                live
                excludeFieldId={question.id_question}
                value={settings.caption ?? ''}
                onChange={(value) => void patchSettings({ caption: value })}
              />
              <FieldInput
                label={
                  isShortAnswer
                    ? 'Espace réservé'
                    : isUrl || isPassword
                      ? 'Espace réservé'
                      : "Texte d'invite"
                }
                live
                excludeFieldId={question.id_question}
                value={question.placeholder ?? ''}
                onChange={(value) => void patchBasic({ placeholder: value || null })}
              />
              <FieldInput
                label="Valeur par défaut"
                excludeFieldId={question.id_question}
                value={settings.defaultValue ?? ''}
                hint={
                  isUrl
                    ? 'URL préremplie quand le répondant ouvre le formulaire.'
                    : isPassword
                      ? 'Mot de passe prérempli quand le répondant ouvre le formulaire.'
                      : 'Valeur préremplie quand le répondant ouvre le formulaire.'
                }
                onChange={(value) => void patchSettings({ defaultValue: value })}
              />

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-800">
                  {isUrl || isPassword || isShortAnswer ? 'Requis' : 'Obligatoire'}
                </p>
                <ToggleSwitch
                  label={isUrl || isPassword || isShortAnswer ? 'Requis' : 'Obligatoire'}
                  checked={Boolean(question.required)}
                  onChange={(checked) => void patchBasic({ required: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
                  <span
                    className="inline-flex text-slate-400"
                    title="Affiche le champ sur la moitié de la largeur de la page."
                  >
                    <CircleHelp size={14} strokeWidth={2} aria-hidden />
                  </span>
                </div>
                <ToggleSwitch
                  label="Demi-largeur"
                  checked={Boolean(settings.halfWidth)}
                  onChange={(checked) => void patchSettings({ halfWidth: checked })}
                />
              </div>
            </SettingsAccordion>

            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />

            <SettingsAccordion
              title="Validation"
              open={open.validation}
              onToggle={() => toggle('validation')}
            >
              {isShortAnswer || isPassword ? (
                <>
                  <FieldInput
                    label="Longueur minimale"
                    withReference
                    excludeFieldId={question.id_question}
                    value={settings.minLength != null ? String(settings.minLength) : ''}
                    onChange={(value) =>
                      void patchSettings({
                        minLength: parseLengthSetting(value),
                      })
                    }
                  />
                  <FieldInput
                    label="Longueur maximale"
                    withReference
                    excludeFieldId={question.id_question}
                    value={settings.maxLength != null ? String(settings.maxLength) : ''}
                    onChange={(value) =>
                      void patchSettings({
                        maxLength: parseLengthSetting(value),
                      })
                    }
                  />
                </>
              ) : null}

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Modèle de validation
                </span>
                <select
                  value={validationPattern}
                  onChange={(event) =>
                    void patchSettings({ validationPattern: event.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                >
                  <option value="none">Aucun</option>
                  <option value="regex">
                    {isUrl || isPassword || isShortAnswer
                      ? 'Expressions régulières'
                      : 'Regex'}
                  </option>
                  <option value="condition">Condition</option>
                </select>
              </label>

              {validationPattern === 'regex' ? (
                <FieldInput
                  label={
                    isUrl || isPassword || isShortAnswer
                      ? 'Expressions régulières'
                      : 'Regex'
                  }
                  hint="Expression régulière utilisée pour valider la réponse."
                  excludeFieldId={question.id_question}
                  value={settings.validationRegex ?? ''}
                  placeholder={
                    isEmail
                      ? '^[\\w.+-]+@[\\w.-]+\\.[A-Za-z]{2,}$'
                      : isUrl
                        ? '^(https?:\\/\\/)?([\\w-]+\\.)+[\\w-]+(\\/[^\\s]*)?$'
                        : '^[a-zA-Z0-9]*$'
                  }
                  onChange={(value) => void patchSettings({ validationRegex: value })}
                />
              ) : null}

              {validationPattern === 'condition' ? (
                <ValidationConditionField
                  logic={settings.validationLogic}
                  excludeFieldId={question.id_question}
                  onChange={(next) => void patchSettings({ validationLogic: next })}
                />
              ) : null}

              <FieldInput
                label="Message d'erreur"
                excludeFieldId={question.id_question}
                hint={
                  isUrl
                    ? 'Affiché si l’URL est invalide.'
                    : isEmail
                      ? 'Affiché si l’adresse e-mail est invalide.'
                      : isPassword
                        ? 'Affiché si le mot de passe est invalide.'
                        : 'Affiché si la validation échoue.'
                }
                value={settings.errorMessage ?? ''}
                placeholder={
                  isUrl
                    ? 'Veuillez saisir une URL valide.'
                    : isEmail
                      ? 'Veuillez saisir une adresse e-mail valide.'
                      : isPassword
                        ? 'Veuillez saisir un mot de passe valide.'
                        : undefined
                }
                onChange={(value) => void patchSettings({ errorMessage: value })}
              />
            </SettingsAccordion>
          </>
        ) : (
          <>
            <SettingsAccordion
              title="Basique"
              open={open.basic}
              onToggle={() => toggle('basic')}
            >
              <div>
                <p className="text-sm font-medium text-slate-800">Libellé</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cliquez sur le texte de la page pour le modifier
                </p>
              </div>
              <p className="text-xs text-slate-500">
                Paramètres détaillés bientôt disponibles pour ce type de champ.
              </p>
            </SettingsAccordion>
            <StaticLogicSection
              settings={settings}
              open={open.logic}
              onToggle={() => toggle('logic')}
              onPatch={(partial) => void patchSettings(partial)}
            />
          </>
        )}
      </div>
    </aside>
  )
}

function DropdownOptionsEditor({
  options,
  onCommit,
  onOpenBulk,
}: {
  options: string[]
  onCommit: (next: string[]) => void
  onOpenBulk: () => void
}) {
  const [local, setLocal] = useState(options)
  useEffect(() => setLocal(options), [options])

  function commit(next: string[]) {
    const cleaned = next.map((item) => item.trim()).filter(Boolean)
    const finalOptions = cleaned.length > 0 ? cleaned : DEFAULT_DROPDOWN_OPTIONS
    setLocal(finalOptions)
    onCommit(finalOptions)
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-800">Options</p>
      <div className="space-y-2">
        {local.map((option, index) => (
          <div
            key={`opt-${index}`}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5"
          >
            <input
              value={option}
              onChange={(event) => {
                const next = [...local]
                next[index] = event.target.value
                setLocal(next)
              }}
              onBlur={() => {
                if (local.join('\0') !== options.join('\0')) commit(local)
              }}
              className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              aria-label={`Option ${index + 1}`}
            />
            {local.length > 1 ? (
              <button
                type="button"
                onClick={() => commit(local.filter((_, i) => i !== index))}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-50 hover:text-rose-500"
                aria-label="Supprimer l’option"
              >
                <Trash2 size={14} strokeWidth={2} />
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => commit([...local, `Option ${local.length + 1}`])}
          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
        >
          + Ajouter
        </button>
        <button
          type="button"
          onClick={onOpenBulk}
          className="text-xs font-medium text-[#2563eb] hover:underline"
        >
          Ajout en vrac
        </button>
      </div>
    </div>
  )
}

function MenuBtn({
  label,
  onClick,
  danger,
}: {
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 ${
        danger ? 'text-red-600' : 'text-slate-700'
      }`}
    >
      {label}
    </button>
  )
}
