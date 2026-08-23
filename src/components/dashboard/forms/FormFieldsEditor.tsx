import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type FocusEventHandler, type MouseEventHandler, type ReactNode } from 'react'
import { ArrowLeftRight, Calendar, ChevronDown, Copy, GripVertical, Link, Mail, MapPin, Mic, Palette, Pencil, Phone, Settings, Trash2 } from 'lucide-react'

import { toUserFacingErrorMessage } from '../../../api/client'
import type { FieldType } from '../../../forms/types'
import { questionTypeToFieldType } from '../../../forms/formMapper'
import type { FormPage, FormQuestion, FormTheme } from './formData'
import { useFormEditor } from './FormEditorContext'
import { ReferenceTextInput } from '../../builder/logic/ReferenceTextInput'
import type { Calculation } from '../../builder/logic/types'
import {
  CATALOG_MIME,
  ELEMENT_BADGE_BASE_CLASS,
  ELEMENT_BADGE_TONE_CLASS,
  ELEMENT_CATALOG,
} from '../../builder/elements/elementCatalog'
import type { CatalogElement } from '../../builder/elements/elementCatalog'
import {
  fieldTypeDisplayName,
  SIMILAR_FIELD_CATALOG_IDS,
} from '../../builder/fields/fieldTypeLabels'
import { sanitizeFieldCaption } from '../../builder/fields/captionSanitize'
import { resolveCaptchaVersion } from '../../builder/fields/captchaField'
import { RecaptchaWidget } from '../../builder/fields/RecaptchaWidget'
import {
  resolveLocationButtonLabel,
} from '../../builder/fields/locationField'
import { resolveVoiceButtonLabel } from '../../builder/fields/voiceField'
import {
  DEFAULT_DROPDOWN_OPTIONS,
  DEFAULT_MULTIPLE_CHOICE_OPTIONS,
  OTHER_OPTION_LABEL,
  allowOtherOption,
  parseBulkOptions,
  resolveChoiceOptionsLayout,
  resolveChoiceStyle,
  syncOptionValues,
} from '../../builder/fields/multipleChoiceField'
import {
  isDynamicRankingOptions,
  resolveRankingOptions,
} from '../../builder/fields/rankingField'
import { StarRatingInput } from '../../builder/fields/StarRatingInput'
import {
  allowHalfStars,
  resolveRatingDefault,
  resolveStarColor,
  resolveStarCount,
} from '../../builder/fields/ratingField'
import { SliderInput } from '../../builder/fields/SliderInput'
import {
  resolveSliderDefault,
  serializeSliderValue,
} from '../../builder/fields/sliderField'
import { OpinionScaleInput } from '../../builder/fields/OpinionScaleInput'
import {
  resolveOpinionDefault,
  serializeOpinionValue,
} from '../../builder/fields/opinionScaleField'
import { SubmissionPickerInput } from '../../builder/fields/SubmissionPickerInput'
import { SubformInput } from '../../builder/fields/SubformInput'
import { TableInput } from '../../builder/fields/TableInput'
import {
  DEFAULT_PICTURE_CHOICE_OPTIONS,
  placeholderGradient,
  resolveImageHeight,
  resolveOptionBgColor,
  resolveOptionImages,
  resolvePictureLayout,
  syncOptionImages,
} from '../../builder/fields/pictureChoiceField'
import { isSwitchDefaultOn } from '../../builder/fields/switchField'
import { isCheckboxDefaultOn } from '../../builder/fields/checkboxField'
import {
  DEFAULT_MATRIX_COLUMNS,
  DEFAULT_MATRIX_ROWS,
  allowMatrixMultiple,
  resolveMatrixColumns,
  resolveMatrixRows,
} from '../../builder/fields/choiceMatrixField'
import {
  formatIsoForDisplay,
  resolveDateFormatPlaceholder,
} from '../../builder/fields/dateField'
import {
  formatTimeForDisplay,
  parseDateTimeValue,
} from '../../builder/fields/dateTimeField'
import {
  buildTimeOptions,
  isTimeInRange,
  normalizeTimeToHHMM,
  resolveTimeDisplayValue,
  resolveTimePlaceholder,
  resolveTimeStepMinutes,
} from '../../builder/fields/timeField'
import {
  resolveDefaultEndDate,
  resolveDefaultStartDate,
  resolveEndPlaceholder,
  resolveStartPlaceholder,
} from '../../builder/fields/dateRangeField'
import { resolveTextareaRows } from '../../builder/fields/longAnswerField'
import { RichTextEditor } from '../../builder/fields/RichTextEditor'
import {
  currencySymbolFor,
  formatConvertedCurrencyLine,
  formatCurrencyDisplay,
  parseCurrencyAmount,
  resolveCurrencyCode,
} from '../../builder/fields/currencyField'
import {
  phoneCountryMeta,
  resolveHideCountrySelection,
  resolvePhoneCountry,
} from '../../builder/fields/phoneField'
import {
  resolveSectionColor,
} from '../../builder/fields/sectionCollapseField'
import { normalizeHexColor } from '../../builder/fields/colorField'
import { FileUploadInput } from '../../builder/fields/FileUploadInput'
import { parseFileUploadValue, serializeFileUploadValue } from '../../builder/fields/fileField'
import { SignatureInput } from '../../builder/fields/SignatureInput'
import {
  FormFieldDisplayPreview,
  isDisplayFieldType,
} from '../../builder/fields/FormFieldDisplayPreview'
import type { FormCanvasItem } from '../../builder/fields/formEndingBridge'
import { SecondaryBlockPreview } from '../../builder/ending'
import type { EndingBlock } from '../../builder/ending'
import { ImagePickerModal } from '../../builder/cover/ImagePickerModal'
import { SafeCoverImage } from '../../builder/cover/SafeCoverImage'

type FormFieldsEditorProps = {
  readOnly?: boolean
  emptyHint?: string
  textColor?: string
  mutedColor?: string
  inputBg?: string
  inputBorder?: string
  accentColor?: string
  theme?: FormTheme
  /** Questions de la page courante (ex. Planification) — sinon questions des pages form. */
  questionsOverride?: FormQuestion[]
  contentBlocks?: EndingBlock[]
  canvasOrder?: FormCanvasItem[]
  selectedContentBlockId?: string | null
  onSelectContentBlock?: (blockId: string | null) => void
  onOpenContentBlockSettings?: (blockId: string) => void
  onUpdateContentBlock?: (blockId: string, patch: Partial<EndingBlock>) => void
  onDeleteContentBlock?: (blockId: string) => void
  onReorderCanvas?: (next: FormCanvasItem[]) => void
  selectedFieldId?: number | null
  onSelectField?: (fieldId: number | null) => void
  onOpenSettings?: (fieldId: number) => void
  settingsOpen?: boolean
  onInsertCatalogAt?: (elementId: string, atIndex: number) => void | Promise<void>
  onChangeFieldCatalog?: (fieldId: number, element: CatalogElement) => void | Promise<void>
}

type CanvasRefBag = {
  questions: FormQuestion[]
  pages: FormPage[]
  calculations: Calculation[]
}

const CanvasReferenceContext = createContext<CanvasRefBag | null>(null)

/** Input canvas avec trigger @ (réutilise le contexte formulaire). */
function CanvasRefInput({
  value,
  onChange,
  onBlur,
  onFocus,
  onClick,
  className,
  style,
  placeholder,
  'aria-label': ariaLabel,
  excludeFieldId,
}: {
  value: string
  onChange: (value: string) => void
  onBlur?: FocusEventHandler<HTMLInputElement | HTMLTextAreaElement>
  onFocus?: FocusEventHandler<HTMLInputElement | HTMLTextAreaElement>
  onClick?: MouseEventHandler<HTMLInputElement | HTMLTextAreaElement>
  className?: string
  style?: CSSProperties
  placeholder?: string
  'aria-label'?: string
  excludeFieldId?: number | null
}) {
  const ctx = useContext(CanvasReferenceContext)
  return (
    <ReferenceTextInput
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      onFocus={onFocus}
      onClick={onClick}
      className={className}
      style={style}
      placeholder={placeholder}
      aria-label={ariaLabel}
      reference={
        ctx
          ? {
              questions: ctx.questions,
              pages: ctx.pages,
              calculations: ctx.calculations,
              excludeFieldId,
            }
          : null
      }
    />
  )
}


function DropZone({
  active,
  accentColor,
  onDragOver,
  onDrop,
}: {
  active?: boolean
  accentColor: string
  onDragOver: (event: DragEvent) => void
  onDrop: (event: DragEvent) => void
}) {
  return (
    <div
      className="relative flex h-8 shrink-0 items-center justify-center"
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {active ? (
        <>
          <div
            className="absolute inset-x-2 top-1/2 h-0.5 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
          <span
            className="relative z-10 rounded-md px-2 py-0.5 text-[10px] font-medium text-white shadow"
            style={{ backgroundColor: accentColor }}
          >
            Déposer ici
          </span>
        </>
      ) : null}
    </div>
  )
}

function FieldChrome({
  selected,
  dragging,
  accentColor,
  leftChrome,
  rightChrome,
  onSelect,
  children,
}: {
  selected: boolean
  dragging?: boolean
  accentColor: string
  leftChrome: ReactNode
  rightChrome: ReactNode
  onSelect: () => void
  children: ReactNode
}) {
  const [hovered, setHovered] = useState(false)
  const showOutline = hovered || selected
  const showGrip = hovered || selected
  const showActions = selected && !dragging

  return (
    <div
      className={`relative ${dragging ? 'opacity-50' : ''}`}
      data-form-field-chrome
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
          className={`flex w-7 shrink-0 items-center justify-center ${
            showGrip ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {leftChrome}
        </div>
        <div className="min-w-0 flex-1 px-2 py-3">{children}</div>
        <div
          className={`absolute top-1/2 -right-12 z-10 -translate-y-1/2 ${
            showActions ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          {rightChrome}
        </div>
      </div>
    </div>
  )
}

export function FormFieldsEditor({
  readOnly = false,
  emptyHint,
  textColor = '#0f172a',
  mutedColor = '#64748b',
  inputBg = '#ffffff',
  inputBorder = '#e2e8f0',
  accentColor = '#2563eb',
  theme,
  questionsOverride,
  contentBlocks = [],
  canvasOrder,
  selectedContentBlockId = null,
  onSelectContentBlock,
  onOpenContentBlockSettings,
  onUpdateContentBlock,
  onDeleteContentBlock,
  onReorderCanvas,
  selectedFieldId: controlledSelectedId,
  onSelectField,
  onOpenSettings,
  settingsOpen: _settingsOpen,
  onInsertCatalogAt,
  onChangeFieldCatalog,
}: FormFieldsEditorProps) {
  void _settingsOpen
  const { questions: rawQuestions, form, addField, updateField, deleteField, moveFieldToIndex } =
    useFormEditor()
  const questions = useMemo((): FormQuestion[] => {
    const source = questionsOverride ?? rawQuestions
    return source.map((question) => {
      const nextCaption = sanitizeFieldCaption(
        question.texte_question,
        question.settings?.caption,
      )
      const prevCaption = question.settings?.caption?.trim() || undefined
      if (nextCaption === prevCaption) return question
      return {
        ...question,
        settings: { ...(question.settings ?? {}), caption: nextCaption },
      }
    })
  }, [questionsOverride, rawQuestions])
  const [internalSelectedId, setInternalSelectedId] = useState<number | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [typePopoverId, setTypePopoverId] = useState<number | null>(null)
  const [dragItem, setDragItem] = useState<FormCanvasItem | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [catalogDragging, setCatalogDragging] = useState(false)
  const [imagePickerBlockId, setImagePickerBlockId] = useState<string | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (typePopoverId == null) return
    function onDoc(event: MouseEvent) {
      if (popoverRef.current?.contains(event.target as Node)) return
      setTypePopoverId(null)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [typePopoverId])

  const selectedId =
    controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId

  const resolvedTheme: FormTheme = theme ?? {
    id: 'light',
    name: 'Light',
    canvasBg: '#ffffff',
    textColor,
    mutedColor,
    inputBg,
    inputBorder,
    buttonBg: accentColor,
    buttonText: '#ffffff',
  }

  const order = useMemo<FormCanvasItem[]>(() => {
    // Si le parent fournit un canvasOrder (même vide), on le respecte :
    // ne pas retomber sur toutes les questions du formulaire.
    if (canvasOrder) return canvasOrder
    return [
      ...contentBlocks.map((block) => ({ kind: 'block' as const, id: block.id })),
      ...questions.map((q) => ({ kind: 'field' as const, id: q.id_question })),
    ]
  }, [canvasOrder, contentBlocks, questions])

  const blocksById = useMemo(() => {
    const map = new Map<string, EndingBlock>()
    for (const block of contentBlocks) map.set(block.id, block)
    return map
  }, [contentBlocks])

  function selectField(id: number | null) {
    if (controlledSelectedId === undefined) setInternalSelectedId(id)
    onSelectField?.(id)
  }

  async function handleAdd(fieldType: FieldType = 'TEXT') {
    setAdding(true)
    setLocalError(null)
    try {
      const created = await addField({
        label: `Nouvelle question ${questions.length + 1}`,
        fieldType,
        required: false,
        placeholder: fieldType === 'EMAIL' ? 'email@exemple.fr' : null,
      })
      selectField(created.id_question)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    } finally {
      setAdding(false)
    }
  }

  async function handleDuplicate(question: FormQuestion) {
    setLocalError(null)
    try {
      const fieldType = question.fieldType ?? questionTypeToFieldType(question.type_question)
      const created = await addField({
        label: `${question.texte_question} (copie)`,
        fieldType,
        required: Boolean(question.required),
        options: question.options,
        placeholder: question.placeholder ?? null,
        uiComponent: question.uiComponent ?? null,
        settings: question.settings ?? null,
      })
      selectField(created.id_question)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    }
  }

  function duplicateContentBlock(block: EndingBlock) {
    const catalogId =
      block.type === 'pdf_viewer'
        ? 'pdf'
        : block.type === 'heading'
          ? 'h1'
          : block.type
    const idx = order.findIndex((item) => item.kind === 'block' && item.id === block.id)
    const insertAt = idx >= 0 ? idx + 1 : order.length
    void onInsertCatalogAt?.(catalogId, insertAt)
  }

  async function handleDelete(fieldId: number) {
    setLocalError(null)
    try {
      await deleteField(fieldId)
      if (selectedId === fieldId) selectField(null)
      onReorderCanvas?.(order.filter((item) => !(item.kind === 'field' && item.id === fieldId)))
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    }
  }

  function allowDrop(event: DragEvent, effect: 'move' | 'copy') {
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = effect
  }

  function isCatalogDrag(event: DragEvent) {
    const types = Array.from(event.dataTransfer.types as ArrayLike<string>)
    return types.includes(CATALOG_MIME) || types.includes('text/plain')
  }

  function handleDragOverZone(event: DragEvent, index: number) {
    if (readOnly) return
    if (dragItem != null) {
      allowDrop(event, 'move')
      setDropIndex(index)
      return
    }
    if (isCatalogDrag(event)) {
      allowDrop(event, 'copy')
      setCatalogDragging(true)
      setDropIndex(index)
    }
  }

  async function handleDropAt(event: DragEvent, index: number) {
    if (readOnly) return
    event.preventDefault()
    event.stopPropagation()
    setDropIndex(null)
    setCatalogDragging(false)

    const raw =
      event.dataTransfer.getData(CATALOG_MIME) ||
      event.dataTransfer.getData('text/plain') ||
      ''
    const payload = raw.trim()

    if (payload.startsWith('field:') || payload.startsWith('block:')) {
      const moving: FormCanvasItem | null = payload.startsWith('field:')
        ? { kind: 'field', id: Number(payload.slice('field:'.length)) }
        : { kind: 'block', id: payload.slice('block:'.length) }
      if (!moving || (moving.kind === 'field' && !Number.isFinite(moving.id))) {
        setDragItem(null)
        return
      }
      const from = order.findIndex(
        (item) =>
          item.kind === moving.kind &&
          (item.kind === 'field'
            ? item.id === moving.id
            : item.id === (moving as { id: string }).id),
      )
      if (from < 0) {
        setDragItem(null)
        return
      }
      let insertAt = index
      if (from < index) insertAt -= 1
      insertAt = Math.max(0, Math.min(insertAt, order.length - 1))
      const next = [...order]
      const [item] = next.splice(from, 1)
      next.splice(insertAt, 0, item)
      onReorderCanvas?.(next)
      if (moving.kind === 'field') {
        try {
          await moveFieldToIndex(moving.id, Math.min(insertAt, questions.length - 1))
        } catch (err) {
          setLocalError(toUserFacingErrorMessage(err))
        }
      }
      setDragItem(null)
      return
    }

    if (!payload) {
      setDragItem(null)
      return
    }

    const catalogId = ELEMENT_CATALOG.some((item) => item.id === payload) ? payload : null
    if (!catalogId) {
      setDragItem(null)
      return
    }

    try {
      await onInsertCatalogAt?.(catalogId, index)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    }
    setDragItem(null)
  }

  function itemGrip(item: FormCanvasItem) {
    return (
      <div
        draggable={!readOnly}
        onDragStart={(event) => {
          if (readOnly) return
          event.stopPropagation()
          const key = item.kind === 'field' ? `field:${item.id}` : `block:${item.id}`
          event.dataTransfer.setData('text/plain', key)
          event.dataTransfer.effectAllowed = 'move'
          setDragItem(item)
          if (item.kind === 'field') selectField(item.id)
          else onSelectContentBlock?.(item.id)
        }}
        onDragEnd={() => {
          setDragItem(null)
          setDropIndex(null)
          setCatalogDragging(false)
        }}
        className="flex h-8 w-6 cursor-grab items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-slate-600 hover:shadow-sm active:cursor-grabbing"
        role="button"
        aria-label="Déplacer"
        title="Déplacer"
        onClick={(event) => event.stopPropagation()}
      >
        <GripVertical className="h-4 w-4" />
      </div>
    )
  }

  function fieldActions(question: FormQuestion) {
    const fieldType = question.fieldType ?? questionTypeToFieldType(question.type_question)
    return (
      <div className="flex flex-col items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-md">
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onOpenSettings?.(question.id_question)
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#2563eb] hover:bg-slate-50"
          aria-label="Paramètres"
          title="Paramètres"
        >
          <Settings size={16} strokeWidth={2} />
        </button>
        {(SIMILAR_FIELD_CATALOG_IDS[fieldType]?.length ?? 0) > 0 ? (
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setTypePopoverId((current) =>
                  current === question.id_question ? null : question.id_question,
                )
              }}
              className="group/type relative flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-50"
              aria-label="Changer le type"
              aria-expanded={typePopoverId === question.id_question}
            >
              <ArrowLeftRight size={15} strokeWidth={2} aria-hidden />
              {typePopoverId !== question.id_question ? (
                <span className="pointer-events-none absolute top-1/2 left-full z-30 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-left text-xs text-white shadow-lg group-hover/type:block">
                  <span className="block font-semibold">Changer le type</span>
                  <span className="block text-[11px] text-slate-300">
                    {fieldTypeDisplayName(fieldType)}
                  </span>
                </span>
              ) : null}
            </button>
            {typePopoverId === question.id_question ? (
              <div className="absolute top-0 left-full z-40 ml-2 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                <p className="mb-3 text-sm font-semibold text-slate-900">
                  Modifier pour un champ similaire :
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(SIMILAR_FIELD_CATALOG_IDS[fieldType] ?? [])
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
                    .map((element) => {
                      const Icon = element.icon
                      const tone = ELEMENT_BADGE_TONE_CLASS[element.badgeTone]
                      return (
                        <button
                          key={element.id}
                          type="button"
                          disabled={!onChangeFieldCatalog}
                          onClick={(event) => {
                            event.preventDefault()
                            event.stopPropagation()
                            setTypePopoverId(null)
                            void onChangeFieldCatalog?.(question.id_question, element)
                          }}
                          className="flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span
                            className={`${ELEMENT_BADGE_BASE_CLASS} ${tone}`}
                            aria-hidden
                          >
                            {Icon ? <Icon size={18} strokeWidth={2} /> : element.label[0]}
                          </span>
                          <span className="text-center text-[11px] font-medium leading-tight text-slate-800">
                            {element.label}
                          </span>
                        </button>
                      )
                    })}
                </div>
                {(SIMILAR_FIELD_CATALOG_IDS[fieldType] ?? []).length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Aucun champ similaire pour ce type pour l’instant.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void handleDuplicate(question)
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-50"
          aria-label="Dupliquer"
          title="Dupliquer"
        >
          <Copy size={15} strokeWidth={2} />
        </button>
        <button
          type="button"
          draggable={false}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void handleDelete(question.id_question)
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

  function blockActions(block: EndingBlock) {
    return (
      <div className="flex flex-col items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-md">
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onSelectContentBlock?.(block.id)
            onOpenContentBlockSettings?.(block.id)
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#2563eb] hover:bg-slate-50"
          aria-label="Paramètres"
          title="Paramètres"
        >
          <Settings size={16} strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            duplicateContentBlock(block)
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-50"
          aria-label="Dupliquer"
          title="Dupliquer"
        >
          <Copy size={15} strokeWidth={2} />
        </button>
        <button
          type="button"
          draggable={false}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            if (typeof event.nativeEvent?.stopImmediatePropagation === 'function') {
              event.nativeEvent.stopImmediatePropagation()
            }
            onDeleteContentBlock?.(block.id)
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

  function renderFieldBody(question: FormQuestion) {
    const fieldType = question.fieldType ?? questionTypeToFieldType(question.type_question)
    if (fieldType === 'SECTION_COLLAPSE') {
      return (
        <SectionCollapseCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
        />
      )
    }
    if (fieldType === 'DISPLAY_BANNER') {
      return (
        <BannerCanvasPreview
          question={question}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }
    if (isDisplayFieldType(fieldType)) {
      return (
        <FormFieldDisplayPreview
          question={question}
          fieldType={fieldType}
          textColor={textColor}
          mutedColor={mutedColor}
          accentColor={accentColor}
        />
      )
    }

    // Réponse courte — canvas Fillout (libellé éditable + légende + champ).
    if (fieldType === 'TEXT') {
      return (
        <ShortAnswerCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'TEXTAREA') {
      return (
        <LongAnswerCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'RICH_TEXT') {
      return (
        <RichTextCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
          onCommitDefaultValue={(defaultValue) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), defaultValue },
            })
          }}
        />
      )
    }

    if (fieldType === 'NUMBER') {
      return (
        <NumberCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'CURRENCY') {
      return (
        <CurrencyCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'EMAIL') {
      return (
        <EmailCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'URL') {
      return (
        <UrlCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'COLOR') {
      return (
        <ColorCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'PASSWORD') {
      return (
        <PasswordCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'FILE') {
      return (
        <FileCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          capturePaste={selectedId === question.id_question}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'SIGNATURE') {
      return (
        <SignatureCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'RANKING') {
      return (
        <RankingCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          accentColor={accentColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
          onCommitOptions={(options) => {
            void updateField(question.id_question, { options })
          }}
        />
      )
    }

    if (fieldType === 'RATING') {
      return (
        <RatingCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'SLIDER') {
      return (
        <SliderCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          canvasBg={resolvedTheme.canvasBg}
          accentColor={accentColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'OPINION_SCALE') {
      return (
        <OpinionScaleCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          accentColor={accentColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'SUBMISSION_PICKER') {
      return (
        <SubmissionPickerCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'SUBFORM') {
      return (
        <SubformCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'TABLE') {
      return (
        <TableCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
          onRequestAddColumn={() => {
            onOpenSettings?.(question.id_question)
            window.setTimeout(() => {
              window.dispatchEvent(new CustomEvent('af-table-add-column'))
            }, 50)
          }}
        />
      )
    }

    if (fieldType === 'PHONE') {
      return (
        <PhoneCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'DATE') {
      return (
        <DateCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'DATE_TIME') {
      return (
        <DateTimeCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'TIME') {
      return (
        <TimeCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
          onCommitDefaultValue={(defaultValue) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), defaultValue },
            })
          }}
        />
      )
    }

    if (fieldType === 'DATE_RANGE') {
      return (
        <DateRangeCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'ADDRESS') {
      return (
        <AddressCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'CAPTCHA') {
      return (
        <CaptchaCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
        />
      )
    }

    if (fieldType === 'LOCATION') {
      return (
        <LocationCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'VOICE') {
      return (
        <VoiceCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'SINGLE_CHOICE') {
      return (
        <MultipleChoiceCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          accentColor={accentColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
          onCommitOptions={(options, optionValues) => {
            void updateField(question.id_question, {
              options,
              settings: {
                ...(question.settings ?? {}),
                optionValues,
              },
            })
          }}
        />
      )
    }

    if (fieldType === 'MULTIPLE_CHOICE') {
      return (
        <CheckboxesCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          accentColor={accentColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
          onCommitOptions={(options, optionValues) => {
            void updateField(question.id_question, {
              options,
              settings: {
                ...(question.settings ?? {}),
                optionValues,
              },
            })
          }}
        />
      )
    }

    if (fieldType === 'DROPDOWN') {
      return (
        <DropdownCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'MULTISELECT') {
      return (
        <MultiselectCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'SWITCH') {
      return (
        <SwitchCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'CHECKBOX') {
      return (
        <CheckboxCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
        />
      )
    }

    if (fieldType === 'CHOICE_MATRIX') {
      return (
        <ChoiceMatrixCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBg={inputBg}
          inputBorder={inputBorder}
          accentColor={accentColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
          onCommitRows={(rows) => {
            void updateField(question.id_question, { options: rows })
          }}
          onCommitColumns={(columns) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), matrixColumns: columns },
            })
          }}
        />
      )
    }

    if (fieldType === 'PICTURE_CHOICE') {
      return (
        <PictureChoiceCanvasPreview
          question={question}
          textColor={textColor}
          mutedColor={mutedColor}
          inputBorder={inputBorder}
          accentColor={accentColor}
          onCommitLabel={(label) => {
            void updateField(question.id_question, { label })
          }}
          onCommitCaption={(caption) => {
            void updateField(question.id_question, {
              settings: { ...(question.settings ?? {}), caption },
            })
          }}
          onCommitOptions={(options, optionValues, optionImages) => {
            void updateField(question.id_question, {
              options,
              settings: {
                ...(question.settings ?? {}),
                optionValues,
                optionImages,
              },
            })
          }}
        />
      )
    }

    return (
      <div className="min-w-0 pr-2 text-left">
        <p className="text-sm font-semibold" style={{ color: textColor }}>
          {question.texte_question}
          {question.required ? <span className="text-rose-500"> *</span> : null}
        </p>
        {question.settings?.caption ? (
          <p className="mt-0.5 text-xs" style={{ color: mutedColor }}>
            {question.settings.caption}
          </p>
        ) : null}
        <p className="mt-1 text-xs" style={{ color: mutedColor }}>
          {fieldTypeDisplayName(fieldType)}
          {question.placeholder ? ` · ${question.placeholder}` : ''}
        </p>
        {question.options?.length ? (
          <ul className="mt-2 space-y-1 text-sm" style={{ color: mutedColor }}>
            {question.options.map((option) => (
              <li key={option}>○ {option}</li>
            ))}
          </ul>
        ) : (
          <div
            className="mt-3 h-9 rounded-lg border border-dashed px-3 text-xs leading-9"
            style={{ borderColor: inputBorder, color: mutedColor, backgroundColor: inputBg }}
          >
            {question.placeholder ||
              (question.settings?.defaultValue?.includes('{{')
                ? 'Réponse…'
                : question.settings?.defaultValue) ||
              'Réponse…'}
          </div>
        )}
      </div>
    )
  }

  const showDropHint = dropIndex != null || catalogDragging || dragItem != null
  const isEmpty = order.length === 0

  const canvasReferenceValue = useMemo(
    () => ({
      questions,
      pages: (form?.pages ?? []) as FormPage[],
      calculations: (form?.calculations ?? []) as Calculation[],
    }),
    [questions, form?.pages, form?.calculations],
  )

  return (
    <CanvasReferenceContext.Provider value={canvasReferenceValue}>
    <div
      className="w-full max-w-xl pr-14 text-left"
      onDragOver={(event) => {
        if (readOnly) return
        if (dragItem != null || isCatalogDrag(event)) {
          allowDrop(event, dragItem != null ? 'move' : 'copy')
          if (isCatalogDrag(event) && dragItem == null) setCatalogDragging(true)
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDropIndex(null)
          setCatalogDragging(false)
        }
      }}
      onDrop={(event) => void handleDropAt(event, dropIndex ?? order.length)}
    >
      {localError && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {localError}
        </div>
      )}

      {isEmpty ? (
        <div
          className={`mb-2 rounded-xl border border-dashed px-6 py-8 text-center text-sm transition ${
            showDropHint ? 'ring-2' : ''
          }`}
          style={{
            borderColor: showDropHint ? accentColor : inputBorder,
            color: mutedColor,
            ...(showDropHint ? { boxShadow: `0 0 0 2px ${accentColor}33` } : null),
          }}
          onDragOver={(event) => handleDragOverZone(event, 0)}
          onDrop={(event) => void handleDropAt(event, 0)}
        >
          {emptyHint ??
            'Faites glisser les questions depuis la gauche pour créer votre formulaire'}
          {showDropHint ? (
            <p className="mt-3 text-xs font-medium" style={{ color: accentColor }}>
              Déposer ici
            </p>
          ) : null}
        </div>
      ) : (
        <div>
          {!readOnly ? (
            <DropZone
              active={dropIndex === 0}
              accentColor={accentColor}
              onDragOver={(event) => handleDragOverZone(event, 0)}
              onDrop={(event) => void handleDropAt(event, 0)}
            />
          ) : null}

          {order.map((item, index) => {
            if (item.kind === 'block') {
              const block = blocksById.get(item.id)
              if (!block) return null
              const selected = selectedContentBlockId === block.id
              const dragging =
                dragItem?.kind === 'block' && dragItem.id === block.id
              const half = block.halfWidth === true
              return (
                <div key={`block-${block.id}`}>
                  <div className={half ? 'w-full max-w-[50%]' : 'w-full'}>
                    {readOnly ? (
                      <SecondaryBlockPreview
                        block={block}
                        theme={resolvedTheme}
                        questions={questions}
                        pages={form.pages}
                        calculations={form.calculations}
                        onUpdate={() => undefined}
                      />
                    ) : (
                      <FieldChrome
                        selected={selected}
                        dragging={dragging}
                        accentColor={accentColor}
                        leftChrome={itemGrip(item)}
                        rightChrome={blockActions(block)}
                        onSelect={() => onSelectContentBlock?.(block.id)}
                      >
                        <SecondaryBlockPreview
                          block={block}
                          theme={resolvedTheme}
                          questions={questions}
                          pages={form.pages}
                          calculations={form.calculations}
                          onUpdate={(patch) => onUpdateContentBlock?.(block.id, patch)}
                          onPickImage={() => setImagePickerBlockId(block.id)}
                        />
                      </FieldChrome>
                    )}
                  </div>
                  {!readOnly ? (
                    <DropZone
                      active={dropIndex === index + 1}
                      accentColor={accentColor}
                      onDragOver={(event) => handleDragOverZone(event, index + 1)}
                      onDrop={(event) => void handleDropAt(event, index + 1)}
                    />
                  ) : null}
                </div>
              )
            }

            const question = questions.find((q) => q.id_question === item.id)
            if (!question) return null
            const isSelected = selectedId === question.id_question
            const half = Boolean(question.settings?.halfWidth)
            const dragging =
              dragItem?.kind === 'field' && dragItem.id === question.id_question
            return (
              <div key={`field-${question.id_question}`}>
                <div className={half ? 'max-w-[50%]' : undefined}>
                  {readOnly ? (
                    <div
                      className="rounded-xl border px-3 py-3"
                      style={{ borderColor: inputBorder, backgroundColor: inputBg }}
                    >
                      {renderFieldBody(question)}
                    </div>
                  ) : (
                    <FieldChrome
                      selected={isSelected}
                      dragging={dragging}
                      accentColor={accentColor}
                      leftChrome={itemGrip(item)}
                      rightChrome={fieldActions(question)}
                      onSelect={() => selectField(question.id_question)}
                    >
                      {renderFieldBody(question)}
                    </FieldChrome>
                  )}
                </div>
                {!readOnly ? (
                  <DropZone
                    active={dropIndex === index + 1}
                    accentColor={accentColor}
                    onDragOver={(event) => handleDragOverZone(event, index + 1)}
                    onDrop={(event) => void handleDropAt(event, index + 1)}
                  />
                ) : null}
              </div>
            )
          })}
        </div>
      )}

      {!readOnly && (
        <button
          type="button"
          disabled={adding}
          onClick={() => void handleAdd('TEXT')}
          className="mt-2 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 shadow-none outline-none ring-0 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
        >
          {adding ? 'Ajout…' : '+ Ajouter un champ'}
        </button>
      )}

      {imagePickerBlockId ? (
        <ImagePickerModal
          open
          onClose={() => setImagePickerBlockId(null)}
          onSelect={(imageUrl) => {
            onUpdateContentBlock?.(imagePickerBlockId, { src: imageUrl })
            setImagePickerBlockId(null)
          }}
        />
      ) : null}
    </div>
    </CanvasReferenceContext.Provider>
  )
}

function CurrencyCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const amount = parseCurrencyAmount(settings.defaultValue)
  const symbol = currencySymbolFor(resolveCurrencyCode(settings))
  const hasAmount = amount != null
  const amountText = hasAmount
    ? formatCurrencyDisplay(amount, settings, { showSymbol: false })
    : question.placeholder?.trim() || '0.00'
  const conversionLine = formatConvertedCurrencyLine(amount, settings)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Choisissez un montant"
        aria-label="Libellé du champ devise"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex items-center gap-2 rounded-xl border px-4 py-3 text-base"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="shrink-0 font-medium" aria-hidden>
          {symbol}
        </span>
        <span
          className="min-w-0 flex-1 truncate"
          style={{ color: hasAmount ? textColor : mutedColor }}
        >
          {amountText}
        </span>
      </div>
      {conversionLine ? (
        <p className="mt-1.5 text-sm" style={{ color: mutedColor }}>
          {conversionLine}
        </p>
      ) : null}
    </div>
  )
}

function NumberCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé du champ nombre"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <input
        readOnly
        type="text"
        inputMode="decimal"
        value={settings.defaultValue ?? ''}
        placeholder={question.placeholder || ''}
        className="mt-3 w-full rounded-xl border px-4 py-3 text-base outline-none"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
        onClick={(event) => event.stopPropagation()}
        aria-label="Aperçu du champ nombre"
      />
    </div>
  )
}

function RichTextCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
  onCommitDefaultValue,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
  onCommitDefaultValue: (defaultValue: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const savedDefault = settings.defaultValue ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const [html, setHtml] = useState(savedDefault)
  const timerRef = useRef<number | null>(null)
  const captionShown = captionFocused ? caption : savedCaption

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])
  useEffect(() => setHtml(savedDefault), [savedDefault])
  useEffect(() => {
    return () => {
      if (timerRef.current != null) window.clearTimeout(timerRef.current)
    }
  }, [])

  function scheduleDefaultCommit(next: string) {
    setHtml(next)
    if (timerRef.current != null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      if (next !== (question.settings?.defaultValue ?? '')) onCommitDefaultValue(next)
    }, 300)
  }

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé du texte enrichi"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-3">
        <RichTextEditor
          value={html}
          onChange={scheduleDefaultCommit}
          minHeight={140}
          style={{ borderColor: inputBorder, backgroundColor: inputBg, color: textColor }}
          toolbarStyle={{ borderColor: inputBorder, color: textColor }}
          editorStyle={{ color: textColor }}
          aria-label="Éditeur texte enrichi"
        />
      </div>
    </div>
  )
}

function LongAnswerCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const rows = resolveTextareaRows(settings)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé de la réponse longue"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <textarea
        readOnly
        rows={rows}
        value={settings.defaultValue ?? ''}
        placeholder={question.placeholder || ''}
        className="mt-3 w-full resize-y rounded-xl border px-4 py-3 text-base outline-none"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
        onClick={(event) => event.stopPropagation()}
        aria-label="Aperçu de la réponse longue"
      />
    </div>
  )
}

function ShortAnswerCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(question.settings?.caption ?? '')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(question.settings?.caption ?? ''), [question.settings?.caption])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé de la question"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (question.settings?.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <input
        readOnly
        value={question.settings?.defaultValue?.includes('{{') ? '' : (question.settings?.defaultValue ?? '')}
        placeholder={question.placeholder || 'Réponse…'}
        className="mt-3 w-full rounded-xl border px-4 py-3 text-base outline-none"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
        aria-label="Aperçu du champ"
      />
    </div>
  )
}

function EmailCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(question.settings?.caption ?? '')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(question.settings?.caption ?? ''), [question.settings?.caption])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="E-mail"
        aria-label="Libellé e-mail"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (question.settings?.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex items-center gap-3 rounded-xl border px-4 py-3"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
      >
        <Mail size={18} className="shrink-0 opacity-60" style={{ color: mutedColor }} />
        <span className="min-w-0 truncate text-base opacity-70">
          {question.settings?.defaultValue?.includes('{{')
            ? question.placeholder?.trim() || 'email@exemple.fr'
            : question.settings?.defaultValue?.trim() ||
              question.placeholder?.trim() ||
              'email@exemple.fr'}
        </span>
      </div>
    </div>
  )
}

function UrlCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const displayText =
    settings.defaultValue?.trim() || question.placeholder?.trim() || 'https://'

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Site web"
        aria-label="Libellé entrée URL"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex items-center gap-3 rounded-xl border px-4 py-3"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <Link size={18} className="shrink-0 opacity-60" style={{ color: mutedColor }} />
        <span
          className="min-w-0 flex-1 truncate text-base"
          style={{
            color:
              settings.defaultValue?.trim() || question.placeholder?.trim()
                ? textColor
                : mutedColor,
          }}
        >
          {displayText}
        </span>
      </div>
    </div>
  )
}

function ColorCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const selected = normalizeHexColor(settings.defaultValue)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Choisissez une couleur"
        aria-label="Libellé sélecteur de couleurs"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex items-center gap-3 rounded-full border px-4 py-3"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
        onClick={(event) => event.stopPropagation()}
      >
        {selected ? (
          <span
            className="h-5 w-5 shrink-0 rounded-md border border-white/30"
            style={{ backgroundColor: selected }}
            aria-hidden
          />
        ) : (
          <Palette size={18} className="shrink-0 opacity-60" style={{ color: mutedColor }} />
        )}
        <span
          className="min-w-0 flex-1 truncate text-base"
          style={{ color: selected ? textColor : mutedColor }}
        >
          {selected ?? 'Choisissez une couleur'}
        </span>
      </div>
    </div>
  )
}

function PasswordCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const defaultPassword = settings.defaultValue ?? ''

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Saisissez le mot de passe"
        aria-label="Libellé mot de passe"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <input
        type="password"
        readOnly
        tabIndex={-1}
        value={defaultPassword}
        placeholder={question.placeholder ?? ''}
        onClick={(event) => event.stopPropagation()}
        className="mt-3 w-full cursor-default rounded-xl border px-4 py-3 text-base outline-none placeholder:opacity-50"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
        aria-label="Aperçu mot de passe masqué"
      />
    </div>
  )
}

function FileCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  capturePaste = false,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  capturePaste?: boolean
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const [demoValue, setDemoValue] = useState(() =>
    serializeFileUploadValue(parseFileUploadValue(settings.defaultValue)),
  )

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])
  useEffect(() => {
    setDemoValue(serializeFileUploadValue(parseFileUploadValue(settings.defaultValue)))
  }, [settings.defaultValue])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
      onClick={(event) => event.stopPropagation()}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Téléchargez un fichier"
        aria-label="Libellé téléchargeur de fichiers"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-3">
        <FileUploadInput
          value={demoValue}
          onChange={setDemoValue}
          settings={settings}
          textColor={textColor}
          mutedColor={mutedColor}
          borderColor={inputBorder}
          zoneBg={inputBg}
          captureGlobalPaste={capturePaste}
        />
      </div>
    </div>
  )
}

function SignatureCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const [demoValue, setDemoValue] = useState('')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
      onClick={(event) => event.stopPropagation()}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Signature"
        aria-label="Libellé signature"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-3">
        <SignatureInput
          value={demoValue}
          onChange={setDemoValue}
          settings={settings}
          textColor={textColor}
          mutedColor={mutedColor}
          borderColor={inputBorder}
          buttonBg={inputBg}
        />
      </div>
    </div>
  )
}

function PhoneCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const country = phoneCountryMeta(resolvePhoneCountry(settings))
  const hideCountry = resolveHideCountrySelection(settings)
  const displayText =
    settings.defaultValue?.trim() || question.placeholder?.trim() || ''

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Numéro de téléphone"
        aria-label="Libellé numéro de téléphone"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex items-center gap-2 rounded-xl border px-3 py-3 text-base"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
        onClick={(event) => event.stopPropagation()}
      >
        {hideCountry ? null : (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5"
            style={{ color: mutedColor }}
            aria-hidden
          >
            <span className="text-base leading-none">{country.flag}</span>
            <ChevronDown size={14} strokeWidth={2} />
          </span>
        )}
        {hideCountry ? (
          <Phone size={18} className="shrink-0 opacity-60" style={{ color: mutedColor }} />
        ) : null}
        <span
          className="min-w-0 flex-1 truncate"
          style={{ color: displayText ? textColor : mutedColor }}
        >
          {displayText || ' '}
        </span>
      </div>
    </div>
  )
}

function SectionCollapseCanvasPreview({
  question,
  textColor,
  onCommitLabel,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  onCommitLabel: (label: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const sectionColor = resolveSectionColor(settings)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])

  return (
    <div className="min-w-0 w-full pr-2 text-left">
      <input
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => setLabel(event.target.value)}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full rounded-xl border-0 px-4 py-3 text-base font-medium outline-none placeholder:opacity-50"
        style={{
          color: textColor,
          backgroundColor: sectionColor,
        }}
        placeholder="Titre de la section"
        aria-label="Titre de la section"
      />
    </div>
  )
}

function AddressCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const showLine2 = settings.showAddressLine2 === true
  const fixedCountry = settings.fixedCountry === true
  const country = settings.country?.trim() || 'France'

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  const boxStyle = {
    borderColor: inputBorder,
    backgroundColor: inputBg,
    color: textColor,
  }

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Votre adresse"
        aria-label="Libellé de l'adresse"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />

      <p className="mt-4 text-xs font-medium" style={{ color: mutedColor }}>
        Adresse
      </p>
      <div
        className="mt-1 flex items-center gap-2 rounded-xl border px-3 py-2.5"
        style={boxStyle}
      >
        <MapPin size={16} className="shrink-0 opacity-50" style={{ color: mutedColor }} />
        <span className="truncate text-sm opacity-70">
          {settings.defaultAddress || question.placeholder || 'Adresse'}
        </span>
      </div>

      {showLine2 ? (
        <>
          <p className="mt-3 text-xs font-medium" style={{ color: mutedColor }}>
            Adresse ligne 2
          </p>
          <div className="mt-1 rounded-xl border px-3 py-2.5 text-sm opacity-70" style={boxStyle}>
            {settings.defaultAddress2 || 'Complément d’adresse'}
          </div>
        </>
      ) : null}

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div>
          <p className="text-xs font-medium" style={{ color: mutedColor }}>
            Ville
          </p>
          <div className="mt-1 rounded-xl border px-2.5 py-2 text-sm opacity-70" style={boxStyle}>
            {settings.defaultCity || 'Ville'}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium" style={{ color: mutedColor }}>
            État / Province
          </p>
          <div className="mt-1 rounded-xl border px-2.5 py-2 text-sm opacity-70" style={boxStyle}>
            {settings.defaultState || 'État / Province'}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium" style={{ color: mutedColor }}>
            Code postal
          </p>
          <div className="mt-1 rounded-xl border px-2.5 py-2 text-sm opacity-70" style={boxStyle}>
            {settings.defaultZip || 'Code postal'}
          </div>
        </div>
      </div>

      {!fixedCountry ? (
        <div className="mt-3">
          <p className="text-xs font-medium" style={{ color: mutedColor }}>
            Pays
          </p>
          <div className="mt-1 rounded-xl border px-2.5 py-2 text-sm opacity-70" style={boxStyle}>
            {country}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function CaptchaCanvasPreview({
  question,
  textColor,
  onCommitLabel,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
}) {
  const version = resolveCaptchaVersion(question.settings)
  const [label, setLabel] = useState(question.texte_question)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])

  if (version === 'invisible') {
    return (
      <div className="min-w-0 pr-2 text-left">
        <RecaptchaWidget version="invisible" onToken={() => undefined} />
      </div>
    )
  }

  return (
    <div className="min-w-0 pr-2 text-left" onClick={(event) => event.stopPropagation()}>
      <div className="flex items-start gap-1">
        <CanvasRefInput
          value={label}
          onChange={setLabel}
          onBlur={() => {
            if (label !== question.texte_question) onCommitLabel(label)
          }}
          className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
          style={{ color: textColor }}
          placeholder="Veuillez vous authentifier via CAPTCHA"
          aria-label="Libellé du captcha"
          excludeFieldId={question.id_question}
        />
        {question.required ? <span className="pt-0.5 text-rose-500">*</span> : null}
      </div>
      <div className="mt-4">
        <RecaptchaWidget version="checkbox" onToken={() => undefined} />
      </div>
    </div>
  )
}

function BannerCanvasPreview({
  question,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  onCommitLabel: (label: string) => void
  onCommitCaption?: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [description, setDescription] = useState(settings.caption ?? '')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setDescription(settings.caption ?? ''), [settings.caption])

  return (
    <div
      className="flex min-w-0 items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sky-900"
      onClick={(event) => event.stopPropagation()}
    >
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500 text-xs font-bold text-white">
        i
      </span>
      <div className="min-w-0 flex-1">
        <CanvasRefInput
          value={label}
          onChange={setLabel}
          onBlur={() => {
            if (label !== question.texte_question) onCommitLabel(label)
          }}
          className="w-full bg-transparent text-sm font-medium outline-none placeholder:opacity-50"
          placeholder="Titre de la bannière"
          aria-label="Titre de la bannière"
          excludeFieldId={question.id_question}
        />
        <CanvasRefInput
          value={description}
          onChange={setDescription}
          onBlur={() => {
            if (description !== (settings.caption ?? '')) onCommitCaption?.(description)
          }}
          className="mt-0.5 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
          placeholder="Une description"
          aria-label="Description de la bannière"
          excludeFieldId={question.id_question}
        />
      </div>
    </div>
  )
}

function LocationCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const buttonLabel = resolveLocationButtonLabel(settings)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Coordonnées de localisation"
        aria-label="Libellé de la localisation"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
      >
        <MapPin size={16} className="shrink-0 opacity-70" style={{ color: mutedColor }} />
        <span className="truncate">{buttonLabel}</span>
      </div>
    </div>
  )
}

function VoiceCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const buttonLabel = resolveVoiceButtonLabel(settings)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Enregistrez un message vocal"
        aria-label="Libellé de l'enregistrement vocal"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-4 inline-flex max-w-full items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-semibold"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
      >
        <Mic size={16} className="shrink-0" style={{ color: mutedColor }} />
        <span className="truncate">{buttonLabel}</span>
      </div>
    </div>
  )
}

function PictureChoiceCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBorder,
  accentColor,
  onCommitLabel,
  onCommitCaption,
  onCommitOptions,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBorder: string
  accentColor?: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
  onCommitOptions: (
    options: string[],
    optionValues: string[],
    optionImages: Array<string | null>,
  ) => void
}) {
  const settings = question.settings ?? {}
  const accent = accentColor ?? '#2563eb'
  const imageHeight = resolveImageHeight(settings)
  const optionBg = resolveOptionBgColor(settings)
  const compact = resolvePictureLayout(settings) === 'compact'
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const [options, setOptions] = useState(
    question.options?.length ? question.options : DEFAULT_PICTURE_CHOICE_OPTIONS,
  )
  const [images, setImages] = useState(() =>
    resolveOptionImages(
      question.options?.length ? question.options : DEFAULT_PICTURE_CHOICE_OPTIONS,
      settings,
    ),
  )
  const [pickerIndex, setPickerIndex] = useState<number | null>(null)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])
  useEffect(() => {
    const nextOptions = question.options?.length
      ? question.options
      : DEFAULT_PICTURE_CHOICE_OPTIONS
    setOptions(nextOptions)
    setImages(resolveOptionImages(nextOptions, question.settings))
  }, [question.options, question.settings])

  function commitOptions(nextOptions: string[], nextImages: Array<string | null>) {
    const cleaned = nextOptions.map((item) => item.trim()).filter(Boolean)
    const finalOptions = cleaned.length > 0 ? cleaned : DEFAULT_PICTURE_CHOICE_OPTIONS
    const syncedImages = syncOptionImages(finalOptions, options, nextImages)
    setOptions(finalOptions)
    setImages(syncedImages)
    onCommitOptions(
      finalOptions,
      syncOptionValues(finalOptions, options, settings.optionValues),
      syncedImages,
    )
  }

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Choisissez une image"
        aria-label="Libellé du choix d'image"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />

      <div
        className={`mt-4 grid gap-3 ${
          compact ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {options.map((option, index) => {
          const imageUrl = images[index]
          return (
            <div
              key={`pic-${index}`}
              className="group relative overflow-hidden rounded-xl border"
              style={{
                borderColor: inputBorder,
                backgroundColor: optionBg,
                color: textColor,
              }}
              onClick={(event) => event.stopPropagation()}
            >
              {options.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    commitOptions(
                      options.filter((_, i) => i !== index),
                      images.filter((_, i) => i !== index),
                    )
                  }
                  className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow hover:text-rose-500"
                  aria-label="Supprimer l’option"
                >
                  ✕
                </button>
              ) : null}
              <div
                className="relative w-full overflow-hidden"
                style={{ height: imageHeight }}
              >
                {imageUrl ? (
                  <SafeCoverImage src={imageUrl} alt={option} fill className="object-cover" />
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{ background: placeholderGradient(index) }}
                  />
                )}
                <button
                  type="button"
                  onClick={() => setPickerIndex(index)}
                  className="absolute inset-0 flex items-center justify-center gap-1.5 bg-slate-900/45 text-sm font-medium text-white opacity-0 transition group-hover:opacity-100"
                >
                  <Pencil size={14} strokeWidth={2} aria-hidden />
                  Modifier
                </button>
              </div>
              <div className="flex items-center gap-2 px-3 py-2.5">
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                  style={{ borderColor: mutedColor }}
                  aria-hidden
                />
                <CanvasRefInput
                  value={option}
                  onChange={(nextValue) => {
                    const next = [...options]
                    next[index] = nextValue
                    setOptions(next)
                  }}
                  onBlur={() => commitOptions(options, images)}
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                  style={{ color: textColor }}
                  placeholder="Option"
                  aria-label={`Option ${index + 1}`}
                  excludeFieldId={question.id_question}
                />
              </div>
            </div>
          )
        })}
      </div>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          commitOptions([...options, `Option ${options.length + 1}`], [...images, null])
        }}
        className="mt-3 text-sm font-medium underline-offset-2 hover:underline"
        style={{ color: accent }}
      >
        Ajouter une option
      </button>

      <ImagePickerModal
        open={pickerIndex != null}
        onClose={() => setPickerIndex(null)}
        title="Choisir une image"
        onSelect={(url) => {
          if (pickerIndex == null) return
          const nextImages = [...images]
          while (nextImages.length < options.length) nextImages.push(null)
          nextImages[pickerIndex] = url
          commitOptions(options, nextImages)
          setPickerIndex(null)
        }}
      />
    </div>
  )
}

function SwitchCanvasPreview({
  question,
  textColor,
  mutedColor,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const savedCaption = question.settings?.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const on = isSwitchDefaultOn(question.settings)
  const captionShown = captionFocused ? caption : savedCaption

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé du bouton Changer"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-4 flex items-center" onClick={(event) => event.stopPropagation()}>
        <span
          className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
            on ? 'bg-[#2563eb]' : 'bg-slate-300'
          }`}
          aria-hidden
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${
              on ? 'left-[1.375rem]' : 'left-0.5'
            }`}
          />
        </span>
      </div>
    </div>
  )
}

function CheckboxCanvasPreview({
  question,
  textColor,
  mutedColor,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const savedCaption = question.settings?.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const checked = isCheckboxDefaultOn(question.settings)
  const captionShown = captionFocused ? caption : savedCaption

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div className="min-w-0 pr-2 text-left">
      <div className="flex items-start gap-3">
        <span
          className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2"
          style={{
            borderColor: checked ? '#2563eb' : 'rgba(148, 163, 184, 0.7)',
            backgroundColor: checked ? '#2563eb' : 'transparent',
            color: '#fff',
          }}
          aria-hidden
        >
          {checked ? (
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
              <path
                d="M3.5 8.5 6.5 11.5 12.5 4.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : null}
        </span>
        <div className="min-w-0 flex-1">
          <CanvasRefInput
            value={label}
            onClick={(event) => event.stopPropagation()}
            onChange={setLabel}
            onBlur={() => {
              if (label !== question.texte_question) onCommitLabel(label)
            }}
            className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
            style={{ color: textColor }}
            placeholder="Tapez votre question ici"
            aria-label="Libellé de la case à cocher"
            excludeFieldId={question.id_question}
          />
          <CanvasRefInput
            value={captionShown}
            onClick={(event) => event.stopPropagation()}
            onFocus={() => {
              setCaptionFocused(true)
              setCaption(savedCaption)
            }}
            onChange={setCaption}
            onBlur={() => {
              setCaptionFocused(false)
              if (caption !== savedCaption) onCommitCaption(caption)
            }}
            className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
            style={{ color: mutedColor }}
            placeholder="Légende (optionnel)"
            aria-label="Légende"
            excludeFieldId={question.id_question}
          />
        </div>
      </div>
    </div>
  )
}

function MultiselectCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const savedCaption = question.settings?.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const options = question.options?.length ? question.options : DEFAULT_DROPDOWN_OPTIONS
  const previewText =
    question.settings?.defaultValue?.trim() ||
    question.placeholder?.trim() ||
    'Sélectionner…'
  const captionShown = captionFocused ? caption : savedCaption

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé de la sélection multiple"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
      >
        <span className="min-w-0 truncate text-base opacity-70">{previewText}</span>
        <ChevronDown size={18} className="shrink-0 opacity-60" style={{ color: mutedColor }} />
      </div>
      <p className="mt-2 text-xs" style={{ color: mutedColor }}>
        Modifier les options dans le panneau de droite
        {options.length ? ` · ${options.length} option${options.length > 1 ? 's' : ''}` : ''}
      </p>
    </div>
  )
}

function DropdownCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const savedCaption = question.settings?.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const options = question.options?.length ? question.options : DEFAULT_DROPDOWN_OPTIONS
  const previewText =
    question.settings?.defaultValue?.trim() ||
    question.placeholder?.trim() ||
    'Sélectionner…'
  const captionShown = captionFocused ? caption : savedCaption

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé du menu déroulant"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
        style={{
          borderColor: inputBorder,
          backgroundColor: inputBg,
          color: textColor,
        }}
      >
        <span className="min-w-0 truncate text-base opacity-70">{previewText}</span>
        <ChevronDown size={18} className="shrink-0 opacity-60" style={{ color: mutedColor }} />
      </div>
      <p className="mt-2 text-xs" style={{ color: mutedColor }}>
        Modifier les options dans le panneau de droite
        {options.length ? ` · ${options.length} option${options.length > 1 ? 's' : ''}` : ''}
        {allowOtherOption(question.settings) ? ` · + ${OTHER_OPTION_LABEL}` : ''}
      </p>
    </div>
  )
}

function RatingCanvasPreview({
  question,
  textColor,
  mutedColor,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const previewValue = resolveRatingDefault(settings)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Votre question…"
        aria-label="Libellé de l’évaluation"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-4" onClick={(event) => event.stopPropagation()}>
        <StarRatingInput
          value={previewValue}
          maxStars={resolveStarCount(settings)}
          starColor={resolveStarColor(settings)}
          allowHalf={allowHalfStars(settings)}
          editable={false}
          size={30}
        />
      </div>
    </div>
  )
}

function SliderCanvasPreview({
  question,
  textColor,
  mutedColor,
  canvasBg,
  accentColor,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  canvasBg?: string
  accentColor?: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const preview = resolveSliderDefault(settings)
  const previewRaw = preview != null ? serializeSliderValue(preview) : ''

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Votre question…"
        aria-label="Libellé du curseur"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-4" onClick={(event) => event.stopPropagation()}>
        <SliderInput
          value={previewRaw}
          settings={settings}
          onChange={() => undefined}
          textColor={textColor}
          mutedColor={mutedColor}
          canvasBg={canvasBg}
          fillColor={accentColor ?? '#2563eb'}
          editable={false}
          showClear={false}
        />
      </div>
    </div>
  )
}

function OpinionScaleCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  accentColor,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  accentColor?: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const preview = resolveOpinionDefault(settings)
  const previewRaw = preview != null ? serializeOpinionValue(preview) : ''

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Votre question…"
        aria-label="Libellé de l’échelle d’opinion"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-4" onClick={(event) => event.stopPropagation()}>
        <OpinionScaleInput
          value={previewRaw}
          settings={settings}
          onChange={() => undefined}
          textColor={textColor}
          mutedColor={mutedColor}
          borderColor={inputBorder}
          buttonBg={accentColor ?? '#f5e6c8'}
          buttonText="#0f172a"
          inputBg={inputBg}
          editable={false}
        />
      </div>
    </div>
  )
}

function SubmissionPickerCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé du sélecteur de soumissions"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-4" onClick={(event) => event.stopPropagation()}>
        <SubmissionPickerInput
          value=""
          settings={settings}
          onChange={() => undefined}
          textColor={textColor}
          mutedColor={mutedColor}
          borderColor={inputBorder}
          inputBg={inputBg}
          editable={false}
          showInfoBanner
        />
      </div>
    </div>
  )
}

function SubformCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé du sous-formulaire"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-4" onClick={(event) => event.stopPropagation()}>
        <SubformInput
          value=""
          settings={settings}
          onChange={() => undefined}
          textColor={textColor}
          mutedColor={mutedColor}
          borderColor={inputBorder}
          inputBg={inputBg}
          editable={false}
          showInfoBanner
        />
      </div>
    </div>
  )
}

function TableCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
  onRequestAddColumn,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
  onRequestAddColumn: () => void
}) {
  const settings = question.settings ?? {}
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé du tableau"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div className="mt-4" onClick={(event) => event.stopPropagation()}>
        <TableInput
          value=""
          settings={settings}
          onChange={() => undefined}
          textColor={textColor}
          mutedColor={mutedColor}
          borderColor={inputBorder}
          inputBg={inputBg}
          editable={false}
          showEmptyPrompt
          onRequestAddColumn={onRequestAddColumn}
        />
      </div>
    </div>
  )
}

function RankingCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  accentColor,
  onCommitLabel,
  onCommitCaption,
  onCommitOptions,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  accentColor?: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
  onCommitOptions: (options: string[]) => void
}) {
  const settings = question.settings ?? {}
  const accent = accentColor ?? '#2563eb'
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const [options, setOptions] = useState(() => resolveRankingOptions(question.options))
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])
  useEffect(() => {
    setOptions(resolveRankingOptions(question.options))
  }, [question.options])

  function commitOptions(next: string[]) {
    const finalOptions = resolveRankingOptions(next)
    setOptions(finalOptions)
    onCommitOptions(finalOptions)
  }

  function moveOption(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= options.length || to >= options.length) {
      return
    }
    const next = [...options]
    const [removed] = next.splice(from, 1)
    next.splice(to, 0, removed!)
    commitOptions(next)
  }

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Votre question…"
        aria-label="Libellé du classement"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />

      {isDynamicRankingOptions(settings) ? (
        <div
          className="mt-4 flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-3 text-left text-sky-900"
          onClick={(event) => event.stopPropagation()}
        >
          <span
            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500 text-xs font-bold text-white"
            aria-hidden
          >
            i
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Options dynamiques activées</p>
            <p className="mt-0.5 text-sm opacity-90">
              {settings.dynamicOptionsSource?.trim()
                ? 'Les options proviennent de la source choisie dans les paramètres.'
                : 'Choisissez d’où proviennent les options (paramètres → Avancé).'}
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-col gap-2">
        {options.map((option, index) => (
          <div
            key={`rank-${index}`}
            draggable
            onDragStart={(event) => {
              event.stopPropagation()
              setDragIndex(index)
              event.dataTransfer.effectAllowed = 'move'
            }}
            onDragOver={(event) => {
              event.preventDefault()
              event.stopPropagation()
            }}
            onDrop={(event) => {
              event.preventDefault()
              event.stopPropagation()
              if (dragIndex == null) return
              moveOption(dragIndex, index)
              setDragIndex(null)
            }}
            onDragEnd={() => setDragIndex(null)}
            className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
            style={{
              borderColor: inputBorder,
              backgroundColor: inputBg,
              color: textColor,
              opacity: dragIndex === index ? 0.6 : 1,
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <span
              className="inline-flex shrink-0 cursor-grab text-slate-400 active:cursor-grabbing"
              style={{ color: mutedColor }}
              aria-hidden
            >
              <GripVertical size={16} strokeWidth={2} />
            </span>
            <CanvasRefInput
              value={option}
              onChange={(nextValue) => {
                const next = [...options]
                next[index] = nextValue
                setOptions(next)
              }}
              onBlur={() => commitOptions(options)}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              style={{ color: textColor }}
              placeholder="Option"
              aria-label={`Option ${index + 1}`}
              excludeFieldId={question.id_question}
            />
            {options.length > 1 ? (
              <button
                type="button"
                onClick={() => commitOptions(options.filter((_, i) => i !== index))}
                className="shrink-0 text-xs text-slate-400 hover:text-rose-500"
                aria-label="Supprimer l’option"
              >
                ✕
              </button>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-medium">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            commitOptions([...options, `Option ${options.length + 1}`])
          }}
          className="underline-offset-2 hover:underline"
          style={{ color: accent }}
        >
          Ajouter une option
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            setBulkText(options.join('\n'))
            setBulkOpen(true)
          }}
          className="underline-offset-2 hover:underline"
          style={{ color: accent }}
        >
          Ajout en vrac
        </button>
      </div>

      {bulkOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={(event) => {
            event.stopPropagation()
            setBulkOpen(false)
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-sm font-semibold text-slate-900">Ajout en vrac</p>
            <p className="mt-1 text-xs text-slate-500">Une option par ligne.</p>
            <textarea
              value={bulkText}
              onChange={(event) => setBulkText(event.target.value)}
              rows={8}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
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
                  commitOptions(parseBulkOptions(bulkText))
                  setBulkOpen(false)
                }}
                className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              >
                Appliquer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function MultipleChoiceCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  accentColor,
  onCommitLabel,
  onCommitCaption,
  onCommitOptions,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  accentColor?: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
  onCommitOptions: (options: string[], optionValues: string[]) => void
}) {
  const settings = question.settings ?? {}
  const choiceStyle = resolveChoiceStyle(settings)
  const layout = resolveChoiceOptionsLayout(settings)
  const showOther = allowOtherOption(settings)
  const accent = accentColor ?? '#2563eb'
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const [options, setOptions] = useState(
    question.options?.length ? question.options : DEFAULT_MULTIPLE_CHOICE_OPTIONS,
  )
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])
  useEffect(() => {
    setOptions(question.options?.length ? question.options : DEFAULT_MULTIPLE_CHOICE_OPTIONS)
  }, [question.options])

  function commitOptions(next: string[]) {
    const cleaned = next.map((item) => item.trim()).filter(Boolean)
    const finalOptions = cleaned.length > 0 ? cleaned : DEFAULT_MULTIPLE_CHOICE_OPTIONS
    setOptions(finalOptions)
    onCommitOptions(
      finalOptions,
      syncOptionValues(finalOptions, options, settings.optionValues),
    )
  }

  const layoutClass =
    layout === 'two'
      ? 'grid grid-cols-2 gap-2'
      : layout === 'wrap'
        ? 'flex flex-wrap gap-2'
        : 'flex flex-col gap-2'

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Votre question…"
        aria-label="Libellé du choix multiple"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />

      <div className={`mt-4 ${layoutClass}`}>
        {options.map((option, index) => (
          <div
            key={`${index}-${option}`}
            className={`flex items-center gap-2 ${
              choiceStyle === 'bubble'
                ? 'rounded-full border px-3 py-2'
                : 'rounded-xl border px-3 py-2.5'
            }`}
            style={{
              borderColor: inputBorder,
              backgroundColor: inputBg,
              color: textColor,
              ...(layout === 'wrap' ? { minWidth: '8rem' } : null),
            }}
            onClick={(event) => event.stopPropagation()}
          >
            {choiceStyle === 'standard' ? (
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                style={{ borderColor: mutedColor }}
                aria-hidden
              />
            ) : null}
            <CanvasRefInput
              value={option}
              onChange={(nextValue) => {
                const next = [...options]
                next[index] = nextValue
                setOptions(next)
              }}
              onBlur={() => commitOptions(options)}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              style={{ color: textColor }}
              placeholder="Option"
              aria-label={`Option ${index + 1}`}
              excludeFieldId={question.id_question}
            />
            {options.length > 1 ? (
              <button
                type="button"
                onClick={() => commitOptions(options.filter((_, i) => i !== index))}
                className="shrink-0 text-xs text-slate-400 hover:text-rose-500"
                aria-label="Supprimer l’option"
              >
                ✕
              </button>
            ) : null}
          </div>
        ))}
        {showOther ? (
          <div
            className={`flex items-center gap-2 ${
              choiceStyle === 'bubble'
                ? 'rounded-full border px-3 py-2'
                : 'rounded-xl border px-3 py-2.5'
            }`}
            style={{
              borderColor: inputBorder,
              backgroundColor: inputBg,
              color: mutedColor,
            }}
          >
            {choiceStyle === 'standard' ? (
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                style={{ borderColor: mutedColor }}
                aria-hidden
              />
            ) : null}
            <span className="text-sm">{OTHER_OPTION_LABEL}</span>
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-medium">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            commitOptions([...options, `Option ${options.length + 1}`])
          }}
          className="underline-offset-2 hover:underline"
          style={{ color: accent }}
        >
          Ajouter une option
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            setBulkText(options.join('\n'))
            setBulkOpen(true)
          }}
          className="underline-offset-2 hover:underline"
          style={{ color: accent }}
        >
          Ajout en vrac
        </button>
      </div>

      {bulkOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={(event) => {
            event.stopPropagation()
            setBulkOpen(false)
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-sm font-semibold text-slate-900">Ajout en vrac</p>
            <p className="mt-1 text-xs text-slate-500">
              Une option par ligne.
            </p>
            <textarea
              value={bulkText}
              onChange={(event) => setBulkText(event.target.value)}
              rows={8}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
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
                  commitOptions(parseBulkOptions(bulkText))
                  setBulkOpen(false)
                }}
                className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              >
                Appliquer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}


function CheckboxesCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  accentColor,
  onCommitLabel,
  onCommitCaption,
  onCommitOptions,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  accentColor?: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
  onCommitOptions: (options: string[], optionValues: string[]) => void
}) {
  const settings = question.settings ?? {}
  const layout = resolveChoiceOptionsLayout(settings)
  const showOther = allowOtherOption(settings)
  const accent = accentColor ?? '#2563eb'
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const [options, setOptions] = useState(
    question.options?.length ? question.options : DEFAULT_MULTIPLE_CHOICE_OPTIONS,
  )
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])
  useEffect(() => {
    setOptions(question.options?.length ? question.options : DEFAULT_MULTIPLE_CHOICE_OPTIONS)
  }, [question.options])

  function commitOptions(next: string[]) {
    const cleaned = next.map((item) => item.trim()).filter(Boolean)
    const finalOptions = cleaned.length > 0 ? cleaned : DEFAULT_MULTIPLE_CHOICE_OPTIONS
    setOptions(finalOptions)
    onCommitOptions(
      finalOptions,
      syncOptionValues(finalOptions, options, settings.optionValues),
    )
  }

  const layoutClass =
    layout === 'two'
      ? 'grid grid-cols-2 gap-2'
      : layout === 'wrap'
        ? 'flex flex-wrap gap-2'
        : 'flex flex-col gap-2'

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé des cases à cocher"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />

      <div className={`mt-4 ${layoutClass}`}>
        {options.map((option, index) => (
          <div
            key={`${index}-${option}`}
            className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
            style={{
              borderColor: inputBorder,
              backgroundColor: inputBg,
              color: textColor,
              ...(layout === 'wrap' ? { minWidth: '8rem' } : null),
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <span
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
              style={{ borderColor: mutedColor }}
              aria-hidden
            />
            <CanvasRefInput
              value={option}
              onChange={(nextValue) => {
                const next = [...options]
                next[index] = nextValue
                setOptions(next)
              }}
              onBlur={() => commitOptions(options)}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              style={{ color: textColor }}
              placeholder="Option"
              aria-label={`Option ${index + 1}`}
              excludeFieldId={question.id_question}
            />
            {options.length > 1 ? (
              <button
                type="button"
                onClick={() => commitOptions(options.filter((_, i) => i !== index))}
                className="shrink-0 text-xs text-slate-400 hover:text-rose-500"
                aria-label="Supprimer l’option"
              >
                ✕
              </button>
            ) : null}
          </div>
        ))}
        {showOther ? (
          <div
            className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
            style={{
              borderColor: inputBorder,
              backgroundColor: inputBg,
              color: mutedColor,
            }}
          >
            <span
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
              style={{ borderColor: mutedColor }}
              aria-hidden
            />
            <span className="text-sm">{OTHER_OPTION_LABEL}</span>
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-medium">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            commitOptions([...options, `Option ${options.length + 1}`])
          }}
          className="underline-offset-2 hover:underline"
          style={{ color: accent }}
        >
          Ajouter une option
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            setBulkText(options.join('\n'))
            setBulkOpen(true)
          }}
          className="underline-offset-2 hover:underline"
          style={{ color: accent }}
        >
          Ajout en vrac
        </button>
      </div>

      {bulkOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={(event) => {
            event.stopPropagation()
            setBulkOpen(false)
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-sm font-semibold text-slate-900">Ajout en vrac</p>
            <p className="mt-1 text-xs text-slate-500">Une option par ligne.</p>
            <textarea
              value={bulkText}
              onChange={(event) => setBulkText(event.target.value)}
              rows={8}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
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
                  commitOptions(parseBulkOptions(bulkText))
                  setBulkOpen(false)
                }}
                className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              >
                Appliquer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}






function DateRangeCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const startPlaceholder = resolveStartPlaceholder(settings)
  const endPlaceholder = resolveEndPlaceholder(settings)
  const startDefault = resolveDefaultStartDate(settings)
  const endDefault = resolveDefaultEndDate(settings)
  const startDisplay = startDefault
    ? formatIsoForDisplay(startDefault, settings)
    : startPlaceholder
  const endDisplay = endDefault
    ? formatIsoForDisplay(endDefault, settings)
    : endPlaceholder

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div
      className={`min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Date"
        aria-label="Libellé de la période couverte"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex items-center gap-2 overflow-hidden rounded-xl border px-4 py-3 text-sm"
        style={{ borderColor: inputBorder, backgroundColor: inputBg }}
        onClick={(event) => event.stopPropagation()}
      >
        <span
          className="min-w-0 flex-1 truncate"
          style={{ color: startDefault ? textColor : mutedColor }}
        >
          {startDisplay}
        </span>
        <span className="shrink-0 opacity-70" style={{ color: mutedColor }} aria-hidden>
          →
        </span>
        <span
          className="min-w-0 flex-1 truncate"
          style={{ color: endDefault ? textColor : mutedColor }}
        >
          {endDisplay}
        </span>
        <Calendar size={16} strokeWidth={2} style={{ color: mutedColor }} aria-hidden />
      </div>
    </div>
  )
}

function TimeCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
  onCommitDefaultValue,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
  onCommitDefaultValue: (defaultValue: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const captionShown = captionFocused ? caption : savedCaption
  const placeholder = resolveTimePlaceholder(settings, question.placeholder)
  const selectedHHMM = normalizeTimeToHHMM(settings.defaultValue ?? '') ?? ''
  const defaultDisplay = resolveTimeDisplayValue(settings.defaultValue, settings)
  const hasDefault = Boolean(defaultDisplay)
  const step = resolveTimeStepMinutes(settings)
  const timeOptions = useMemo(
    () => buildTimeOptions(step).filter((option) => isTimeInRange(option, settings)),
    [step, settings.minTime, settings.maxTime, settings.timeStepMinutes],
  )

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  useEffect(() => {
    if (!open) return
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  useEffect(() => {
    if (!open || !selectedHHMM || !listRef.current) return
    const active = listRef.current.querySelector<HTMLElement>(`[data-time="${selectedHHMM}"]`)
    active?.scrollIntoView({ block: 'nearest' })
  }, [open, selectedHHMM])

  return (
    <div
      ref={rootRef}
      className={`relative min-w-0 pr-2 text-left ${settings.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Heure"
        aria-label="Libellé du sélecteur d'heure"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <button
        type="button"
        className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm"
        style={{ borderColor: inputBorder, backgroundColor: inputBg }}
        onClick={(event) => {
          event.stopPropagation()
          setOpen((value) => !value)
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span
          className="min-w-0 flex-1 truncate"
          style={{ color: hasDefault ? textColor : mutedColor }}
        >
          {hasDefault ? defaultDisplay : placeholder}
        </span>
        <ChevronDown size={14} strokeWidth={2} style={{ color: mutedColor }} aria-hidden />
      </button>
      {open ? (
        <div
          ref={listRef}
          role="listbox"
          className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-xl border py-1 shadow-xl"
          style={{
            borderColor: inputBorder,
            backgroundColor: inputBg,
            color: textColor,
          }}
          onClick={(event) => event.stopPropagation()}
        >
          {timeOptions.map((option) => {
            const selected = option === selectedHHMM
            return (
              <button
                key={option}
                type="button"
                role="option"
                data-time={option}
                aria-selected={selected}
                className="flex w-full items-center px-4 py-2 text-left text-sm transition hover:opacity-90"
                style={{
                  backgroundColor: selected ? 'rgba(255,255,255,0.12)' : 'transparent',
                }}
                onClick={() => {
                  onCommitDefaultValue(formatTimeForDisplay(option, settings))
                  setOpen(false)
                }}
              >
                {formatTimeForDisplay(option, settings)}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function DateTimeCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const datePlaceholder = resolveDateFormatPlaceholder(settings, null)
  const parsed = parseDateTimeValue(settings.defaultValue)
  const dateDisplay = parsed
    ? formatIsoForDisplay(parsed.date, settings)
    : datePlaceholder
  const timeDisplay = parsed ? formatTimeForDisplay(parsed.time, settings) : ''

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Date"
        aria-label="Libellé du sélecteur date et heure"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="mt-3 flex overflow-hidden rounded-xl border"
        style={{ borderColor: inputBorder, backgroundColor: inputBg }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 px-4 py-3 text-sm">
          <span
            className="min-w-0 flex-1 truncate"
            style={{ color: parsed ? textColor : mutedColor }}
          >
            {dateDisplay}
          </span>
          <Calendar size={16} strokeWidth={2} style={{ color: mutedColor }} aria-hidden />
        </div>
        <div
          className="flex w-28 shrink-0 items-center justify-between gap-1 border-l px-3 py-3 text-sm"
          style={{ borderColor: inputBorder, color: parsed ? textColor : mutedColor }}
        >
          <span className="truncate">{timeDisplay || '—'}</span>
          <ChevronDown size={14} strokeWidth={2} style={{ color: mutedColor }} aria-hidden />
        </div>
      </div>
    </div>
  )
}

function DateCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  onCommitLabel,
  onCommitCaption,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
}) {
  const settings = question.settings ?? {}
  const savedCaption = settings.caption ?? ''
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(savedCaption)
  const [captionFocused, setCaptionFocused] = useState(false)
  const captionShown = captionFocused ? caption : savedCaption
  const placeholder = resolveDateFormatPlaceholder(settings, question.placeholder)
  const defaultDisplay = formatIsoForDisplay(settings.defaultValue, settings)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => {
    if (!captionFocused) setCaption(savedCaption)
  }, [savedCaption, captionFocused])

  return (
    <div className="min-w-0 pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Date"
        aria-label="Libellé du sélecteur de date"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={captionShown}
        onClick={(event) => event.stopPropagation()}
        onFocus={() => {
          setCaptionFocused(true)
          setCaption(savedCaption)
        }}
        onChange={setCaption}
        onBlur={() => {
          setCaptionFocused(false)
          if (caption !== savedCaption) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />
      <div
        className="relative mt-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="flex w-full items-center rounded-xl border px-4 py-3 text-left text-sm"
          style={{
            backgroundColor: inputBg,
            borderColor: inputBorder,
            color: defaultDisplay ? textColor : mutedColor,
          }}
        >
          <span className="min-w-0 flex-1 truncate">
            {defaultDisplay || placeholder}
          </span>
          <Calendar size={16} strokeWidth={2} style={{ color: mutedColor }} aria-hidden />
        </div>
      </div>
    </div>
  )
}

function ChoiceMatrixCanvasPreview({
  question,
  textColor,
  mutedColor,
  inputBg,
  inputBorder,
  accentColor,
  onCommitLabel,
  onCommitCaption,
  onCommitRows,
  onCommitColumns,
}: {
  question: FormQuestion
  textColor: string
  mutedColor: string
  inputBg: string
  inputBorder: string
  accentColor?: string
  onCommitLabel: (label: string) => void
  onCommitCaption: (caption: string) => void
  onCommitRows: (rows: string[]) => void
  onCommitColumns: (columns: string[]) => void
}) {
  const settings = question.settings ?? {}
  const multi = allowMatrixMultiple(settings)
  const accent = accentColor ?? '#2563eb'
  const [label, setLabel] = useState(question.texte_question)
  const [caption, setCaption] = useState(settings.caption ?? '')
  const [rows, setRows] = useState(resolveMatrixRows(question.options))
  const [columns, setColumns] = useState(resolveMatrixColumns(settings))
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  useEffect(() => setLabel(question.texte_question), [question.texte_question])
  useEffect(() => setCaption(settings.caption ?? ''), [settings.caption])
  useEffect(() => setRows(resolveMatrixRows(question.options)), [question.options])
  useEffect(() => setColumns(resolveMatrixColumns(settings)), [settings.matrixColumns])

  function commitRows(next: string[]) {
    const cleaned = next.map((item) => item.trim()).filter(Boolean)
    const finalRows = cleaned.length > 0 ? cleaned : DEFAULT_MATRIX_ROWS
    setRows(finalRows)
    onCommitRows(finalRows)
  }

  function commitColumns(next: string[]) {
    const cleaned = next.map((item) => item.trim()).filter(Boolean)
    const finalCols = cleaned.length > 0 ? cleaned : DEFAULT_MATRIX_COLUMNS
    setColumns(finalCols)
    onCommitColumns(finalCols)
  }

  function moveRow(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return
    const next = [...rows]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item!)
    commitRows(next)
  }

  return (
    <div className="min-w-0 overflow-x-auto pr-2 text-left">
      <CanvasRefInput
        value={label}
        onClick={(event) => event.stopPropagation()}
        onChange={setLabel}
        onBlur={() => {
          if (label !== question.texte_question) onCommitLabel(label)
        }}
        className="w-full bg-transparent text-lg font-semibold outline-none placeholder:opacity-40"
        style={{ color: textColor }}
        placeholder="Tapez votre question ici"
        aria-label="Libellé de la matrice"
        excludeFieldId={question.id_question}
      />
      <CanvasRefInput
        value={caption}
        onClick={(event) => event.stopPropagation()}
        onChange={setCaption}
        onBlur={() => {
          if (caption !== (settings.caption ?? '')) onCommitCaption(caption)
        }}
        className="mt-1 w-full bg-transparent text-sm outline-none placeholder:opacity-50"
        style={{ color: mutedColor }}
        placeholder="Légende (optionnel)"
        aria-label="Légende"
        excludeFieldId={question.id_question}
      />

      <div className="mt-4 min-w-[28rem]">
        <div
          className="mb-2 grid items-center gap-2"
          style={{ gridTemplateColumns: `minmax(8rem, 1.2fr) repeat(${columns.length}, minmax(4rem, 1fr))` }}
        >
          <span />
          {columns.map((column, index) => (
            <div key={`col-${index}`} className="relative flex items-center justify-center gap-1">
              <CanvasRefInput
                value={column}
                onClick={(event) => event.stopPropagation()}
                onChange={(nextValue) => {
                  const next = [...columns]
                  next[index] = nextValue
                  setColumns(next)
                }}
                onBlur={() => commitColumns(columns)}
                className="w-full bg-transparent text-center text-sm italic outline-none placeholder:opacity-40"
                style={{ color: textColor }}
                aria-label={`Colonne ${index + 1}`}
                excludeFieldId={question.id_question}
              />
              {columns.length > 1 ? (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    commitColumns(columns.filter((_, i) => i !== index))
                  }}
                  className="absolute -right-1 -top-2 text-[10px] text-slate-400 hover:text-rose-500"
                  aria-label="Supprimer la colonne"
                >
                  ✕
                </button>
              ) : null}
            </div>
          ))}
        </div>

        <div className="space-y-2">
          {rows.map((row, rowIndex) => (
            <div
              key={`row-${rowIndex}`}
              draggable
              onDragStart={(event) => {
                event.stopPropagation()
                setDragIndex(rowIndex)
              }}
              onDragOver={(event) => {
                event.preventDefault()
                event.stopPropagation()
              }}
              onDrop={(event) => {
                event.preventDefault()
                event.stopPropagation()
                if (dragIndex != null) moveRow(dragIndex, rowIndex)
                setDragIndex(null)
              }}
              onDragEnd={() => setDragIndex(null)}
              className="grid items-center gap-2 rounded-xl border px-2 py-2"
              style={{
                gridTemplateColumns: `minmax(8rem, 1.2fr) repeat(${columns.length}, minmax(4rem, 1fr))`,
                borderColor: inputBorder,
                backgroundColor: inputBg,
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <GripVertical size={14} className="shrink-0 opacity-50" style={{ color: mutedColor }} />
                <CanvasRefInput
                  value={row}
                  onChange={(nextValue) => {
                    const next = [...rows]
                    next[rowIndex] = nextValue
                    setRows(next)
                  }}
                  onBlur={() => commitRows(rows)}
                  className="min-w-0 flex-1 bg-transparent text-sm italic outline-none"
                  style={{ color: textColor }}
                  aria-label={`Ligne ${rowIndex + 1}`}
                  excludeFieldId={question.id_question}
                />
                {rows.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => commitRows(rows.filter((_, i) => i !== rowIndex))}
                    className="shrink-0 text-xs text-slate-400 hover:text-rose-500"
                    aria-label="Supprimer la ligne"
                  >
                    ✕
                  </button>
                ) : null}
              </div>
              {columns.map((_, colIndex) => (
                <div key={`cell-${rowIndex}-${colIndex}`} className="flex justify-center">
                  <span
                    className={`h-4 w-4 border ${
                      multi ? 'rounded' : 'rounded-full'
                    }`}
                    style={{ borderColor: mutedColor }}
                    aria-hidden
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-medium">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            commitRows([...rows, `Ligne ${rows.length + 1}`])
          }}
          className="underline-offset-2 hover:underline"
          style={{ color: accent }}
        >
          Ajouter une ligne
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            commitColumns([...columns, `Col ${columns.length + 1}`])
          }}
          className="underline-offset-2 hover:underline"
          style={{ color: accent }}
        >
          Ajouter une colonne
        </button>
      </div>
    </div>
  )
}
