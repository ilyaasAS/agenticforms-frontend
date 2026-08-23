import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Calendar, ChevronDown, ChevronLeft, Clock, Globe, GripVertical, Link as LinkIcon, Mail, MapPin, Mic, Palette, Phone, Square, User, Video } from 'lucide-react'
import { fetchMe } from '../../api/authApi'
import { toUserFacingErrorMessage } from '../../api/client'
import { getFormDraftPreview } from '../../api/formApi'
import {
  contactEnrichmentToRecord,
  contactFromProfile,
  type ContactEnrichment,
} from '../../forms/contactEnrichment'
import {
  abandonFormLoginProgress,
  checkFormLoginResumeStatus,
  clearPublicSessionId,
  getOrCreatePublicSessionId,
  getPublicForm,
  setPublicSessionId,
  submitPublicForm,
  upsertPublicFormSession,
  type FormLoginResumeStatus,
  type PublicForm,
  type PublicFormField,
} from '../../api/publicFormApi'
import { useWorkspace } from '../../workspace/WorkspaceContext'
import { getTheme, type FormThemeId } from '../dashboard/forms/formData'
import { applyTemplatesToPublicField, resolveCoverButtonText, resolveTemplateTokens, type CoverButtonResolveContext } from '../builder/cover/coverButtonText'
import { answersToEvalMap, evaluateCalculations } from '../../forms/calcEvaluate'
import { normalizeCalculations } from '../../forms/formMapper'
import { coverMediaObjectStyle } from '../builder/cover/coverImagePosition'
import { SafeCoverImage } from '../builder/cover/SafeCoverImage'
import { resolveNextPageId } from '../../forms/logicEvaluate'
import {
  evaluateVisibilityNode,
  isElementVisible,
  parseVisibilityLogic,
  visibilityLogicHasRules,
  type VisibilityEvalContext,
} from '../../forms/visibilityLogic'
import {
  destinationFromEndingConfig,
  navigateFormStep,
} from '../../forms/navigateFormStep'
import type { LogicRule } from '../builder/logic/types'
import {
  normalizeEndingConfig,
  type EndingBlock,
} from '../builder/ending/endingTypes'
import {
  normalizeCanvasOrder,
  normalizeContentBlocks,
} from '../builder/fields/formEndingBridge'
import {
  FormProgressBarView,
  normalizeProgressBar,
} from '../builder/progress/FormProgressBarView'
import { PublicEndingBlockView } from './PublicEndingBlockView'
import { ReviewPageView } from '../builder/review/ReviewPageView'
import {
  clearStoredLoginEmail,
  clearStoredPasswordLogin,
  getLoginConfigForPage,
  LoginLimitView,
  LoginPasswordPublicView,
  LoginPublicView,
  LoginResumeView,
  readStoredLoginEmail,
  readStoredPasswordLogin,
} from '../builder/login'
import {
  SchedulingPublicView,
  isSchedulingSlotField,
  parseSchedulingMeta,
} from '../builder/scheduling'
import {
  isSchedulingBookingInPast,
  nativeLocationLabel,
  parseSchedulingBookingAnswer,
} from '../builder/scheduling/schedulingMeta'
import { normalizePaymentConfig } from '../builder/payment/paymentTypes'
import { PaymentReceiptCard } from '../builder/payment/PaymentReceiptCard'
import { PublicPaymentCheckout } from '../builder/payment/PublicPaymentCheckout'
import {
  buildReviewRowsFromPublicFields,
  getReviewConfigForPage,
} from '../builder/review/buildReviewRows'
import {
  ADDRESS_COUNTRIES,
  missingRequiredAddressSubfields,
  parseAddressValue,
  resolveAddressRequiredSubfields,
  serializeAddressValue,
  type AddressValue,
} from '../builder/fields/addressField'
import { RecaptchaWidget } from '../builder/fields/RecaptchaWidget'
import { resolveCaptchaVersion } from '../builder/fields/captchaField'
import {
  parseLocationValue,
  resolveLocationButtonLabel,
  serializeLocationValue,
} from '../builder/fields/locationField'
import {
  formatVoiceDuration,
  blobToDataUrl,
  encodeWavBlob,
  isUsableAudioBlob,
  parseVoiceValue,
  resolveVoiceButtonLabel,
  serializeVoiceValue,
} from '../builder/fields/voiceField'
import { VoiceAudioPlayer } from '../builder/fields/VoiceAudioPlayer'
import {
  DEFAULT_DROPDOWN_OPTIONS,
  DEFAULT_MULTIPLE_CHOICE_OPTIONS,
  OTHER_OPTION_LABEL,
  allowOtherOption,
  isOtherSelectedValue,
  otherFreeText,
  resolveChoiceOptionsLayout,
  resolveChoiceStyle,
  resolveOptionSubmitValue,
  serializeOtherValue,
  shouldRandomizeOptions,
  shuffleOptions,
} from '../builder/fields/multipleChoiceField'
import {
  DEFAULT_PICTURE_CHOICE_OPTIONS,
  allowMultiplePictures,
  placeholderGradient,
  resolveImageHeight,
  resolveOptionBgColor,
  resolveOptionImages,
  resolvePictureLayout,
} from '../builder/fields/pictureChoiceField'
import {
  isSwitchDefaultOn,
  isSwitchOn,
  resolveSwitchOffValue,
  resolveSwitchOnValue,
} from '../builder/fields/switchField'
import {
  isCheckboxDefaultOn,
  isCheckboxOn,
  resolveCheckboxOnValue,
} from '../builder/fields/checkboxField'
import {
  allowMatrixMultiple,
  isMatrixAnswerComplete,
  parseMatrixAnswer,
  resolveMatrixColumns,
  resolveMatrixRows,
  serializeMatrixAnswer,
  type MatrixAnswer,
} from '../builder/fields/choiceMatrixField'
import {
  isDateInRange,
  normalizeDateInput,
  resolveDateFormatPlaceholder,
  resolveMaxDate,
  resolveMinDate,
} from '../builder/fields/dateField'
import {
  buildTimeOptions,
  formatTimeForDisplay,
  isTimeInRange,
  normalizeTimeToHHMM,
  parseDateTimeValue,
  resolveTimeStepMinutes,
  serializeDateTimeValue,
} from '../builder/fields/dateTimeField'
import { resolveTimePlaceholder } from '../builder/fields/timeField'
import { resolveTextareaRows } from '../builder/fields/longAnswerField'
import { RichTextEditor } from '../builder/fields/RichTextEditor'
import {
  isRichTextEmpty,
  normalizeEditableRichTextHtml,
  sanitizeRichTextHtml,
} from '../builder/fields/richTextField'
import {
  currencySymbolFor,
  formatConvertedCurrencyLine,
  parseCurrencyAmount,
  resolveCurrencyCode,
} from '../builder/fields/currencyField'
import {
  buildPhoneDefaultAnswer,
  parsePhoneValue,
  phoneCountryMeta,
  PHONE_COUNTRIES,
  resolveHideCountrySelection,
  resolvePhoneCountry,
  resolvePhoneDefaultCountryEnabled,
  serializePhoneValue,
} from '../builder/fields/phoneField'
import {
  resolveSectionCollapsible,
  resolveSectionColor,
} from '../builder/fields/sectionCollapseField'
import { isValidUrlValue, resolveUrlErrorMessage } from '../builder/fields/urlField'
import {
  isValidHexColor,
  normalizeHexColor,
  resolveColorErrorMessage,
} from '../builder/fields/colorField'
import {
  parseFileUploadValue,
  resolveFileErrorMessage,
  resolveMinFiles,
  resolveMaxFiles,
} from '../builder/fields/fileField'
import { FileUploadInput } from '../builder/fields/FileUploadInput'
import {
  parseSignatureValue,
  resolveSignatureErrorMessage,
} from '../builder/fields/signatureField'
import { SignatureInput } from '../builder/fields/SignatureInput'
import {
  isCompleteRanking,
  isDynamicRankingOptions,
  parseDynamicOptionsFieldId,
  parseRankingValue,
  resolveEffectiveRankingOptions,
  resolveRankingErrorMessage,
  serializeRankingValue,
  shouldRandomizeRanking,
} from '../builder/fields/rankingField'
import { StarRatingInput } from '../builder/fields/StarRatingInput'
import {
  allowHalfStars,
  isRatingEditable,
  isValidRatingValue,
  parseRatingValue,
  resolveRatingErrorMessage,
  resolveStarColor,
  resolveStarCount,
  serializeRatingValue,
} from '../builder/fields/ratingField'
import { SliderInput } from '../builder/fields/SliderInput'
import {
  isValidSliderValue,
  resolveSliderErrorMessage,
} from '../builder/fields/sliderField'
import { OpinionScaleInput } from '../builder/fields/OpinionScaleInput'
import {
  isValidOpinionValue,
  resolveOpinionErrorMessage,
} from '../builder/fields/opinionScaleField'
import { SubmissionPickerInput } from '../builder/fields/SubmissionPickerInput'
import {
  isValidPickerValue,
  resolvePickerErrorMessage,
} from '../builder/fields/submissionPickerField'
import { SubformInput } from '../builder/fields/SubformInput'
import {
  isValidSubformValue,
  resolveSubformErrorMessage,
} from '../builder/fields/subformField'
import { TableInput } from '../builder/fields/TableInput'
import {
  isValidTableValue,
  resolveTableErrorMessage,
} from '../builder/fields/tableField'
import {
  listPublicPickerRecords,
  type PublicPickerRecord,
} from '../../api/publicFormApi'
import {
  isValidDateRangeOrder,
  parseDateRangeValue,
  resolveDefaultEndDate,
  resolveDefaultStartDate,
  resolveEndPlaceholder,
  resolveStartPlaceholder,
  serializeDateRangeValue,
} from '../builder/fields/dateRangeField'
import { FormPreviewBar, type PreviewViewport } from './FormPreviewBar'
import confetti from 'canvas-confetti'

type FlowStep =
  | { kind: 'block'; block: EndingBlock }
  | { kind: 'field'; field: PublicFormField }

type Step = 'cover' | 'fields' | 'thanks' | 'login-resume' | 'login-limit'

type Answers = Record<number, string>

/** Fillout : la page Connexion est toujours en tête du flux public. */
function normalizePublicPagesOrder<T extends { type?: string | null }>(pages: T[]): T[] {
  const loginIndex = pages.findIndex((page) => page.type === 'login')
  if (loginIndex <= 0) return pages
  const next = [...pages]
  const [loginPage] = next.splice(loginIndex, 1)
  next.unshift(loginPage)
  return next
}

function resolveSettingsDefaultValue(
  field: PublicFormField,
  ctx: CoverButtonResolveContext,
): string | undefined {
  if (
    field.fieldType === 'SWITCH' ||
    field.fieldType === 'CHECKBOX' ||
    field.fieldType === 'FILE' ||
    field.fieldType === 'PHONE' ||
    field.fieldType === 'CAPTCHA' ||
    field.fieldType === 'LOCATION' ||
    field.fieldType === 'VOICE' ||
    field.fieldType === 'SIGNATURE'
  ) {
    return undefined
  }
  if (field.fieldType === 'DATE_RANGE') {
    const start = resolveDefaultStartDate(field.settings)
    const end = resolveDefaultEndDate(field.settings)
    const fromSettings = serializeDateRangeValue(start, end)
    if (fromSettings) return fromSettings
    const rawRange = resolveTemplateTokens(field.settings?.defaultValue?.trim() ?? '', ctx).trim()
    if (!rawRange) return undefined
    const parsed = parseDateRangeValue(rawRange)
    return parsed ? serializeDateRangeValue(parsed.start, parsed.end) : rawRange
  }
  const rawDefault = resolveTemplateTokens(field.settings?.defaultValue?.trim() ?? '', ctx).trim()
  if (!rawDefault) return undefined
  if (field.fieldType === 'RICH_TEXT') return sanitizeRichTextHtml(rawDefault)
  if (field.fieldType === 'TIME') return normalizeTimeToHHMM(rawDefault) ?? rawDefault
  if (
    field.fieldType === 'SINGLE_CHOICE' ||
    field.fieldType === 'DROPDOWN' ||
    field.fieldType === 'MULTISELECT' ||
    field.fieldType === 'MULTIPLE_CHOICE' ||
    field.fieldType === 'PICTURE_CHOICE'
  ) {
    const options = field.options ?? []
    if (field.fieldType === 'MULTISELECT' || field.fieldType === 'MULTIPLE_CHOICE') {
      const parts = rawDefault
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
      const resolved = parts.map((part) => {
        const match = options.find(
          (option) =>
            option === part ||
            resolveOptionSubmitValue(option, options, field.settings) === part,
        )
        return match ? resolveOptionSubmitValue(match, options, field.settings) : part
      })
      return resolved.join(', ')
    }
    const match = options.find(
      (option) =>
        option === rawDefault ||
        resolveOptionSubmitValue(option, options, field.settings) === rawDefault,
    )
    return match
      ? resolveOptionSubmitValue(match, options, field.settings)
      : rawDefault
  }
  return rawDefault
}

function isDisplayField(field: PublicFormField): boolean {
  return (
    field.fieldType.startsWith('DISPLAY_') ||
    field.fieldType === 'PROGRESS_BAR' ||
    field.fieldType === 'SECTION_COLLAPSE'
  )
}

function isSectionCollapseField(field: PublicFormField): boolean {
  return field.fieldType === 'SECTION_COLLAPSE'
}

function useCompactFormUi(isPreviewMode: boolean, previewViewport: PreviewViewport) {
  const [narrow, setNarrow] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const sync = () => setNarrow(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return isPreviewMode ? previewViewport === 'mobile' : narrow
}

function MobileBackButton({
  visible,
  onClick,
  color,
  disabled,
}: {
  visible: boolean
  onClick: () => void
  color?: string
  disabled?: boolean
}) {
  if (!visible) return null
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="absolute left-3 top-3 z-30 rounded-full p-1.5 transition hover:bg-white/10 disabled:opacity-50"
      aria-label="Retour"
      style={{ color }}
    >
      <ChevronLeft size={22} strokeWidth={2.2} aria-hidden />
    </button>
  )
}

export function PublicFormPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { formId: formIdParam } = useParams()
  const formId = Number(formIdParam)
  const isPreviewMode = searchParams.get('preview') === '1'
  const { activeWorkspaceId } = useWorkspace()

  const [form, setForm] = useState<PublicForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('cover')
  const [fieldIndex, setFieldIndex] = useState(0)
  const [pageId, setPageId] = useState<string | null>(null)
  const [activeEndingPageId, setActiveEndingPageId] = useState<string | null>(null)
  const [visitedPageIds, setVisitedPageIds] = useState<string[]>([])
  const [answers, setAnswers] = useState<Answers>({})
  const [collapsedSections, setCollapsedSections] = useState<Record<number, boolean>>({})
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [redirectPending, setRedirectPending] = useState(false)
  const [contactEnrichment, setContactEnrichment] = useState<ContactEnrichment | undefined>(
    undefined,
  )
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('desktop')
  const [nativeSchedulingConfirmed, setNativeSchedulingConfirmed] = useState(false)
  const [paymentConfirmed, setPaymentConfirmed] = useState(false)
  const [lastBookingEventId, setLastBookingEventId] = useState<string | undefined>(undefined)
  const [loginVerifiedEmail, setLoginVerifiedEmail] = useState<string | null>(null)
  const [loginPasswordVerified, setLoginPasswordVerified] = useState(false)
  const [loginResumeStatus, setLoginResumeStatus] = useState<FormLoginResumeStatus | null>(null)
  const [loginResumeChecking, setLoginResumeChecking] = useState(false)
  const [pendingPostLoginEmail, setPendingPostLoginEmail] = useState<string | null>(null)
  const isMobileUi = useCompactFormUi(isPreviewMode, previewViewport)

  const answersRef = useRef(answers)
  const fieldIndexRef = useRef(fieldIndex)
  const saveTimerRef = useRef<number | null>(null)
  const redirectTimerRef = useRef<number | null>(null)
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const autoFilledDefaultsRef = useRef<Record<number, string>>({})
  const initialDefaultsRef = useRef<Answers>({})
  const loginSkipHandledRef = useRef<string | null>(null)

  const clearRedirectTimer = useCallback(() => {
    if (redirectTimerRef.current != null) {
      window.clearTimeout(redirectTimerRef.current)
      redirectTimerRef.current = null
    }
  }, [])

  const theme = getTheme((form?.themeId as FormThemeId | undefined) ?? 'light')
  const urlParams = useMemo(() => {
    const params = Object.fromEntries(new URLSearchParams(window.location.search))
    delete params.preview
    return params
  }, [])
  const answerMap = useMemo(() => answersToEvalMap(answers), [answers])
  const calculations = useMemo(
    () => normalizeCalculations(form?.calculations),
    [form?.calculations],
  )
  const calcValues = useMemo(
    () =>
      evaluateCalculations(calculations, {
        answers: answerMap,
        urlParams,
        contact: contactEnrichmentToRecord(contactEnrichment),
      }),
    [answerMap, calculations, contactEnrichment, urlParams],
  )
  const visibilityCtx = useMemo<VisibilityEvalContext>(
    () => ({
      answers: answerMap,
      urlParams,
      contact: contactEnrichmentToRecord(contactEnrichment),
      calcValues,
    }),
    [answerMap, calcValues, contactEnrichment, urlParams],
  )
  const templateCtx = useMemo(
    () => ({
      fieldValues: answers,
      urlParams,
      calcValues,
      calculations,
      contact: contactEnrichment,
    }),
    [answers, calcValues, calculations, contactEnrichment, urlParams],
  )

  function resolvePublicField(field: PublicFormField): PublicFormField {
    return applyTemplatesToPublicField(field, templateCtx)
  }

  function invalidByCondition(field: PublicFormField): string | null {
    if (field.settings?.validationPattern !== 'condition') return null
    const raw = (answers[field.id] ?? '').trim()
    if (!raw) return null
    const logic = parseVisibilityLogic(field.settings.validationLogic)
    if (!logic || !visibilityLogicHasRules(logic)) return null
    if (evaluateVisibilityNode(logic, visibilityCtx)) return null
    return field.settings.errorMessage?.trim() || 'Ce champ n’est pas valide.'
  }

  function fieldIsVisible(field: PublicFormField): boolean {
    return isElementVisible({
      hideAlways: field.settings?.hideAlways,
      hideMode: field.settings?.hideMode,
      visibilityLogic: parseVisibilityLogic(field.settings?.visibilityLogic),
      ctx: visibilityCtx,
    })
  }

  function blockIsVisible(block: EndingBlock): boolean {
    return isElementVisible({
      hideAlways: block.hideAlways,
      hideMode: block.hideConditionMode,
      visibilityLogic: parseVisibilityLogic(block.visibilityLogic),
      ctx: visibilityCtx,
    })
  }
  const fields = useMemo(
    () =>
      form
        ? [...form.fields].sort((a, b) => a.displayOrder - b.displayOrder)
        : [],
    [form],
  )
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])
  const logicRules = useMemo<LogicRule[]>(
    () =>
      (form?.logicRules ?? []).map((rule) => ({
        id: rule.id,
        sourcePageId: rule.sourcePageId,
        targetPageId: rule.targetPageId,
        conditions: (rule.conditions ?? []).map((condition) => ({
          fieldId: condition.fieldId,
          operator: (condition.operator as LogicRule['conditions'][0]['operator']) || 'equals',
          value: condition.value ?? '',
        })),
        logic: parseVisibilityLogic(rule.logic) ?? null,
        isDefault: rule.isDefault === true,
      })),
    [form?.logicRules],
  )
  const pages = form?.pages ?? []
  const usePageLogic = pages.length > 0
  const coverPage = pages.find((page) => page.type === 'cover')
  const loginPage = pages.find((page) => page.type === 'login')
  const hasCoverPage = coverPage != null
  const hasLoginPage = loginPage != null
  const loginPageConfig = useMemo(
    () => getLoginConfigForPage(loginPage),
    [loginPage],
  )
  const isPasswordLogin = loginPageConfig.verificationType === 'password'
  const endingConfig = useMemo(
    () => {
      const endingPage =
        pages.find((page) => page.id === activeEndingPageId && page.type === 'ending') ??
        pages.find((page) => page.type === 'ending')
      return endingPage?.endingConfig ?? undefined
    },
    [activeEndingPageId, pages],
  )

  /** Canvas de la page courante (blocs + champs), comme Fillout — tout affiché ensemble. */
  const pageCanvasItems = useMemo((): FlowStep[] => {
    if (!usePageLogic || !pageId) {
      return fields
        .filter((field) => !isDisplayField(field) && fieldIsVisible(field))
        .map((field) => ({ kind: 'field' as const, field }))
    }
    const page = pages.find((item) => item.id === pageId)
    if (!page) return []
    const blocks = normalizeContentBlocks(page.contentBlocks).filter((block) =>
      blockIsVisible(block),
    )
    const fieldIds = [...(page.fieldIds ?? [])]
    const isFirstFormPage = pages.find((item) => item.type === 'form')?.id === page.id
    if (isFirstFormPage) {
      const assigned = new Set(pages.flatMap((item) => item.fieldIds ?? []))
      for (const field of fields) {
        if (isSchedulingSlotField(field)) continue
        if (!assigned.has(field.id) && !fieldIds.includes(field.id)) {
          fieldIds.push(field.id)
        }
      }
    }
    const order = normalizeCanvasOrder(page.canvasOrder, blocks, fieldIds)
    const items: FlowStep[] = []
    for (const item of order) {
      if (item.kind === 'block') {
        const block = blocks.find((entry) => entry.id === item.id)
        if (block) items.push({ kind: 'block', block })
        continue
      }
      const field = fieldsById.get(item.id)
      if (
        field &&
        fieldIsVisible(field) &&
        (!isDisplayField(field) || isSectionCollapseField(field)) &&
        !(page.type !== 'scheduling' && isSchedulingSlotField(field)) &&
        !(page.type === 'scheduling' && isSchedulingSlotField(field))
      ) {
        items.push({ kind: 'field', field })
      }
    }
    return items
  }, [fields, fieldsById, pageId, pages, usePageLogic, visibilityCtx])

  const answerableOnPage = useMemo(
    () =>
      pageCanvasItems
        .filter((item): item is { kind: 'field'; field: PublicFormField } => item.kind === 'field')
        .map((item) => item.field)
        .filter((field) => !isDisplayField(field)),
    [pageCanvasItems],
  )

  /** Pages de contenu (hors connexion / couverture / merci) — navigation Fillout page par page. */
  const contentPages = useMemo(
    () =>
      pages.filter(
        (page) =>
          page.type !== 'cover' && page.type !== 'ending' && page.type !== 'login',
      ),
    [pages],
  )
  const contentPageIndex = contentPages.findIndex((page) => page.id === pageId)
  const canGoBackToCover = hasCoverPage && step === 'fields' && contentPageIndex <= 0
  const canGoBackInForm = usePageLogic ? contentPageIndex > 0 : fieldIndex > 0
  const canGoBack = canGoBackInForm || canGoBackToCover
  const showMobileBack = isMobileUi && canGoBack
  const isLastContentPage =
    !usePageLogic ||
    contentPageIndex < 0 ||
    contentPageIndex >= contentPages.length - 1

  const answerableFields = useMemo(
    () => fields.filter((field) => !isDisplayField(field)),
    [fields],
  )

  const currentField = usePageLogic
    ? answerableOnPage[0] ?? null
    : answerableFields[fieldIndex] ?? null
  const currentPublicField = currentField ? resolvePublicField(currentField) : null
  const isLastField = usePageLogic
    ? isLastContentPage
    : answerableFields.length === 0 || fieldIndex >= answerableFields.length - 1

  const currentLogicPage = useMemo(
    () => (pageId ? pages.find((page) => page.id === pageId) ?? null : null),
    [pageId, pages],
  )
  const isReviewPage = currentLogicPage?.type === 'review'
  const isLoginPage = currentLogicPage?.type === 'login'
  const isSchedulingPage = currentLogicPage?.type === 'scheduling'
  const isPaymentPage = currentLogicPage?.type === 'payment'
  const paymentConfig = useMemo(
    () =>
      isPaymentPage && currentLogicPage
        ? normalizePaymentConfig(currentLogicPage.paymentConfig)
        : null,
    [currentLogicPage, isPaymentPage],
  )
  const loginConfig = useMemo(
    () => getLoginConfigForPage(currentLogicPage),
    [currentLogicPage],
  )
  const publicSchedulingMeta = useMemo(
    () => parseSchedulingMeta(currentLogicPage?.description),
    [currentLogicPage?.description],
  )
  const schedulingSlotField = useMemo(() => {
    if (!isSchedulingPage || !currentLogicPage) return null
    const pageFieldIds = new Set(currentLogicPage.fieldIds ?? [])
    const onPage = fields.filter(
      (field) => isSchedulingSlotField(field) && pageFieldIds.has(field.id),
    )
    if (onPage.length > 0) return onPage[0]
    return fields.find((field) => isSchedulingSlotField(field)) ?? null
  }, [currentLogicPage, fields, isSchedulingPage])
  const schedulingBooked = Boolean(
    nativeSchedulingConfirmed ||
      (schedulingSlotField && (answers[schedulingSlotField.id] ?? '').trim()),
  )
  const nativeSchedulingFlow =
    usePageLogic && isSchedulingPage && publicSchedulingMeta.provider === 'native'
  const reviewConfig = useMemo(
    () => getReviewConfigForPage(currentLogicPage),
    [currentLogicPage],
  )
  const reviewRows = useMemo(() => {
    if (!isReviewPage) return []
    return buildReviewRowsFromPublicFields(
      pages,
      fields.map((field) => resolvePublicField(field)),
      reviewConfig,
      answers,
      {
      isFieldVisible: (fieldId) => {
        const field = fieldsById.get(fieldId)
        return field ? fieldIsVisible(field) : true
      },
    })
  }, [answers, fields, fieldsById, isReviewPage, pages, reviewConfig, templateCtx, visibilityCtx])

  const pageHasCanvas =
    isReviewPage ||
    isLoginPage ||
    isPaymentPage ||
    pageCanvasItems.length > 0 ||
    (!usePageLogic && answerableFields.length > 0)

  useEffect(() => {
    if (!isSchedulingPage) setNativeSchedulingConfirmed(false)
  }, [isSchedulingPage, pageId])

  useEffect(() => {
    if (!isPaymentPage) {
      setPaymentConfirmed(false)
    }
  }, [isPaymentPage, pageId])

  useEffect(() => {
    answersRef.current = answers
  }, [answers])

  useEffect(() => {
    fieldIndexRef.current = fieldIndex
  }, [fieldIndex])

  useEffect(() => {
    if (step !== 'thanks') return

    // Défaut Fillout : confetti ON si absent / undefined.
    const showConfetti = endingConfig?.confetti !== false

    console.log('[Confetti Debug]', { step, showConfetti, endingConfig })

    if (!showConfetti) return

    const timer = window.setTimeout(() => {
      try {
        const canvas = confettiCanvasRef.current
        if (!canvas) {
          console.warn('[Confetti Debug] canvas ref not mounted')
          return
        }

        // Forcer les dimensions bitmap avant le tir (évite canvas 0×0 / écran vide).
        const parent = canvas.parentElement
        const width = Math.max(
          parent?.clientWidth ?? 0,
          canvas.clientWidth,
          window.innerWidth,
        )
        const height = Math.max(
          parent?.clientHeight ?? 0,
          canvas.clientHeight,
          window.innerHeight,
        )
        canvas.width = width
        canvas.height = height

        const myConfetti = confetti.create(canvas, {
          resize: true,
          useWorker: false,
        })

        void myConfetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.4 },
          zIndex: 9999,
          startVelocity: 35,
          gravity: 0.9,
          ticks: 220,
          disableForReducedMotion: false,
        })

        // Renforts latéraux (même canvas local)
        window.setTimeout(() => {
          void myConfetti({
            particleCount: 55,
            angle: 60,
            spread: 55,
            origin: { x: 0, y: 0.4 },
            disableForReducedMotion: false,
          })
          void myConfetti({
            particleCount: 55,
            angle: 120,
            spread: 55,
            origin: { x: 1, y: 0.4 },
            disableForReducedMotion: false,
          })
        }, 180)

        console.log('[Confetti Debug] Local canvas confetti fired')
      } catch (err) {
        console.error('[Confetti Debug] local canvas confetti threw', err)
      }
    }, 100)

    return () => window.clearTimeout(timer)
  }, [step, endingConfig])

  useEffect(() => {
    let cancelled = false
    void fetchMe()
      .then((profile) => {
        if (cancelled) return
        setContactEnrichment(contactFromProfile(profile))
      })
      .catch(() => {
        if (cancelled) return
        setContactEnrichment(undefined)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!Number.isFinite(formId) || formId <= 0) {
      setLoading(false)
      setError('Lien de formulaire invalide.')
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    setRedirectPending(false)
    clearRedirectTimer()
    const sid = getOrCreatePublicSessionId(formId)
    setSessionId(sid)
    const loadForm =
      isPreviewMode && activeWorkspaceId != null
        ? getFormDraftPreview(activeWorkspaceId, formId)
        : getPublicForm(formId)
    void loadForm
      .then((data) => {
        if (cancelled) return
        const loadedPages = normalizePublicPagesOrder(data.pages ?? [])
        setForm({ ...data, pages: loadedPages })
        const defaultCtx: CoverButtonResolveContext = {
          urlParams,
          contact: contactEnrichment,
          fieldValues: {},
        }
        const defaults: Answers = {}
        autoFilledDefaultsRef.current = {}
        for (const field of data.fields ?? []) {
          if (field.fieldType === 'SWITCH') {
            defaults[field.id] = isSwitchDefaultOn(field.settings)
              ? resolveSwitchOnValue(field.options, field.settings)
              : resolveSwitchOffValue(field.options, field.settings)
            continue
          }
          if (field.fieldType === 'CHECKBOX') {
            defaults[field.id] = isCheckboxDefaultOn(field.settings)
              ? resolveCheckboxOnValue(field.options, field.settings)
              : ''
            continue
          }
          if (field.fieldType === 'PHONE') {
            const built = buildPhoneDefaultAnswer(field.settings)
            if (built) defaults[field.id] = built
            continue
          }
          // Fichier : l’aperçu / répondant part toujours vide — c’est lui qui téléverse.
          // La « valeur par défaut » (URLs d’intégration) reste en settings pour plus tard.
          if (field.fieldType === 'FILE') {
            continue
          }
          const seeded = resolveSettingsDefaultValue(field, defaultCtx)
          if (!seeded) continue
          defaults[field.id] = seeded
          if (field.settings?.defaultValue?.includes('{{')) {
            autoFilledDefaultsRef.current[field.id] = seeded
          }
        }
        setAnswers(defaults)
        initialDefaultsRef.current = { ...defaults }
        const login = loadedPages.find((page) => page.type === 'login')
        const cover = loadedPages.find((page) => page.type === 'cover')
        const loginCfg = getLoginConfigForPage(login)
        const passwordMode = loginCfg.verificationType === 'password'
        const storedLogin = passwordMode ? null : readStoredLoginEmail(formId)
        const storedPassword = passwordMode && readStoredPasswordLogin(formId)
        const firstContent = loadedPages.find(
          (page) =>
            page.type !== 'cover' && page.type !== 'ending' && page.type !== 'login',
        )

        // Aperçu éditeur : toujours repartir sur Login pour tester le flux complet.
        // Lien public : sauter Login si déjà vérifié (sessionStorage).
        const showLoginFirst = Boolean(
          login && (isPreviewMode || (!storedLogin && !storedPassword)),
        )

        loginSkipHandledRef.current = null
        if (showLoginFirst) {
          setLoginVerifiedEmail(null)
          setLoginPasswordVerified(false)
          setStep('fields')
          setPageId(login!.id)
        } else if (cover) {
          if (passwordMode && storedPassword) {
            setLoginPasswordVerified(true)
            setLoginVerifiedEmail(null)
            setStep('cover')
            setPageId(firstContent?.id ?? cover.id)
          } else {
            setLoginVerifiedEmail(storedLogin)
            setLoginPasswordVerified(false)
            if (!isPreviewMode && storedLogin && login) {
              setStep('login-resume')
              setPendingPostLoginEmail(storedLogin)
            } else {
              setStep('cover')
              setPageId(firstContent?.id ?? cover.id)
            }
          }
        } else {
          if (passwordMode && storedPassword) {
            setLoginPasswordVerified(true)
            setLoginVerifiedEmail(null)
            setStep('fields')
            setPageId(firstContent?.id ?? loadedPages[0]?.id ?? null)
          } else {
            setLoginVerifiedEmail(storedLogin)
            setLoginPasswordVerified(false)
            if (!isPreviewMode && storedLogin && login) {
              setStep('login-resume')
              setPendingPostLoginEmail(storedLogin)
            } else {
              setStep('fields')
              setPageId(firstContent?.id ?? loadedPages[0]?.id ?? null)
            }
          }
        }
      })
      .catch((err) => {
        if (cancelled) return
        setError(toUserFacingErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      clearRedirectTimer()
    }
  }, [formId, clearRedirectTimer, isPreviewMode, activeWorkspaceId])

  useEffect(() => {
    if (!form) return
    setAnswers((current) => {
      let changed = false
      const next = { ...current }
      for (const field of form.fields) {
        if (!field.settings?.defaultValue?.includes('{{')) continue
        const seeded = resolveSettingsDefaultValue(field, templateCtx)
        if (!seeded) continue
        const currentVal = next[field.id] ?? ''
        const prevAuto = autoFilledDefaultsRef.current[field.id]
        if (currentVal !== '' && currentVal !== prevAuto) continue
        if (currentVal === seeded) continue
        next[field.id] = seeded
        autoFilledDefaultsRef.current[field.id] = seeded
        changed = true
      }
      return changed ? next : current
    })
  }, [form, templateCtx])

  useEffect(() => {
    return () => {
      clearRedirectTimer()
    }
  }, [clearRedirectTimer])

  const persistSession = useCallback(
    async (options?: { status?: 'IN_PROGRESS' | 'COMPLETED'; lastFieldId?: number | null }) => {
      if (!form || !sessionId) return
      const snapshot = answersRef.current
      const index = fieldIndexRef.current
      const lastFieldId =
        options?.lastFieldId !== undefined
          ? options.lastFieldId
          : usePageLogic
            ? answerableOnPage[answerableOnPage.length - 1]?.id ?? null
            : answerableFields[index]?.id ?? null
      try {
        const verifiedEmail =
          !isPasswordLogin &&
          (loginVerifiedEmail?.trim().toLowerCase() ||
            (!isPreviewMode && hasLoginPage ? readStoredLoginEmail(form.id) : null))
        await upsertPublicFormSession(form.id, {
          sessionId,
          lastFieldId,
          status: options?.status ?? 'IN_PROGRESS',
          respondentEmail: verifiedEmail || undefined,
          answers: fields.map((field) => ({
            fieldId: field.id,
            value: (snapshot[field.id] ?? '').trim() || null,
          })),
        })
      } catch {
        // Autosave best-effort: ne bloque pas le parcours répondant.
      }
    },
    [answerableFields, answerableOnPage, fields, form, hasLoginPage, isPasswordLogin, isPreviewMode, loginVerifiedEmail, sessionId, usePageLogic],
  )

  const schedulePersist = useCallback(
    (delayMs = 600) => {
      if (saveTimerRef.current != null) {
        window.clearTimeout(saveTimerRef.current)
      }
      saveTimerRef.current = window.setTimeout(() => {
        void persistSession()
      }, delayMs)
    },
    [persistSession],
  )

  useEffect(() => {
    return () => {
      if (saveTimerRef.current != null) {
        window.clearTimeout(saveTimerRef.current)
      }
    }
  }, [])

  function setAnswer(fieldId: number, value: string) {
    setAnswers((current) => ({ ...current, [fieldId]: value }))
    setFieldError(null)
    schedulePersist()
  }

  /** Créneau passé : vide la réservation, renvoie à la page scheduling, affiche l’erreur. */
  function rejectPastSchedulingIfNeeded(currentAnswers: Answers = answers): boolean {
    const pastField = fields.find((field) => {
      if (!isSchedulingSlotField(field)) return false
      const raw = (currentAnswers[field.id] ?? '').trim()
      return Boolean(raw) && isSchedulingBookingInPast(raw)
    })
    if (!pastField) return false

    const raw = (currentAnswers[pastField.id] ?? '').trim()
    const booking = parseSchedulingBookingAnswer(raw)
    if (booking?.eventId) setLastBookingEventId(booking.eventId)

    setNativeSchedulingConfirmed(false)
    setAnswers((current) => ({ ...current, [pastField.id]: '' }))
    schedulePersist()

    const schedulingPage = pages.find((page) => page.type === 'scheduling')
    if (schedulingPage) {
      setVisitedPageIds((prev) =>
        prev.includes(schedulingPage.id) ? prev : [...prev, schedulingPage.id],
      )
      setPageId(schedulingPage.id)
      setStep('fields')
      setFieldIndex(0)
    }
    setFieldError('Ce créneau est passé. Choisissez un nouvel horaire.')
    return true
  }

  function validateField(input: PublicFormField): string | null {
    const field = resolvePublicField(input)
    const error = validateFieldRules(field)
    if (error) return error
    return invalidByCondition(field)
  }

  function validateFieldRules(field: PublicFormField): string | null {
    if (isDisplayField(field)) return null
    if (!fieldIsVisible(field)) return null
    if (isSchedulingSlotField(field) && !(answers[field.id] ?? '').trim()) {
      return field.settings?.errorMessage?.trim() || 'Réservez un créneau pour continuer.'
    }
    if (isSchedulingSlotField(field)) {
      const raw = (answers[field.id] ?? '').trim()
      if (raw && isSchedulingBookingInPast(raw)) {
        return 'Ce créneau est passé. Choisissez un nouvel horaire.'
      }
    }
    const raw = (answers[field.id] ?? '').trim()
    if (field.fieldType === 'ADDRESS') {
      const settings = field.settings ?? {}
      const value = parseAddressValue(raw)
      if (settings.fixedCountry === true) {
        value.country = settings.country?.trim() || 'France'
      }
      const requiredKeys = resolveAddressRequiredSubfields(settings, field.required)
      const missing = missingRequiredAddressSubfields(value, requiredKeys, settings)
      if (missing.length > 0) {
        return 'Complétez les champs d’adresse obligatoires.'
      }
      return null
    }
    if (field.fieldType === 'CAPTCHA') {
      if (!raw) {
        return field.settings?.errorMessage?.trim() || 'Veuillez valider le Captcha.'
      }
      return null
    }
    if (field.fieldType === 'LOCATION') {
      if (field.required && !parseLocationValue(raw)) {
        const custom = field.settings?.errorMessage?.trim()
        return `« ${field.label} » : ${
          custom || 'veuillez autoriser l’accès à la localisation.'
        }`
      }
      return null
    }
    if (field.fieldType === 'VOICE') {
      if (field.required && !parseVoiceValue(raw)) {
        const custom = field.settings?.errorMessage?.trim()
        return `« ${field.label} » : ${
          custom || 'veuillez enregistrer un message vocal.'
        }`
      }
      return null
    }
    if (field.fieldType === 'SWITCH') {
      if (
        field.required &&
        !isSwitchOn(raw, field.options, field.settings)
      ) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez activer ce bouton.'
        )
      }
      return null
    }
    if (field.fieldType === 'CHECKBOX') {
      if (
        field.required &&
        !isCheckboxOn(raw, field.options, field.settings)
      ) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez cocher cette case.'
        )
      }
      return null
    }
    if (field.fieldType === 'CHOICE_MATRIX') {
      const rows = resolveMatrixRows(field.options)
      const multi = allowMatrixMultiple(field.settings)
      const answer = parseMatrixAnswer(raw)
      if (field.required && !isMatrixAnswerComplete(rows, answer, multi)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez répondre à chaque ligne de la matrice.'
        )
      }
      return null
    }
    if (field.fieldType === 'DATE') {
      if (field.required && !raw) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez sélectionner une date.'
        )
      }
      if (!raw) return null
      const iso = normalizeDateInput(raw, field.settings) ?? (/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null)
      if (!iso) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Date invalide.'
        )
      }
      if (!isDateInRange(iso, field.settings)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Cette date est hors de la plage autorisée.'
        )
      }
      const pattern = field.settings?.validationPattern
      if (pattern === 'regex' && field.settings?.validationRegex?.trim()) {
        try {
          const re = new RegExp(field.settings.validationRegex)
          if (!re.test(raw) && !re.test(iso)) {
            return (
              field.settings?.errorMessage?.trim() ||
              'La date ne respecte pas le format attendu.'
            )
          }
        } catch {
          // ignore invalid regex
        }
      }
      return null
    }
    if (field.fieldType === 'DATE_TIME') {
      if (field.required && !raw) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez sélectionner une date et une heure.'
        )
      }
      if (!raw) return null
      const parsed = parseDateTimeValue(raw)
      if (!parsed) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Date et heure invalides.'
        )
      }
      if (!isDateInRange(parsed.date, field.settings)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Cette date est hors de la plage autorisée.'
        )
      }
      if (!isTimeInRange(parsed.time, field.settings)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Cette heure est hors de la plage autorisée.'
        )
      }
      const pattern = field.settings?.validationPattern
      if (pattern === 'regex' && field.settings?.validationRegex?.trim()) {
        try {
          const re = new RegExp(field.settings.validationRegex)
          if (!re.test(raw)) {
            return (
              field.settings?.errorMessage?.trim() ||
              'La date et l’heure ne respectent pas le format attendu.'
            )
          }
        } catch {
          // ignore
        }
      }
      return null
    }
    if (field.fieldType === 'TIME') {
      if (field.required && !raw) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez sélectionner une heure.'
        )
      }
      if (!raw) return null
      const normalized = normalizeTimeToHHMM(raw)
      if (!normalized) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Heure invalide.'
        )
      }
      if (!isTimeInRange(normalized, field.settings)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Cette heure est hors de la plage autorisée.'
        )
      }
      const pattern = field.settings?.validationPattern
      if (pattern === 'regex' && field.settings?.validationRegex?.trim()) {
        try {
          const re = new RegExp(field.settings.validationRegex)
          if (!re.test(raw) && !re.test(normalized)) {
            return (
              field.settings?.errorMessage?.trim() ||
              'L’heure ne respecte pas le format attendu.'
            )
          }
        } catch {
          // ignore
        }
      }
      return null
    }
    if (field.fieldType === 'DATE_RANGE') {
      if (field.required && !raw) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez sélectionner une période.'
        )
      }
      if (!raw) return null
      const parsed = parseDateRangeValue(raw)
      if (!parsed || !parsed.start || !parsed.end) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Période invalide.'
        )
      }
      if (!isDateInRange(parsed.start, field.settings) || !isDateInRange(parsed.end, field.settings)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Cette période est hors de la plage autorisée.'
        )
      }
      if (!isValidDateRangeOrder(parsed.start, parsed.end)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'La date de fin doit être postérieure ou égale à la date de début.'
        )
      }
      return null
    }
    if (field.fieldType === 'RICH_TEXT') {
      if (field.required && isRichTextEmpty(raw)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Ce champ est obligatoire.'
        )
      }
      return null
    }
    if (
      field.fieldType === 'SINGLE_CHOICE' ||
      field.fieldType === 'DROPDOWN' ||
      field.fieldType === 'MULTISELECT' ||
      field.fieldType === 'MULTIPLE_CHOICE' ||
      field.fieldType === 'PICTURE_CHOICE'
    ) {
      const selectedCount = raw
        ? raw.split(',').map((item) => item.trim()).filter(Boolean).length
        : 0
      if (field.fieldType === 'MULTISELECT' || field.fieldType === 'MULTIPLE_CHOICE') {
        const min = field.settings?.minSelections
        const max = field.settings?.maxSelections
        if (field.required && selectedCount === 0) {
          return (
            field.settings?.errorMessage?.trim() ||
            'Veuillez sélectionner au moins une option.'
          )
        }
        if (typeof min === 'number' && selectedCount < min) {
          return (
            field.settings?.errorMessage?.trim() ||
            `Sélectionnez au moins ${min} option${min > 1 ? 's' : ''}.`
          )
        }
        if (typeof max === 'number' && selectedCount > max) {
          return (
            field.settings?.errorMessage?.trim() ||
            `Sélectionnez au plus ${max} option${max > 1 ? 's' : ''}.`
          )
        }
        if (
          field.fieldType === 'MULTIPLE_CHOICE' &&
          allowOtherOption(field.settings)
        ) {
          const otherPart = raw
            .split(',')
            .map((item) => item.trim())
            .find((item) => isOtherSelectedValue(item))
          if (otherPart && !otherFreeText(otherPart) && field.required) {
            return (
              field.settings?.errorMessage?.trim() ||
              'Veuillez préciser votre réponse « Autre ».'
            )
          }
        }
        return null
      }
      if (field.required && !raw) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez sélectionner une option.'
        )
      }
      if (
        field.fieldType !== 'PICTURE_CHOICE' &&
        allowOtherOption(field.settings) &&
        isOtherSelectedValue(raw) &&
        !otherFreeText(raw) &&
        field.required
      ) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez préciser votre réponse « Autre ».'
        )
      }
      return null
    }
    if (field.required && !raw) {
      return 'Ce champ est obligatoire.'
    }
    if (!raw) return null
    if (field.fieldType === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
      return (
        field.settings?.errorMessage?.trim() ||
        'Veuillez saisir une adresse e-mail valide.'
      )
    }
    if (field.fieldType === 'URL') {
      if (
        field.settings?.validationPattern === 'regex' &&
        field.settings?.validationRegex?.trim()
      ) {
        try {
          const re = new RegExp(field.settings.validationRegex.trim())
          if (!re.test(raw)) {
            return resolveUrlErrorMessage(field.settings)
          }
        } catch {
          /* regex invalide */
        }
      } else if (!isValidUrlValue(raw)) {
        return resolveUrlErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'COLOR') {
      if (!isValidHexColor(raw)) {
        return resolveColorErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'PASSWORD') {
      const min = field.settings?.minLength
      const max = field.settings?.maxLength
      if (typeof min === 'number' && raw.length < min) {
        return (
          field.settings?.errorMessage?.trim() ||
          `Saisissez au moins ${min} caractère${min > 1 ? 's' : ''}.`
        )
      }
      if (typeof max === 'number' && raw.length > max) {
        return (
          field.settings?.errorMessage?.trim() ||
          `Saisissez au plus ${max} caractère${max > 1 ? 's' : ''}.`
        )
      }
      if (
        field.settings?.validationPattern === 'regex' &&
        field.settings?.validationRegex?.trim()
      ) {
        try {
          const re = new RegExp(field.settings.validationRegex.trim())
          if (!re.test(raw)) {
            return (
              field.settings.errorMessage?.trim() ||
              'Veuillez saisir un mot de passe valide.'
            )
          }
        } catch {
          /* regex invalide */
        }
      }
      return null
    }
    if (field.fieldType === 'FILE') {
      const items = parseFileUploadValue(raw)
      const minFiles = resolveMinFiles(field.settings)
      const maxFiles = resolveMaxFiles(field.settings)
      if (minFiles != null && items.length < minFiles) {
        return (
          field.settings?.errorMessage?.trim() ||
          `Téléversez au moins ${minFiles} fichier${minFiles > 1 ? 's' : ''}.`
        )
      }
      if (items.length > maxFiles) {
        return (
          field.settings?.errorMessage?.trim() ||
          `Téléversez au plus ${maxFiles} fichier${maxFiles > 1 ? 's' : ''}.`
        )
      }
      if (field.required && items.length === 0) {
        return resolveFileErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'SIGNATURE') {
      if (field.required && !parseSignatureValue(raw)) {
        return resolveSignatureErrorMessage(field.settings)
      }
      if (raw && !parseSignatureValue(raw)) {
        return resolveSignatureErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'RANKING') {
      const sourceId = parseDynamicOptionsFieldId(field.settings?.dynamicOptionsSource)
      const sourceAnswer =
        sourceId != null ? (answers[sourceId] ?? '') : ''
      const effectiveOptions = resolveEffectiveRankingOptions(
        field.options,
        field.settings,
        sourceAnswer,
      )
      const ranked = parseRankingValue(raw)
      if (ranked.length === 0) {
        if (field.required) return resolveRankingErrorMessage(field.settings)
        return null
      }
      if (!isCompleteRanking(effectiveOptions, raw)) {
        return (
          field.settings?.errorMessage?.trim() ||
          'Veuillez classer toutes les options.'
        )
      }
      return null
    }
    if (field.fieldType === 'PHONE') {
      const phone = parsePhoneValue(raw, resolvePhoneCountry(field.settings))
      const digits = phone.number.replace(/\D/g, '')
      if (!digits) {
        if (field.required) {
          return (
            field.settings?.errorMessage?.trim() ||
            'Veuillez saisir un numéro de téléphone valide.'
          )
        }
        return null
      }
      const min = field.settings?.minLength
      const max = field.settings?.maxLength
      if (typeof min === 'number' && phone.number.length < min) {
        return (
          field.settings?.errorMessage?.trim() ||
          `Saisissez au moins ${min} caractère${min > 1 ? 's' : ''}.`
        )
      }
      if (typeof max === 'number' && phone.number.length > max) {
        return (
          field.settings?.errorMessage?.trim() ||
          `Saisissez au plus ${max} caractère${max > 1 ? 's' : ''}.`
        )
      }
      if (
        field.settings?.validationPattern === 'regex' &&
        field.settings?.validationRegex?.trim()
      ) {
        try {
          const re = new RegExp(field.settings.validationRegex.trim())
          if (!re.test(phone.number)) {
            return (
              field.settings.errorMessage?.trim() ||
              'Veuillez saisir un numéro de téléphone valide.'
            )
          }
        } catch {
          /* regex invalide */
        }
      }
      return null
    }
    if (
      (field.fieldType === 'TEXT' ||
        field.fieldType === 'TEXTAREA' ||
        field.fieldType === 'EMAIL') &&
      field.settings?.validationPattern === 'regex' &&
      field.settings?.validationRegex?.trim()
    ) {
      try {
        const re = new RegExp(field.settings.validationRegex.trim())
        if (!re.test(raw)) {
          return (
            field.settings.errorMessage?.trim() ||
            (field.fieldType === 'EMAIL'
              ? 'Veuillez saisir une adresse e-mail valide.'
              : 'Format invalide.')
          )
        }
      } catch {
        /* regex invalide côté éditeur — ignorer */
      }
    }
    if (field.fieldType === 'TEXT' || field.fieldType === 'TEXTAREA') {
      const min = field.settings?.minLength
      const max = field.settings?.maxLength
      if (typeof min === 'number' && raw.length < min) {
        return (
          field.settings?.errorMessage?.trim() ||
          `Saisissez au moins ${min} caractère${min > 1 ? 's' : ''}.`
        )
      }
      if (typeof max === 'number' && raw.length > max) {
        return (
          field.settings?.errorMessage?.trim() ||
          `Saisissez au plus ${max} caractère${max > 1 ? 's' : ''}.`
        )
      }
    }
    if (
      (field.fieldType === 'NUMBER' || field.fieldType === 'CURRENCY') &&
      Number.isNaN(Number(raw.replace(',', '.')))
    ) {
      const amount = parseCurrencyAmount(raw)
      if (amount == null) {
        return (
          field.settings?.errorMessage?.trim() ||
          (field.fieldType === 'CURRENCY'
            ? 'Montant invalide.'
            : 'Valeur numérique invalide.')
        )
      }
    }
    if (
      (field.fieldType === 'NUMBER' || field.fieldType === 'CURRENCY') &&
      field.settings?.validationPattern === 'regex' &&
      field.settings?.validationRegex?.trim()
    ) {
      try {
        const re = new RegExp(field.settings.validationRegex.trim())
        if (!re.test(raw)) {
          return (
            field.settings.errorMessage?.trim() ||
            'Format invalide.'
          )
        }
      } catch {
        /* regex invalide */
      }
    }
    if (field.fieldType === 'RATING') {
      if (!raw) {
        if (field.required) return resolveRatingErrorMessage(field.settings)
        return null
      }
      if (!isValidRatingValue(raw, field.settings)) {
        return resolveRatingErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'SLIDER') {
      if (!raw) {
        if (field.required) return resolveSliderErrorMessage(field.settings)
        return null
      }
      if (!isValidSliderValue(raw, field.settings)) {
        return resolveSliderErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'OPINION_SCALE') {
      if (!raw) {
        if (field.required) return resolveOpinionErrorMessage(field.settings)
        return null
      }
      if (!isValidOpinionValue(raw, field.settings)) {
        return resolveOpinionErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'SUBMISSION_PICKER') {
      if (!raw) {
        if (field.required) return resolvePickerErrorMessage(field.settings)
        return null
      }
      if (!isValidPickerValue(raw, field.settings, Boolean(field.required))) {
        return resolvePickerErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'SUBFORM') {
      if (!raw) {
        if (field.required) return resolveSubformErrorMessage(field.settings)
        return null
      }
      if (!isValidSubformValue(raw, field.settings, Boolean(field.required))) {
        return resolveSubformErrorMessage(field.settings)
      }
      return null
    }
    if (field.fieldType === 'TABLE') {
      if (!raw) {
        if (field.required) return resolveTableErrorMessage(field.settings)
        return null
      }
      if (!isValidTableValue(raw, field.settings, Boolean(field.required))) {
        return resolveTableErrorMessage(field.settings)
      }
      return null
    }
    return null
  }

  async function advanceWithPageLogic() {
    if (!pageId) {
      await handleSubmit()
      return
    }
    const nextId = resolveNextPageId(pageId, pages, logicRules, visibilityCtx)
    if (nextId == null) {
      await handleSubmit()
      return
    }
    const nextPage = pages.find((page) => page.id === nextId)
    if (nextPage?.type === 'ending') {
      setActiveEndingPageId(nextId)
      await handleSubmit(nextId)
      return
    }
    if (nextPage?.type === 'cover') {
      setVisitedPageIds((prev) => (prev.includes(nextId) ? prev : [...prev, nextId]))
      setStep('cover')
      setPageId(nextId)
      setFieldIndex(0)
      setFieldError(null)
      return
    }
    setVisitedPageIds((prev) => (prev.includes(nextId) ? prev : [...prev, nextId]))
    setPageId(nextId)
    setFieldIndex(0)
    setFieldError(null)
  }

  function advanceAfterLoginGate() {
    if (coverPage) {
      if (loginPage) {
        setVisitedPageIds((prev) => (prev.includes(loginPage.id) ? prev : [...prev, loginPage.id]))
      }
      setStep('cover')
      setPageId(coverPage.id)
      setFieldIndex(0)
      setFieldError(null)
      return
    }
    void advanceWithPageLogic()
  }

  function applyAnswersFromRecord(source: Record<string, string>) {
    const next: Answers = {}
    let pastEventId: string | undefined
    let hadPast = false
    for (const [key, value] of Object.entries(source)) {
      const fieldId = Number(key)
      if (!Number.isFinite(fieldId)) continue
      const field = fieldsById.get(fieldId)
      const raw = value ?? ''
      if (field && isSchedulingSlotField(field) && raw.trim() && isSchedulingBookingInPast(raw)) {
        const booking = parseSchedulingBookingAnswer(raw)
        if (booking?.eventId) pastEventId = booking.eventId
        hadPast = true
        next[fieldId] = ''
        continue
      }
      if (field && isSchedulingSlotField(field) && raw.trim()) {
        const booking = parseSchedulingBookingAnswer(raw)
        if (booking?.eventId) setLastBookingEventId(booking.eventId)
      }
      next[fieldId] = raw
    }
    if (pastEventId) setLastBookingEventId(pastEventId)
    setAnswers((current) => ({ ...current, ...next }))
    if (hadPast) {
      setNativeSchedulingConfirmed(false)
      setFieldError('Ce créneau est passé. Choisissez un nouvel horaire.')
    }
    return hadPast
  }

  function resolvePageIdForFieldId(fieldId: number | null | undefined): string | null {
    if (fieldId == null) {
      return contentPages[0]?.id ?? null
    }
    for (const page of contentPages) {
      if (page.fieldIds?.includes(fieldId)) return page.id
    }
    const firstFormPage = pages.find((page) => page.type === 'form')
    if (firstFormPage) {
      const assigned = new Set(pages.flatMap((page) => page.fieldIds ?? []))
      if (!assigned.has(fieldId)) return firstFormPage.id
    }
    return contentPages[0]?.id ?? null
  }

  function enterFormAfterResume(targetPageId: string | null) {
    setLoginResumeStatus(null)
    setStep('fields')
    const resolved = targetPageId ?? contentPages[0]?.id ?? null
    if (loginPage) {
      setVisitedPageIds((prev) => (prev.includes(loginPage.id) ? prev : [...prev, loginPage.id]))
    }
    if (resolved) {
      setPageId(resolved)
    } else if (coverPage) {
      setStep('cover')
      setPageId(coverPage.id)
    }
    setFieldIndex(0)
    setFieldError(null)
  }

  async function proceedAfterLogin(email: string) {
    const normalized = email.trim().toLowerCase()
    setLoginVerifiedEmail(normalized)
    setFieldError(null)

    if (isPreviewMode || !hasLoginPage) {
      advanceAfterLoginGate()
      return
    }

    setLoginResumeChecking(true)
    try {
      const status = await checkFormLoginResumeStatus(formId, normalized)
      setLoginResumeStatus(status)
      if (status.submissionBlocked) {
        setStep('login-limit')
        if (loginPage) {
          setVisitedPageIds((prev) =>
            prev.includes(loginPage.id) ? prev : [...prev, loginPage.id],
          )
        }
        return
      }
      if (status.showResumePrompt) {
        setStep('login-resume')
        if (loginPage) {
          setVisitedPageIds((prev) =>
            prev.includes(loginPage.id) ? prev : [...prev, loginPage.id],
          )
        }
        return
      }
    } catch {
      // Reprise / limite optionnelles : ne bloque pas le parcours.
    } finally {
      setLoginResumeChecking(false)
    }
    advanceAfterLoginGate()
  }

  function proceedAfterPasswordLogin() {
    setLoginPasswordVerified(true)
    setFieldError(null)
    advanceAfterLoginGate()
  }

  async function handleResumeSubmission() {
    if (!form || !loginResumeStatus) return
    const status = loginResumeStatus

    if (status.hasInProgressSession && status.inProgressSessionId) {
      setPublicSessionId(form.id, status.inProgressSessionId)
      setSessionId(status.inProgressSessionId)
      const hadPast = applyAnswersFromRecord(status.inProgressAnswers)
      const schedulingPageId = pages.find((page) => page.type === 'scheduling')?.id ?? null
      enterFormAfterResume(
        hadPast && schedulingPageId
          ? schedulingPageId
          : resolvePageIdForFieldId(status.inProgressLastFieldId),
      )
      if (hadPast) {
        setFieldError('Ce créneau est passé. Choisissez un nouvel horaire.')
      }
      return
    }

    if (status.hasCompletedSubmission) {
      clearPublicSessionId(form.id)
      const sid = getOrCreatePublicSessionId(form.id)
      setSessionId(sid)
      const hadPast = applyAnswersFromRecord(status.completedAnswers)
      const schedulingPageId = pages.find((page) => page.type === 'scheduling')?.id ?? null
      enterFormAfterResume(
        hadPast && schedulingPageId ? schedulingPageId : resolvePageIdForFieldId(null),
      )
      if (hadPast) {
        setFieldError('Ce créneau est passé. Choisissez un nouvel horaire.')
      }
    }
  }

  async function handleNewSubmission() {
    const email = loginVerifiedEmail
    if (!form || !email) return
    if (loginResumeStatus && !loginResumeStatus.allowNewSubmission) return
    try {
      await abandonFormLoginProgress(form.id, email)
    } catch {
      // best-effort
    }
    clearPublicSessionId(form.id)
    const sid = getOrCreatePublicSessionId(form.id)
    setSessionId(sid)
    setLoginResumeStatus(null)
    setAnswers({ ...initialDefaultsRef.current })
    advanceAfterLoginGate()
  }

  function handleLoginSignOut() {
    clearStoredLoginEmail(formId)
    clearStoredPasswordLogin(formId)
    clearPublicSessionId(formId)
    setLoginVerifiedEmail(null)
    setLoginPasswordVerified(false)
    setLoginResumeStatus(null)
    loginSkipHandledRef.current = null
    setAnswers({ ...initialDefaultsRef.current })
    setStep('fields')
    setPageId(loginPage?.id ?? null)
    setFieldIndex(0)
    setFieldError(null)
  }

  useEffect(() => {
    if (!isLoginPage || isPreviewMode || !Number.isFinite(formId)) return
    if (isPasswordLogin) {
      if (!readStoredPasswordLogin(formId)) return
      const skipKey = `${pageId ?? ''}:password`
      if (loginSkipHandledRef.current === skipKey) return
      loginSkipHandledRef.current = skipKey
      proceedAfterPasswordLogin()
      return
    }
    const stored = readStoredLoginEmail(formId)
    if (!stored) return
    const skipKey = `${pageId ?? ''}:${stored}`
    if (loginSkipHandledRef.current === skipKey) return
    loginSkipHandledRef.current = skipKey
    void proceedAfterLogin(stored)
  }, [formId, isLoginPage, isPasswordLogin, isPreviewMode, pageId])

  useEffect(() => {
    if (!pendingPostLoginEmail || !form) return
    const email = pendingPostLoginEmail
    setPendingPostLoginEmail(null)
    void proceedAfterLogin(email)
  }, [pendingPostLoginEmail, form])

  async function goNext() {
    // Mode pages Fillout : toute la page d’un coup, puis page suivante.
    if (usePageLogic) {
      if (currentLogicPage?.type === 'login') {
        if (!isPreviewMode && !loginVerifiedEmail) {
          setFieldError('Vérifiez votre e-mail pour continuer.')
          return
        }
        await advanceWithPageLogic()
        return
      }
      if (rejectPastSchedulingIfNeeded()) return
      if (currentLogicPage?.type === 'scheduling') {
        if (!schedulingBooked) {
          setFieldError('Réservez un créneau pour continuer.')
          return
        }
      }
      if (currentLogicPage?.type === 'payment') {
        if (!paymentConfirmed) {
          setFieldError('Effectuez le paiement pour continuer.')
          return
        }
      }
      for (const field of answerableOnPage) {
        const validation = validateField(field)
        if (validation) {
          setFieldError(validation)
          return
        }
      }
      const last = answerableOnPage[answerableOnPage.length - 1]
      await persistSession({ lastFieldId: last?.id ?? null })
      await advanceWithPageLogic()
      return
    }

    if (!currentField) {
      await handleSubmit()
      return
    }
    const validation = validateField(currentField)
    if (validation) {
      setFieldError(validation)
      return
    }
    await persistSession({ lastFieldId: currentField.id })
    if (isLastField) {
      await handleSubmit()
      return
    }
    setFieldIndex((index) => index + 1)
    setFieldError(null)
  }

  function goBack() {
    setFieldError(null)
    if (usePageLogic) {
      if (contentPageIndex > 0) {
        setPageId(contentPages[contentPageIndex - 1]?.id ?? null)
        setFieldIndex(0)
        return
      }
      if (hasCoverPage) setStep('cover')
      return
    }
    if (fieldIndex > 0) {
      setFieldIndex((index) => Math.max(0, index - 1))
      return
    }
    if (hasCoverPage) setStep('cover')
  }

  async function startForm() {
    setFieldIndex(0)
    setFieldError(null)

    if (usePageLogic && coverPage) {
      const nextId = resolveNextPageId(coverPage.id, pages, logicRules, visibilityCtx)
      const nextPage = nextId ? pages.find((page) => page.id === nextId) : null

      if (nextPage?.type === 'ending') {
        setActiveEndingPageId(nextPage.id)
        setVisitedPageIds([coverPage.id])
        await handleSubmit(nextPage.id)
        return
      }

      const fallback =
        pages.find((page) => page.type === 'form') ??
        pages.find(
          (page) =>
            page.type !== 'cover' && page.type !== 'ending' && page.type !== 'login',
        )
      const resolvedId = nextPage?.id ?? fallback?.id ?? pages[0]?.id ?? null
      if (!resolvedId) {
        await handleSubmit()
        return
      }

      setVisitedPageIds([coverPage.id, resolvedId])
      setPageId(resolvedId)
      setStep('fields')

      const firstPage = pages.find((page) => page.id === resolvedId)
      const hasBlocks = normalizeContentBlocks(firstPage?.contentBlocks).some((block) =>
        blockIsVisible(block),
      )
      const hasAnswerable = (firstPage?.fieldIds ?? []).some((id) => {
        const field = fieldsById.get(id)
        return field != null && !isDisplayField(field) && fieldIsVisible(field)
      })
      if (!hasBlocks && !hasAnswerable) {
        const followingId = resolveNextPageId(resolvedId, pages, logicRules, visibilityCtx)
        const following = followingId
          ? pages.find((page) => page.id === followingId)
          : null
        if (following?.type === 'ending') {
          setActiveEndingPageId(following.id)
          await handleSubmit(following.id)
          return
        }
        if (followingId) {
          setVisitedPageIds([coverPage.id, resolvedId, followingId])
          setPageId(followingId)
          await persistSession({ lastFieldId: fields[0]?.id ?? null })
          return
        }
        await handleSubmit()
        return
      }
      await persistSession({ lastFieldId: fields[0]?.id ?? null })
      return
    }

    setStep('fields')
    let nextPageId = pageId
    if (usePageLogic) {
      const first =
        pages.find((page) => page.type === 'form') ??
        pages.find(
          (page) =>
            page.type !== 'cover' && page.type !== 'ending' && page.type !== 'login',
        )
      nextPageId = first?.id ?? pages[0]?.id ?? null
      setPageId(nextPageId)
      if (nextPageId) setVisitedPageIds([nextPageId])
    }
    const firstPage = pages.find((page) => page.id === nextPageId)
    const hasBlocks = normalizeContentBlocks(firstPage?.contentBlocks).some((block) =>
      blockIsVisible(block),
    )
    const hasAnswerable = usePageLogic
      ? (firstPage?.fieldIds ?? []).some((id) => {
          const field = fieldsById.get(id)
          return field != null && !isDisplayField(field) && fieldIsVisible(field)
        })
      : fields.some((field) => !isDisplayField(field) && fieldIsVisible(field))
    if (!hasBlocks && !hasAnswerable) {
      await handleSubmit()
      return
    }
    await persistSession({ lastFieldId: fields[0]?.id ?? null })
  }

  function restartForm(options?: { restartFromPage?: boolean; restartPageId?: string }) {
    if (!form) return
    clearRedirectTimer()
    setRedirectPending(false)
    setFieldError(null)
    setAnswers({})
    setFieldIndex(0)
    setActiveEndingPageId(null)
    setVisitedPageIds([])
    clearPublicSessionId(form.id)
    clearStoredLoginEmail(form.id)
    setLoginVerifiedEmail(null)
    loginSkipHandledRef.current = null
    const sid = getOrCreatePublicSessionId(form.id)
    setSessionId(sid)

    const targetId =
      options?.restartFromPage === true && options.restartPageId
        ? options.restartPageId
        : null
    const target = targetId ? pages.find((page) => page.id === targetId) : null

    if (!target) {
      if (hasLoginPage && loginPage) {
        setStep('fields')
        setPageId(loginPage.id)
        return
      }
      if (hasCoverPage) {
        setStep('cover')
        const firstContent = pages.find(
          (page) =>
            page.type !== 'cover' && page.type !== 'ending' && page.type !== 'login',
        )
        setPageId(firstContent?.id ?? pages[0]?.id ?? null)
        return
      }
    }

    if (!target || target.type === 'cover') {
      setStep('cover')
      const firstContent = pages.find(
        (page) => page.type !== 'cover' && page.type !== 'ending' && page.type !== 'login',
      )
      setPageId(firstContent?.id ?? pages[0]?.id ?? null)
      return
    }

    if (target.type === 'ending') {
      setActiveEndingPageId(target.id)
      setStep('thanks')
      return
    }

    setStep('fields')
    setPageId(target.id)
    setVisitedPageIds([target.id])
  }

  function jumpToPreviewPage(targetPageId: string) {
    if (!form) return
    clearRedirectTimer()
    setRedirectPending(false)
    setFieldError(null)
    const target = pages.find((page) => page.id === targetPageId)
    const kind = target?.type ?? (targetPageId === '__ending__' ? 'ending' : targetPageId === '__cover__' ? 'cover' : 'form')
    if (kind === 'cover') {
      setStep('cover')
      return
    }
    if (kind === 'login') {
      setStep('fields')
      if (target?.id) setPageId(target.id)
      setFieldIndex(0)
      return
    }
    if (kind === 'ending') {
      setStep('thanks')
      return
    }
    setStep('fields')
    if (target?.id) setPageId(target.id)
    setFieldIndex(0)
  }

  async function handleSubmit(endingId?: string | null) {
    if (!form) return
    if (rejectPastSchedulingIfNeeded()) return
    const endingPageId =
      endingId ??
      activeEndingPageId ??
      pages.find((page) => page.type === 'ending')?.id ??
      null
    const visited = new Set(visitedPageIds)
    if (coverPage) visited.add(coverPage.id)
    if (pageId) visited.add(pageId)

    const assignedIds = new Set(pages.flatMap((item) => item.fieldIds ?? []))
    const fieldsToValidate = usePageLogic
      ? fields.filter((field) => {
          if (isSchedulingSlotField(field)) {
            return pages.some(
              (page) =>
                page.type === 'scheduling' &&
                visited.has(page.id) &&
                (page.fieldIds ?? []).includes(field.id),
            )
          }
          return pages.some((page) => {
            if (!visited.has(page.id) || page.type === 'ending') return false
            if ((page.fieldIds ?? []).includes(field.id)) return true
            return page.type === 'form' && !assignedIds.has(field.id)
          })
        })
      : fields.filter((field) => !isSchedulingSlotField(field) || Boolean((answers[field.id] ?? '').trim()))

    for (const field of fieldsToValidate) {
      const validation = validateField(field)
      if (validation) {
        const index = fields.findIndex((item) => item.id === field.id)
        setFieldIndex(Math.max(0, index))
        setStep('fields')
        setFieldError(validation)
        return
      }
    }

    setSubmitting(true)
    setFieldError(null)
    setRedirectPending(false)
    clearRedirectTimer()
    try {
      const verifiedEmail =
        !isPasswordLogin &&
        (loginVerifiedEmail?.trim().toLowerCase() ||
          (!isPreviewMode && hasLoginPage ? readStoredLoginEmail(form.id) : null))
      await submitPublicForm(form.id, {
        sessionId: sessionId ?? undefined,
        urlParams,
        respondentEmail: verifiedEmail || undefined,
        answers: fields.map((field) => ({
          fieldId: field.id,
          value: (answers[field.id] ?? '').trim() || null,
        })),
      })
      clearPublicSessionId(form.id)

      const endingPage =
        pages.find((page) => page.id === endingPageId && page.type === 'ending') ??
        pages.find((page) => page.type === 'ending')
      if (endingPage) setActiveEndingPageId(endingPage.id)
      const endingConfig = endingPage?.endingConfig
      const next = destinationFromEndingConfig(endingConfig)

      if (import.meta.env.DEV) {
        console.info('[Submit] endingConfig', endingConfig)
        console.info('[Submit] next', next)
      }

      // Toujours afficher Merci après un submit réussi.
      setStep('thanks')

      if (next && !isPreviewMode) {
        setRedirectPending(true)
        redirectTimerRef.current = window.setTimeout(() => {
          redirectTimerRef.current = null
          const result = navigateFormStep(next.destination, {
            navigate,
            isExternal: next.isExternal,
            replace: true,
          })
          if (import.meta.env.DEV) {
            console.info('[Submit] navigate result', result)
          }
          if (!result.ok) {
            setRedirectPending(false)
            setFieldError(result.error)
          }
        }, 2000)
      }
    } catch (err) {
      setFieldError(toUserFacingErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const previewPages =
    pages.length > 0
      ? pages.filter((page) => page.type !== 'ending')
      : [
          { id: '__cover__', type: 'cover', title: 'Couverture', navLabel: 'Couverture', fieldIds: [] },
          {
            id: '__fields__',
            type: 'form',
            title: 'Questions',
            navLabel: 'Questions',
            fieldIds: fields.map((field) => field.id),
          },
        ]
  const currentPreviewPageId =
    step === 'cover'
      ? previewPages.find((page) => page.type === 'cover')?.id ?? previewPages[0]?.id ?? null
      : step === 'thanks'
        ? null
        : pageId ??
          previewPages.find((page) => page.type === 'login')?.id ??
          previewPages.find((page) => page.type !== 'cover')?.id ??
          null

  function withPreview(node: ReactNode) {
    if (!isPreviewMode) return node
    return (
      <div className="flex min-h-screen flex-col bg-slate-100">
        <FormPreviewBar
          formTitle={form?.title ?? 'Aperçu'}
          pages={previewPages}
          currentPageId={currentPreviewPageId}
          onSelectPage={jumpToPreviewPage}
          showRestart={step === 'thanks'}
          onRestart={() => restartForm()}
          onExit={() => navigate(`/dashboard/forms/${formId}/edit`)}
          viewport={previewViewport}
          onViewportChange={setPreviewViewport}
        />
        <div
          className={
            previewViewport === 'mobile'
              ? 'flex min-h-0 flex-1 justify-center overflow-auto px-4 py-6'
              : 'min-h-0 flex-1 overflow-auto'
          }
        >
          <div
            className={
              previewViewport === 'mobile'
                ? 'h-full min-h-[680px] w-full max-w-[390px] overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl'
                : 'min-h-full w-full'
            }
          >
            {node}
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return withPreview(
      <div
        className="flex min-h-screen items-center justify-center px-6"
        style={{ backgroundColor: theme.canvasBg, color: theme.mutedColor }}
      >
        <p className="text-sm font-medium">Chargement du formulaire…</p>
      </div>
    )
  }

  if (error || !form) {
    return withPreview(
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        <h1 className="text-2xl font-semibold">Formulaire indisponible</h1>
        <p className="max-w-md text-sm" style={{ color: theme.mutedColor }}>
          {error ?? 'Ce formulaire n’est pas publié ou n’existe pas.'}
        </p>
        <Link to="/" className="text-sm font-medium text-[#2563eb] hover:underline">
          Retour à l’accueil
        </Link>
      </div>
    )
  }

  if (step === 'thanks') {
    const endingPage =
      pages.find((page) => page.id === activeEndingPageId && page.type === 'ending') ??
      pages.find((page) => page.type === 'ending')
    const thanksTitle =
      resolveTemplateTokens(endingPage?.title?.trim() || "Merci d'avoir répondu !", templateCtx)
    const thanksDescription = resolveTemplateTokens(
      endingPage?.description?.trim() || 'Votre réponse a bien été enregistrée.',
      templateCtx,
    )
    const endingConfig = normalizeEndingConfig(endingPage?.endingConfig)
    const hideIcon = endingConfig.hideIcon === true
    const hideBranding = endingConfig.hideBranding === true
    const orderedBlocks = endingConfig.blocks ?? []
    const progressBar = normalizeProgressBar(form.progressBar)
    const schedulingPage = pages.find((page) => page.type === 'scheduling')
    const schedulingMeta = schedulingPage
      ? parseSchedulingMeta(schedulingPage.description)
      : null
    const paymentPage = pages.find((page) => page.type === 'payment')
    const paymentConfig = paymentPage
      ? normalizePaymentConfig(paymentPage.paymentConfig)
      : null

    return withPreview(
      <div
        className="relative flex min-h-screen flex-col items-center justify-center px-6"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        {progressBar ? (
          <div className="absolute top-0 right-0 left-0 z-20 px-4 pt-3">
            <div className="mx-auto max-w-lg">
              <FormProgressBarView
                config={progressBar}
                currentStepId={endingPage?.progressStepId}
              />
            </div>
          </div>
        ) : null}
        <canvas
          ref={confettiCanvasRef}
          className="pointer-events-none absolute inset-0 z-50 h-full w-full"
          aria-hidden
        />

        <div className="relative z-10 flex w-full max-w-lg flex-col items-stretch">
          {orderedBlocks.map((block) => (
            <PublicEndingBlockView
              key={block.id}
              block={block}
              theme={theme}
              thanksTitle={thanksTitle}
              thanksDescription={thanksDescription}
              hideIcon={hideIcon}
              hideBranding={hideBranding}
              onRestart={restartForm}
              visibilityCtx={visibilityCtx}
              templateCtx={templateCtx}
            />
          ))}

          {endingConfig.showSchedulingDetails && schedulingMeta ? (
            <div
              className="mt-6 w-full rounded-2xl border px-4 py-4 text-left shadow-sm"
              style={{
                borderColor: theme.inputBorder,
                backgroundColor: theme.inputBg,
                color: theme.textColor,
              }}
            >
              <p className="text-base font-semibold">
                {schedulingMeta.eventName.trim() ||
                  `Réunion de ${schedulingMeta.durationLabel}`}
              </p>
              <ul className="mt-3 space-y-2.5 text-sm" style={{ color: theme.mutedColor }}>
                <li className="flex items-center gap-2.5">
                  <User size={15} className="shrink-0 opacity-70" aria-hidden />
                  <span>{schedulingMeta.organizer.trim() || 'Organisateur'}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Globe size={15} className="shrink-0 opacity-70" aria-hidden />
                  <span>{schedulingMeta.timezone || 'Europe/Paris'}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Clock size={15} className="shrink-0 opacity-70" aria-hidden />
                  <span>Date choisie</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Video size={15} className="shrink-0 opacity-70" aria-hidden />
                  <span>{nativeLocationLabel(schedulingMeta) || 'Google Meet'}</span>
                </li>
              </ul>
            </div>
          ) : null}

          {endingConfig.showPaymentDetails && paymentConfig ? (
            <PaymentReceiptCard config={paymentConfig} theme={theme} className="mt-6" />
          ) : null}

          {redirectPending ? (
            <p className="mt-4 text-xs font-medium tracking-wide" style={{ color: theme.mutedColor }}>
              Redirection en cours…
            </p>
          ) : null}
          {fieldError ? (
            <p className="mt-4 text-sm text-rose-400">Redirection impossible : {fieldError}</p>
          ) : null}
        </div>
      </div>
    )
  }

  if (step === 'login-limit') {
    const limitEmail =
      loginVerifiedEmail?.trim().toLowerCase() || readStoredLoginEmail(formId) || ''
    const limitTitle =
      loginResumeStatus?.limitTitle?.trim() ||
      loginPageConfig.limitTitle ||
      'Vous avez déjà soumis ce formulaire'
    const limitSubtitle =
      loginResumeStatus?.limitSubtitle?.trim() ||
      loginPageConfig.limitSubtitle ||
      'Contactez le propriétaire du formulaire.'
    return withPreview(
      <div
        className="relative flex min-h-screen flex-col items-center justify-center px-6"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        <div className="w-full max-w-xl">
          {loginResumeChecking ? (
            <p className="text-center text-sm" style={{ color: theme.mutedColor }}>
              Chargement…
            </p>
          ) : limitEmail ? (
            <LoginLimitView
              email={limitEmail}
              title={limitTitle}
              subtitle={limitSubtitle}
              theme={theme}
              onSignOut={handleLoginSignOut}
            />
          ) : null}
        </div>
      </div>,
    )
  }

  if (step === 'login-resume') {
    const resumeEmail =
      loginVerifiedEmail?.trim().toLowerCase() || readStoredLoginEmail(formId) || ''
    return withPreview(
      <div
        className="relative flex min-h-screen flex-col items-center justify-center px-6"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        <div className="w-full max-w-xl">
          {loginResumeChecking ? (
            <p className="text-center text-sm" style={{ color: theme.mutedColor }}>
              Chargement…
            </p>
          ) : loginResumeStatus && resumeEmail ? (
            <LoginResumeView
              email={resumeEmail}
              status={loginResumeStatus}
              theme={theme}
              allowNewSubmission={loginResumeStatus.allowNewSubmission}
              onResume={() => void handleResumeSubmission()}
              onNewSubmission={() => void handleNewSubmission()}
              onSignOut={handleLoginSignOut}
            />
          ) : null}
        </div>
      </div>,
    )
  }

  if (step === 'cover') {
    const descriptionRaw =
      (coverPage?.description ?? form.description)
      && (coverPage?.description ?? form.description)!.trim() !== 'Description (optionnel)'
      && (coverPage?.description ?? form.description)!.trim() !== 'Description (optional)'
        ? (coverPage?.description ?? form.description)!.trim()
        : null
    const description = descriptionRaw ? resolveTemplateTokens(descriptionRaw, templateCtx) : null
    const buttonLabel = resolveCoverButtonText(
      !coverPage?.buttonText?.trim() || coverPage.buttonText.trim() === 'Start'
        ? 'Commencer'
        : coverPage.buttonText.trim(),
      {
        fieldValues: answers,
        urlParams: Object.fromEntries(new URLSearchParams(window.location.search)),
        contact: contactEnrichment,
        calcValues,
        calculations,
      },
    )
    const title = resolveTemplateTokens(coverPage?.title?.trim() || form.title, templateCtx)
    const imageAbove = coverPage?.headerImage ?? coverPage?.imageAboveTitle
    const layout = coverPage?.customCoverLayout ?? 'centered'
    const media = coverPage?.coverLayoutMedia ?? coverPage?.coverMediaUrl ?? null
    const coverPos = coverPage?.coverImagePosition
    const isSplit = layout === 'split-left' || layout === 'split-right'
    const showSplitMedia = isSplit && !isMobileUi
    const isFullBg = layout === 'card'

    const content = (
      <div
        className={`relative z-10 flex w-full max-w-md flex-col ${
          showSplitMedia ? 'items-start text-left' : 'items-center text-center'
        }`}
      >
        {imageAbove ? (
          <SafeCoverImage
            src={imageAbove}
            alt=""
            className="mb-5 max-h-28 w-auto max-w-full object-contain"
          />
        ) : null}
        <h1 className="max-w-xl text-4xl font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="mt-4 max-w-lg text-base" style={{ color: isFullBg ? 'rgba(255,255,255,0.85)' : theme.mutedColor }}>
            {description}
          </p>
        )}
        <button
          type="button"
          onClick={() => void startForm()}
          className="mt-8 rounded-xl px-6 py-3 text-sm font-semibold transition hover:opacity-90"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          {buttonLabel}
        </button>
        <p className="mt-8 text-xs" style={{ color: isFullBg ? 'rgba(255,255,255,0.55)' : theme.mutedColor }}>
          Propulsé par AgenticForms
        </p>
      </div>
    )

    if (isSplit) {
      const mediaPanel = showSplitMedia ? (
        <div className="relative min-h-screen w-1/2 shrink-0 self-stretch overflow-hidden">
          {media ? (
            <SafeCoverImage
              src={media}
              alt=""
              fill
              className="object-cover"
              style={coverMediaObjectStyle(coverPos)}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
          )}
        </div>
      ) : null
      return withPreview(
        <div
          className="flex min-h-screen"
          style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
        >
          {layout === 'split-left' ? mediaPanel : null}
          <div
            className={`flex min-h-screen w-full flex-1 px-6 ${
              isMobileUi
                ? 'items-end justify-center pb-16 pt-10'
                : 'items-center justify-center py-10'
            }`}
          >
            {content}
          </div>
          {layout === 'split-right' ? mediaPanel : null}
        </div>
      )
    }

    if (isFullBg) {
      return withPreview(
        <div className="relative min-h-screen w-full" style={{ color: '#fff' }}>
          {media ? (
            <div className="absolute inset-0 h-full w-full overflow-hidden" aria-hidden>
              <SafeCoverImage
                src={media}
                alt=""
                fill
                className="object-cover"
                style={coverMediaObjectStyle(coverPos)}
              />
            </div>
          ) : (
            <div
              className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950"
              aria-hidden
            />
          )}
          <div className="absolute inset-0 bg-black/35" aria-hidden />
          <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-6 py-10">
            {content}
          </div>
        </div>
      )
    }

    return withPreview(
      <div
        className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        {content}
      </div>
    )
  }

  if (!pageHasCanvas && fields.length === 0) {
    return withPreview(
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        <h1 className="text-2xl font-semibold">{form.title}</h1>
        <p className="text-sm" style={{ color: theme.mutedColor }}>
          Ce formulaire ne contient aucun champ pour le moment.
        </p>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit()}
          className="rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          {submitting ? 'Envoi…' : 'Envoyer'}
        </button>
      </div>
    )
  }

  const progressTotal = usePageLogic
    ? Math.max(contentPages.length, 1)
    : Math.max(answerableFields.length, 1)
  const progressCurrent = usePageLogic
    ? Math.max(contentPageIndex + 1, 1)
    : fieldIndex + 1
  const respondentBadgeEmail =
    !isPreviewMode && hasLoginPage && step === 'fields' && !isLoginPage
      ? loginVerifiedEmail?.trim().toLowerCase() || readStoredLoginEmail(form.id) || null
      : null

  return withPreview(
    <div
      className="relative flex min-h-screen flex-col"
      style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
    >
      <MobileBackButton
        visible={showMobileBack}
        onClick={goBack}
        color={theme.textColor}
        disabled={submitting}
      />
      {normalizeProgressBar(form.progressBar) ? (
        <div className="absolute top-0 right-0 left-0 z-20 px-4 pt-3">
          <div className="mx-auto max-w-xl">
            <FormProgressBarView
              config={normalizeProgressBar(form.progressBar)!}
              currentStepId={pages.find((page) => page.id === pageId)?.progressStepId}
            />
          </div>
        </div>
      ) : null}
      <div className="h-1 w-full bg-white/10">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${(progressCurrent / progressTotal) * 100}%`,
            backgroundColor: theme.buttonBg,
          }}
        />
      </div>

      {respondentBadgeEmail ? (
        <div
          className="border-b px-4 py-2 text-center text-xs"
          style={{ borderColor: `${theme.inputBorder}66`, color: theme.mutedColor }}
        >
          Soumission en tant que{' '}
          <span className="font-medium" style={{ color: theme.textColor }}>
            {respondentBadgeEmail}
          </span>
        </div>
      ) : null}

      <div
        className={`flex flex-1 flex-col items-center justify-center px-6 ${
          showMobileBack ? 'pt-14 pb-12' : 'py-12'
        }`}
      >
        <div
          className={`flex w-full flex-col items-stretch ${
            nativeSchedulingFlow || isPaymentPage ? 'max-w-[920px]' : 'max-w-xl'
          }`}
        >
          {isReviewPage ? (
            <ReviewPageView
              title={currentLogicPage?.title || 'Veuillez vérifier votre soumission.'}
              description={currentLogicPage?.description || undefined}
              contentBlocks={normalizeContentBlocks(currentLogicPage?.contentBlocks)}
              rows={reviewRows}
              config={reviewConfig}
              theme={theme}
              submitting={submitting}
              visibilityCtx={visibilityCtx}
              onEditField={(fieldId, sourcePageId) => {
                if (!sourcePageId) return
                const targetPage = pages.find((p) => p.id === sourcePageId)
                if (targetPage?.type === 'scheduling') {
                  setNativeSchedulingConfirmed(false)
                  const targetFieldIds = new Set(targetPage.fieldIds ?? [])
                  const slotId =
                    fieldId != null &&
                    targetFieldIds.has(fieldId) &&
                    isSchedulingSlotField(fieldsById.get(fieldId) ?? {})
                      ? fieldId
                      : fields.find(
                          (field) =>
                            isSchedulingSlotField(field) && targetFieldIds.has(field.id),
                        )?.id
                  if (slotId != null) {
                    setAnswer(slotId, '')
                  }
                }
                setVisitedPageIds((prev) =>
                  prev.includes(sourcePageId) ? prev : [...prev, sourcePageId],
                )
                setPageId(sourcePageId)
                if (fieldId != null) {
                  const index = fields.findIndex((field) => field.id === fieldId)
                  setFieldIndex(index >= 0 ? index : 0)
                } else {
                  setFieldIndex(0)
                }
                setFieldError(null)
              }}
              onSubmit={() => void goNext()}
            />
          ) : usePageLogic && isLoginPage ? (
            isPasswordLogin ? (
              <LoginPasswordPublicView
                formId={formId}
                config={loginConfig}
                theme={theme}
                alreadyVerified={
                  loginPasswordVerified ||
                  (!isPreviewMode && readStoredPasswordLogin(formId))
                }
                onVerified={proceedAfterPasswordLogin}
              />
            ) : (
              <LoginPublicView
                formId={formId}
                config={loginConfig}
                theme={theme}
                alreadyVerifiedEmail={loginVerifiedEmail}
                onVerified={(email) => void proceedAfterLogin(email)}
              />
            )
          ) : usePageLogic && isSchedulingPage ? (
            <SchedulingPublicView
              meta={publicSchedulingMeta}
              booked={schedulingBooked}
              theme={theme}
              formId={formId}
              organizerLabel={publicSchedulingMeta.organizer}
              bookingFields={(currentLogicPage?.fieldIds ?? [])
                .map((id) => fieldsById.get(id))
                .filter((field): field is NonNullable<typeof field> => Boolean(field))
                .filter((field) => !isSchedulingSlotField(field))
                .map((field) => ({
                  id: field.id,
                  label: field.label,
                  uiComponent: field.uiComponent,
                  fieldType: field.fieldType,
                  required: field.required,
                  options: field.options ?? [],
                  placeholder: field.placeholder ?? null,
                }))}
              prefills={(() => {
                const name = resolveTemplateTokens(publicSchedulingMeta.prefillName, templateCtx).trim()
                const email = resolveTemplateTokens(publicSchedulingMeta.prefillEmail, templateCtx).trim()
                const nameLooksLikeEmail = name.includes('@')
                const emailLooksLikeEmail = email.includes('@')
                if (nameLooksLikeEmail && !emailLooksLikeEmail) {
                  return { name: email, email: name }
                }
                return { name, email }
              })()}
              onFieldAnswers={(nextAnswers) => {
                setAnswers((current) => ({ ...current, ...nextAnswers }))
                setFieldError(null)
                schedulePersist()
              }}
              onBooked={(value, eventId) => {
                setNativeSchedulingConfirmed(true)
                setLastBookingEventId(eventId)
                if (schedulingSlotField) setAnswer(schedulingSlotField.id, value)
                setFieldError(null)
                schedulePersist()
              }}
              previousEventId={lastBookingEventId}
              onModify={() => {
                setNativeSchedulingConfirmed(false)
                if (schedulingSlotField) setAnswer(schedulingSlotField.id, '')
              }}
            />
          ) : usePageLogic && isPaymentPage && paymentConfig && currentLogicPage ? (
            <div className="space-y-4">
              <PublicPaymentCheckout
                formId={formId}
                pageId={currentLogicPage.id}
                config={paymentConfig}
                theme={theme}
                paid={paymentConfirmed}
                isPreview={isPreviewMode}
                emailPrefill={
                  loginVerifiedEmail
                  || resolveTemplateTokens(paymentConfig.prefillEmailRef, templateCtx).trim()
                  || null
                }
                discountPrefill={
                  paymentConfig.prefillFields
                    ? resolveTemplateTokens(paymentConfig.prefillDiscountRef, templateCtx).trim() || null
                    : null
                }
                onPaid={() => {
                  setPaymentConfirmed(true)
                  setFieldError(null)
                  schedulePersist()
                }}
              />
            </div>
          ) : usePageLogic ? (
            <div className="flex flex-col gap-4">
              {(() => {
                let hideSectionContent = false
                return pageCanvasItems.map((item) => {
                  if (item.kind === 'block') {
                    if (hideSectionContent) return null
                    return (
                      <PublicEndingBlockView
                        key={`block-${item.block.id}`}
                        block={item.block}
                        theme={theme}
                        visibilityCtx={visibilityCtx}
                        templateCtx={templateCtx}
                      />
                    )
                  }
                  const field = resolvePublicField(item.field)
                  if (isSectionCollapseField(field)) {
                    const collapsible = resolveSectionCollapsible(field.settings)
                    const collapsed =
                      collapsible && collapsedSections[field.id] === true
                    hideSectionContent = collapsed
                    return (
                      <SectionCollapsePublic
                        key={`field-${field.id}`}
                        field={field}
                        theme={theme}
                        collapsed={collapsed}
                        onToggle={() => {
                          if (!collapsible) return
                          setCollapsedSections((current) => ({
                            ...current,
                            [field.id]: !current[field.id],
                          }))
                        }}
                      />
                    )
                  }
                  if (hideSectionContent) return null
                  const hideCaptchaChrome =
                    field.fieldType === 'CAPTCHA' &&
                    resolveCaptchaVersion(field.settings) === 'invisible'
                  const hideLabelChrome =
                    hideCaptchaChrome || field.fieldType === 'CHECKBOX'
                  return (
                    <div key={`field-${field.id}`} className="w-full text-left">
                      {!hideLabelChrome ? (
                        <>
                          <h2 className="text-2xl font-semibold leading-tight">
                            {field.label}
                          </h2>
                          {field.settings?.caption ? (
                            <p className="mt-1 text-sm" style={{ color: theme.mutedColor }}>
                              {field.settings.caption}
                            </p>
                          ) : null}
                          {field.required ? (
                            <p
                              className="mt-1 text-xs font-medium uppercase tracking-wide"
                              style={{ color: theme.mutedColor }}
                            >
                              Obligatoire
                            </p>
                          ) : null}
                        </>
                      ) : null}
                      <div
                        className={
                          hideLabelChrome && !hideCaptchaChrome
                            ? ''
                            : hideCaptchaChrome
                              ? ''
                              : 'mt-4'
                        }
                      >
                        <FieldInput
                          field={field}
                          formId={formId}
                          value={answers[field.id] ?? ''}
                          theme={theme}
                          answers={answers}
                          onChange={(value) => setAnswer(field.id, value)}
                        />
                      </div>
                    </div>
                  )
                })
              })()}
            </div>
          ) : (
            <>
              <p
                className="mb-3 text-center text-xs font-semibold uppercase tracking-wide"
                style={{ color: theme.mutedColor }}
              >
                Question {fieldIndex + 1} / {answerableFields.length}
                {currentField?.required ? ' · Obligatoire' : ''}
              </p>
              {currentPublicField?.fieldType !== 'CHECKBOX' ? (
                <>
                  <h2 className="text-center text-3xl font-semibold leading-tight">
                    {currentPublicField?.label}
                  </h2>
                  {currentPublicField?.settings?.caption ? (
                    <p className="mt-2 text-center text-sm" style={{ color: theme.mutedColor }}>
                      {currentPublicField.settings.caption}
                    </p>
                  ) : null}
                </>
              ) : null}
              <div className={currentPublicField?.fieldType === 'CHECKBOX' ? 'mt-2' : 'mt-8'}>
                {currentPublicField && (
                  <FieldInput
                    field={currentPublicField}
                    formId={formId}
                    value={answers[currentPublicField.id] ?? ''}
                    theme={theme}
                    answers={answers}
                    onChange={(value) => setAnswer(currentPublicField.id, value)}
                  />
                )}
              </div>
            </>
          )}

          {fieldError && (
            <p className="mt-4 text-center text-sm text-rose-400">{fieldError}</p>
          )}

          {!isReviewPage && !isLoginPage && !nativeSchedulingFlow && !isPaymentPage ? (
          <div className="mt-8 flex items-center justify-center gap-3">
            {!isMobileUi && canGoBackInForm ? (
              <button
                type="button"
                disabled={submitting}
                onClick={goBack}
                className="rounded-xl border px-4 py-3 text-sm font-medium disabled:opacity-60"
                style={{ borderColor: theme.inputBorder, color: theme.textColor }}
              >
                Retour
              </button>
            ) : null}
            <button
              type="button"
              disabled={submitting}
              onClick={() => void goNext()}
              className="rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
            >
              {submitting ? 'Envoi…' : isLastField ? 'Envoyer' : 'OK'}
            </button>
          </div>
          ) : (nativeSchedulingFlow && schedulingBooked) || (isPaymentPage && paymentConfirmed) ? (
          <div className="mt-8 flex items-center justify-center gap-3">
            {!isMobileUi && canGoBackInForm ? (
              <button
                type="button"
                disabled={submitting}
                onClick={goBack}
                className="rounded-xl border px-4 py-3 text-sm font-medium disabled:opacity-60"
                style={{ borderColor: theme.inputBorder, color: theme.textColor }}
              >
                Retour
              </button>
            ) : null}
            <button
              type="button"
              disabled={submitting}
              onClick={() => void goNext()}
              className="rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
            >
              {submitting ? 'Envoi…' : 'Suivant'}
            </button>
          </div>
          ) : canGoBackInForm && !isMobileUi && !nativeSchedulingFlow && !isPaymentPage ? (
            <div className="mt-4 flex justify-start">
              <button
                type="button"
                disabled={submitting}
                onClick={goBack}
                className="rounded-xl border px-4 py-3 text-sm font-medium disabled:opacity-60"
                style={{ borderColor: theme.inputBorder, color: theme.textColor }}
              >
                Retour
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function FieldInput({
  field,
  value,
  theme,
  onChange,
  formId,
  answers = {},
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
  formId: number
  answers?: Record<number, string>
}) {
  const inputClass =
    'w-full rounded-xl border px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40'
  const inputStyle = {
    backgroundColor: theme.inputBg,
    borderColor: theme.inputBorder,
    color: theme.textColor,
  }

  switch (field.fieldType) {
    case 'TEXTAREA': {
      const rows = resolveTextareaRows(field.settings)
      return (
        <textarea
          rows={rows}
          value={value}
          placeholder={field.placeholder ?? undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass} ${field.settings?.halfWidth ? 'max-w-[50%]' : ''} resize-y`}
          style={inputStyle}
        />
      )
    }
    case 'RICH_TEXT':
      return (
        <RichTextEditor
          value={value}
          onChange={(html) => onChange(normalizeEditableRichTextHtml(html))}
          minHeight={140}
          style={{
            borderColor: theme.inputBorder,
            backgroundColor: theme.inputBg,
            color: theme.textColor,
          }}
          toolbarStyle={{ borderColor: theme.inputBorder, color: theme.textColor }}
          editorStyle={{ color: theme.textColor }}
          aria-label={field.label}
        />
      )
    case 'SINGLE_CHOICE':
      return (
        <MultipleChoicePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'DROPDOWN':
      return (
        <DropdownPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'MULTISELECT':
      return (
        <MultiselectPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'SWITCH':
      return (
        <SwitchPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'CHECKBOX':
      return (
        <CheckboxPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'CHOICE_MATRIX':
      return (
        <ChoiceMatrixPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'PICTURE_CHOICE':
      return (
        <PictureChoicePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'MULTIPLE_CHOICE':
      return (
        <CheckboxesPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'RATING':
      return (
        <RatingPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'SLIDER':
      return (
        <SliderPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'OPINION_SCALE':
      return (
        <OpinionScalePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'SUBMISSION_PICKER':
      return (
        <SubmissionPickerPublicInput
          formId={formId}
          field={field}
          value={value}
          theme={theme}
          onChange={onChange}
        />
      )
    case 'SUBFORM':
      return (
        <SubformPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'TABLE':
      return (
        <TablePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'DATE':
      return (
        <DatePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'DATE_TIME':
      return (
        <DateTimePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'TIME':
      return (
        <TimePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'DATE_RANGE':
      return (
        <DateRangePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'NUMBER':
      return (
        <input
          type="number"
          value={value}
          placeholder={field.placeholder ?? undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass} ${field.settings?.halfWidth ? 'max-w-[50%]' : ''}`}
          style={inputStyle}
          inputMode="decimal"
        />
      )
    case 'CURRENCY':
      return (
        <CurrencyPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'EMAIL':
      return (
        <div className="relative">
          <Mail
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-55"
            style={{ color: theme.mutedColor }}
            aria-hidden
          />
          <input
            type="text"
            value={value}
            placeholder={field.placeholder ?? 'email@exemple.fr'}
            onChange={(event) => onChange(event.target.value)}
            className={`${inputClass} pl-11`}
            style={inputStyle}
            autoComplete="email"
            inputMode="email"
          />
        </div>
      )
    case 'URL':
      return (
        <div
          className={`relative ${field.settings?.halfWidth ? 'max-w-[50%]' : ''}`}
        >
          <LinkIcon
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-55"
            style={{ color: theme.mutedColor }}
            aria-hidden
          />
          <input
            type="url"
            value={value}
            placeholder={field.placeholder ?? 'https://'}
            onChange={(event) => onChange(event.target.value)}
            className={`${inputClass} pl-11`}
            style={inputStyle}
            autoComplete="url"
            inputMode="url"
          />
        </div>
      )
    case 'COLOR':
      return (
        <ColorPublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'PASSWORD':
      return (
        <input
          type="password"
          value={value}
          placeholder={field.placeholder ?? undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass} ${field.settings?.halfWidth ? 'max-w-[50%]' : ''}`}
          style={inputStyle}
          autoComplete="new-password"
        />
      )
    case 'FILE':
      return (
        <FileUploadInput
          value={value}
          onChange={onChange}
          settings={field.settings}
          textColor={theme.textColor}
          mutedColor={theme.mutedColor}
          borderColor={theme.inputBorder}
          zoneBg={theme.inputBg}
          className={field.settings?.halfWidth ? 'max-w-[50%]' : ''}
          captureGlobalPaste
        />
      )
    case 'SIGNATURE':
      return (
        <SignatureInput
          value={value}
          onChange={onChange}
          settings={field.settings}
          textColor={theme.textColor}
          mutedColor={theme.mutedColor}
          borderColor={theme.inputBorder}
          buttonBg={theme.inputBg}
          className={field.settings?.halfWidth ? 'max-w-[50%]' : ''}
        />
      )
    case 'RANKING':
      return (
        <RankingPublicInput
          field={field}
          value={value}
          theme={theme}
          onChange={onChange}
          answers={answers}
        />
      )
    case 'PHONE':
      return (
        <PhonePublicInput field={field} value={value} theme={theme} onChange={onChange} />
      )
    case 'ADDRESS':
      return (
        <AddressFieldInput
          field={field}
          value={value}
          theme={theme}
          onChange={onChange}
        />
      )
    case 'CAPTCHA':
      return (
        <CaptchaFieldInput
          field={field}
          value={value}
          theme={theme}
          onChange={onChange}
        />
      )
    case 'LOCATION':
      return (
        <LocationFieldInput
          field={field}
          value={value}
          theme={theme}
          onChange={onChange}
        />
      )
    case 'VOICE':
      return (
        <VoiceFieldInput
          field={field}
          value={value}
          theme={theme}
          onChange={onChange}
        />
      )
    case 'TEXT':
    default:
      return (
        <input
          type="text"
          value={value}
          placeholder={field.placeholder ?? undefined}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          style={inputStyle}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              ;(event.currentTarget.form as HTMLFormElement | null)?.requestSubmit?.()
            }
          }}
        />
      )
  }
}

function AddressFieldInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const settings = field.settings ?? {}
  const showLine2 = settings.showAddressLine2 === true
  const fixedCountry = settings.fixedCountry === true
  const defaultCountry = settings.country?.trim() || 'France'
  const requiredKeys = new Set(
    resolveAddressRequiredSubfields(settings, field.required),
  )

  const parsed = parseAddressValue(value)
  const display: AddressValue = {
    address: parsed.address ?? '',
    address2: parsed.address2 ?? '',
    city: parsed.city ?? '',
    state: parsed.state ?? '',
    zip: parsed.zip ?? '',
    country: fixedCountry
      ? defaultCountry
      : parsed.country || defaultCountry,
  }

  function patch(partial: Partial<AddressValue>) {
    const next: AddressValue = {
      ...display,
      ...partial,
      country: fixedCountry
        ? defaultCountry
        : (partial.country ?? display.country ?? defaultCountry),
    }
    onChange(serializeAddressValue(next))
  }

  const inputClass =
    'w-full rounded-xl border px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40'
  const inputStyle = {
    backgroundColor: theme.inputBg,
    borderColor: theme.inputBorder,
    color: theme.textColor,
  }
  const labelStyle = { color: theme.mutedColor }

  function SubLabel({
    text,
    subKey,
  }: {
    text: string
    subKey: keyof AddressValue
  }) {
    const required = requiredKeys.has(subKey as never)
    return (
      <p className="mb-1 text-xs font-medium" style={labelStyle}>
        {text}
        {required ? <span className="text-rose-400"> *</span> : null}
      </p>
    )
  }

  return (
    <div className="space-y-3 text-left">
      <div>
        <SubLabel text="Adresse" subKey="address" />
        <input
          type="text"
          value={display.address ?? ''}
          placeholder={
            settings.defaultAddress || field.placeholder || 'Adresse'
          }
          onChange={(event) => patch({ address: event.target.value })}
          className={inputClass}
          style={inputStyle}
        />
      </div>

      {showLine2 ? (
        <div>
          <SubLabel text="Adresse ligne 2" subKey="address2" />
          <input
            type="text"
            value={display.address2 ?? ''}
            placeholder={settings.defaultAddress2 || 'Complément d’adresse'}
            onChange={(event) => patch({ address2: event.target.value })}
            className={inputClass}
            style={inputStyle}
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <SubLabel text="Ville" subKey="city" />
          <input
            type="text"
            value={display.city ?? ''}
            placeholder={settings.defaultCity || 'Ville'}
            onChange={(event) => patch({ city: event.target.value })}
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div>
          <SubLabel text="État / Province" subKey="state" />
          <input
            type="text"
            value={display.state ?? ''}
            placeholder={settings.defaultState || 'État / Province'}
            onChange={(event) => patch({ state: event.target.value })}
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div>
          <SubLabel text="Code postal" subKey="zip" />
          <input
            type="text"
            value={display.zip ?? ''}
            placeholder={settings.defaultZip || 'Code postal'}
            onChange={(event) => patch({ zip: event.target.value })}
            className={inputClass}
            style={inputStyle}
          />
        </div>
      </div>

      {!fixedCountry ? (
        <div>
          <SubLabel text="Pays" subKey="country" />
          <select
            value={display.country || defaultCountry}
            onChange={(event) => patch({ country: event.target.value })}
            className={inputClass}
            style={inputStyle}
          >
            {ADDRESS_COUNTRIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  )
}

function CaptchaFieldInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const version = resolveCaptchaVersion(field.settings)

  return (
    <div className="text-left">
      <RecaptchaWidget version={version} onToken={onChange} />
      {version === 'invisible' && value ? (
        <p className="mt-2 text-xs" style={{ color: theme.mutedColor }}>
          Vérification réussie.
        </p>
      ) : null}
    </div>
  )
}

function PictureChoicePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const settings = field.settings
  const multi = allowMultiplePictures(settings)
  const imageHeight = resolveImageHeight(settings)
  const optionBg = resolveOptionBgColor(settings)
  const compact = resolvePictureLayout(settings) === 'compact'
  const onePerLineMobile = settings?.onePerLineMobile === true
  const baseOptions = field.options?.length ? field.options : DEFAULT_PICTURE_CHOICE_OPTIONS
  const options = useMemo(() => {
    if (!shouldRandomizeOptions(settings)) return baseOptions
    return shuffleOptions(baseOptions, `${field.id}:${baseOptions.join('|')}`)
  }, [field.id, field.options, settings])
  const images = resolveOptionImages(baseOptions, settings)
  const selected = value
    ? value.split(',').map((item) => item.trim()).filter(Boolean)
    : []

  function submitValue(option: string): string {
    return resolveOptionSubmitValue(option, baseOptions, settings)
  }

  function isSelected(option: string): boolean {
    const submit = submitValue(option)
    return selected.includes(submit) || selected.includes(option)
  }

  function selectOption(option: string) {
    const submit = submitValue(option)
    if (!multi) {
      onChange(submit)
      return
    }
    if (selected.includes(submit) || selected.includes(option)) {
      onChange(
        selected
          .filter((item) => item !== submit && item !== option)
          .join(', '),
      )
      return
    }
    onChange([...selected, submit].join(', '))
  }

  return (
    <div
      className={`grid gap-3 ${
        compact
          ? 'grid-cols-2 sm:grid-cols-3'
          : onePerLineMobile
            ? 'grid-cols-1 sm:grid-cols-2'
            : 'grid-cols-2'
      }`}
    >
      {options.map((option) => {
        const selectedOption = isSelected(option)
        const imageUrl = images[baseOptions.indexOf(option)]
        const index = baseOptions.indexOf(option)
        return (
          <button
            key={`${option}-${index}`}
            type="button"
            onClick={() => selectOption(option)}
            className="overflow-hidden rounded-xl border text-left transition"
            style={{
              backgroundColor: optionBg,
              borderColor: selectedOption ? theme.buttonBg : theme.inputBorder,
              color: theme.textColor,
            }}
          >
            <div className="relative w-full overflow-hidden" style={{ height: imageHeight }}>
              {imageUrl ? (
                <SafeCoverImage src={imageUrl} alt={option} fill className="object-cover" />
              ) : (
                <div
                  className="absolute inset-0"
                  style={{ background: placeholderGradient(Math.max(0, index)) }}
                />
              )}
            </div>
            <div className="flex items-center gap-2 px-3 py-2.5 text-sm">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center border text-[9px] ${
                  multi ? 'rounded' : 'rounded-full'
                }`}
                style={{
                  borderColor: selectedOption ? theme.buttonBg : theme.inputBorder,
                  backgroundColor: selectedOption ? theme.buttonBg : 'transparent',
                  color: selectedOption ? theme.buttonText : theme.mutedColor,
                }}
              >
                {selectedOption ? (multi ? '✓' : '●') : ''}
              </span>
              <span className="min-w-0">{option}</span>
            </div>
          </button>
        )
      })}
    </div>
  )
}

function SwitchPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const onValue = resolveSwitchOnValue(field.options, field.settings)
  const offValue = resolveSwitchOffValue(field.options, field.settings)
  const checked = isSwitchOn(value, field.options, field.settings)

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={field.label}
      onClick={() => onChange(checked ? offValue : onValue)}
      className="relative inline-flex h-8 w-14 items-center rounded-full transition focus:outline-none focus:ring-2 focus:ring-[#2563eb]/40"
      style={{
        backgroundColor: checked ? theme.buttonBg : theme.inputBorder,
      }}
    >
      <span
        className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition ${
          checked ? 'left-7' : 'left-1'
        }`}
      />
    </button>
  )
}

function CheckboxPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const onValue = resolveCheckboxOnValue(field.options, field.settings)
  const checked = isCheckboxOn(value, field.options, field.settings)

  return (
    <div className="text-left">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(checked ? '' : onValue)}
        className="flex w-full items-start gap-3 text-left focus:outline-none"
      >
        <span
          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2"
          style={{
            borderColor: checked ? theme.buttonBg : theme.inputBorder,
            backgroundColor: checked ? theme.buttonBg : 'transparent',
            color: theme.buttonText,
          }}
          aria-hidden
        >
          {checked ? '✓' : ''}
        </span>
        <span className="min-w-0">
          <span className="block text-lg font-semibold leading-snug" style={{ color: theme.textColor }}>
            {field.label}
          </span>
          {field.settings?.caption ? (
            <span className="mt-1 block text-sm" style={{ color: theme.mutedColor }}>
              {field.settings.caption}
            </span>
          ) : null}
          {field.required ? (
            <span
              className="mt-1 block text-xs font-medium uppercase tracking-wide"
              style={{ color: theme.mutedColor }}
            >
              Obligatoire
            </span>
          ) : null}
        </span>
      </button>
    </div>
  )
}

function MultiselectPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const settings = field.settings
  const baseOptions = field.options?.length ? field.options : DEFAULT_DROPDOWN_OPTIONS
  const options = useMemo(() => {
    if (!shouldRandomizeOptions(settings)) return baseOptions
    return shuffleOptions(baseOptions, `${field.id}:${baseOptions.join('|')}`)
  }, [field.id, field.options, settings])
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const placeholder = field.placeholder?.trim() || 'Sélectionner…'
  const max = typeof settings?.maxSelections === 'number' ? settings.maxSelections : null
  const preserveOrder = settings?.preserveValueOrder === true

  const selected = useMemo(
    () => (value ? value.split(',').map((item) => item.trim()).filter(Boolean) : []),
    [value],
  )

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  function submitValue(option: string): string {
    return resolveOptionSubmitValue(option, baseOptions, settings)
  }

  function isSelected(option: string): boolean {
    const submit = submitValue(option)
    return selected.includes(submit) || selected.includes(option)
  }

  function toggleOption(option: string) {
    const submit = submitValue(option)
    const already = isSelected(option)
    let next: string[]
    if (already) {
      next = selected.filter((item) => item !== submit && item !== option)
    } else {
      if (max != null && selected.length >= max) return
      next = [...selected, submit]
    }
    if (!preserveOrder) {
      const selectedSet = new Set(next)
      next = baseOptions
        .map((item) => submitValue(item))
        .filter((item) => selectedSet.has(item))
    }
    onChange(next.join(', '))
  }

  const displayLabels = selected.map((item) => {
    const match = baseOptions.find(
      (option) => option === item || submitValue(option) === item,
    )
    return match ?? item
  })

  return (
    <div className="relative text-left" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40"
        style={{
          backgroundColor: theme.inputBg,
          borderColor: theme.inputBorder,
          color: theme.textColor,
        }}
        aria-expanded={open}
      >
        <span className={`min-w-0 truncate ${displayLabels.length ? '' : 'opacity-60'}`}>
          {displayLabels.length ? displayLabels.join(', ') : placeholder}
        </span>
        <ChevronDown
          size={18}
          className={`shrink-0 opacity-55 transition ${open ? 'rotate-180' : ''}`}
          style={{ color: theme.mutedColor }}
          aria-hidden
        />
      </button>
      {open ? (
        <div
          className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-xl border py-1 shadow-xl"
          style={{
            backgroundColor: theme.inputBg,
            borderColor: theme.inputBorder,
            color: theme.textColor,
          }}
        >
          {options.map((option) => {
            const checked = isSelected(option)
            return (
              <button
                key={option}
                type="button"
                onClick={() => toggleOption(option)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-black/5"
              >
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px]"
                  style={{
                    borderColor: checked ? theme.buttonBg : theme.inputBorder,
                    backgroundColor: checked ? theme.buttonBg : 'transparent',
                    color: checked ? theme.buttonText : theme.mutedColor,
                  }}
                >
                  {checked ? '✓' : ''}
                </span>
                <span className="min-w-0">{option}</span>
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function DropdownPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const settings = field.settings
  const showOther = allowOtherOption(settings)
  const baseOptions = field.options?.length ? field.options : DEFAULT_DROPDOWN_OPTIONS
  const options = useMemo(() => {
    if (!shouldRandomizeOptions(settings)) return baseOptions
    return shuffleOptions(baseOptions, `${field.id}:${baseOptions.join('|')}`)
  }, [field.id, field.options, settings])
  const otherSelected = isOtherSelectedValue(value)
  const [otherText, setOtherText] = useState(otherFreeText(value))
  const placeholder = field.placeholder?.trim() || 'Sélectionner…'

  useEffect(() => {
    setOtherText(otherFreeText(value))
  }, [value])

  function selectValueForOption(option: string): string {
    return resolveOptionSubmitValue(option, baseOptions, settings)
  }

  function currentSelectValue(): string {
    if (!value) return ''
    if (otherSelected) return '__other__'
    const match = baseOptions.find((option) => {
      const submit = selectValueForOption(option)
      return value === submit || value === option
    })
    return match ? selectValueForOption(match) : value
  }

  return (
    <div className="space-y-3 text-left">
      <div className="relative">
        <select
          value={currentSelectValue()}
          onChange={(event) => {
            const next = event.target.value
            if (next === '__other__') {
              onChange(serializeOtherValue(otherText))
              return
            }
            onChange(next)
          }}
          className="w-full appearance-none rounded-xl border px-4 py-3 pr-10 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40"
          style={{
            backgroundColor: theme.inputBg,
            borderColor: theme.inputBorder,
            color: theme.textColor,
          }}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => {
            const submit = selectValueForOption(option)
            return (
              <option key={`${option}-${submit}`} value={submit}>
                {option}
              </option>
            )
          })}
          {showOther ? (
            <option value="__other__">{OTHER_OPTION_LABEL}</option>
          ) : null}
        </select>
        <ChevronDown
          size={18}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 opacity-55"
          style={{ color: theme.mutedColor }}
          aria-hidden
        />
      </div>
      {showOther && otherSelected ? (
        <input
          value={otherText}
          onChange={(event) => {
            const next = event.target.value
            setOtherText(next)
            onChange(serializeOtherValue(next))
          }}
          placeholder="Précisez…"
          className="w-full rounded-xl border px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40"
          style={{
            backgroundColor: theme.inputBg,
            borderColor: theme.inputBorder,
            color: theme.textColor,
          }}
        />
      ) : null}
    </div>
  )
}

function CurrencyPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const symbol = currencySymbolFor(resolveCurrencyCode(field.settings))
  const amount = parseCurrencyAmount(value)
  const conversionLine = formatConvertedCurrencyLine(amount, field.settings)

  return (
    <div className={field.settings?.halfWidth ? 'max-w-[50%]' : undefined}>
      <div
        className="flex items-center gap-2 rounded-xl border px-4 py-3"
        style={{
          backgroundColor: theme.inputBg,
          borderColor: theme.inputBorder,
          color: theme.textColor,
        }}
      >
        <span className="shrink-0 font-medium" style={{ color: theme.textColor }}>
          {symbol}
        </span>
        <input
          type="text"
          inputMode="decimal"
          value={value}
          placeholder={field.placeholder ?? '0.00'}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
          style={{ color: theme.textColor }}
          aria-label={field.label}
        />
      </div>
      {conversionLine ? (
        <p className="mt-1.5 text-sm" style={{ color: theme.mutedColor }}>
          {conversionLine}
        </p>
      ) : null}
    </div>
  )
}

function PhonePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const settings = field.settings ?? {}
  const fallbackCountry = resolvePhoneCountry(settings)
  const hideCountry = resolveHideCountrySelection(settings)
  const lockCountry = resolvePhoneDefaultCountryEnabled(settings)
  const parsed = parsePhoneValue(value, fallbackCountry)
  const countryCode = lockCountry ? fallbackCountry : parsed.country || fallbackCountry
  const country = phoneCountryMeta(countryCode)

  function commit(next: { country?: string; number?: string }) {
    onChange(
      serializePhoneValue({
        country: next.country ?? countryCode,
        number: next.number ?? parsed.number,
      }),
    )
  }

  return (
    <div className={settings.halfWidth ? 'max-w-[50%]' : undefined}>
      <div
        className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
        style={{
          backgroundColor: theme.inputBg,
          borderColor: theme.inputBorder,
          color: theme.textColor,
        }}
      >
        {hideCountry ? (
          <Phone
            size={18}
            className="shrink-0 opacity-55"
            style={{ color: theme.mutedColor }}
            aria-hidden
          />
        ) : (
          <label className="relative inline-flex shrink-0 items-center gap-1">
            <span className="pointer-events-none text-base leading-none" aria-hidden>
              {country.flag}
            </span>
            <ChevronDown
              size={14}
              strokeWidth={2}
              className="pointer-events-none opacity-70"
              style={{ color: theme.mutedColor }}
              aria-hidden
            />
            <select
              value={countryCode}
              disabled={lockCountry}
              onChange={(event) => commit({ country: event.target.value })}
              className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
              aria-label="Pays"
            >
              {PHONE_COUNTRIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.flag} {item.code} ({item.dial}) — {item.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={parsed.number}
          placeholder={field.placeholder ?? ''}
          onChange={(event) => commit({ number: event.target.value })}
          className="min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
          style={{ color: theme.textColor }}
          aria-label={field.label}
        />
      </div>
    </div>
  )
}

function SectionCollapsePublic({
  field,
  theme,
  collapsed,
  onToggle,
}: {
  field: PublicFormField
  theme: ReturnType<typeof getTheme>
  collapsed: boolean
  onToggle: () => void
}) {
  const collapsible = resolveSectionCollapsible(field.settings)
  const sectionColor = resolveSectionColor(field.settings)
  const title = field.label || 'Titre de la section'

  if (collapsible) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-base font-medium"
        style={{ backgroundColor: sectionColor, color: theme.textColor }}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Déplier la section' : 'Replier la section'}
      >
        <span className="min-w-0 flex-1 truncate">{title}</span>
        <ChevronDown
          size={18}
          strokeWidth={2}
          className={`shrink-0 transition ${collapsed ? '' : 'rotate-180'}`}
          aria-hidden
        />
      </button>
    )
  }

  return (
    <div
      className="w-full rounded-xl px-4 py-3 text-base font-medium"
      style={{ backgroundColor: sectionColor, color: theme.textColor }}
    >
      {title}
    </div>
  )
}

function ColorPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const selected = normalizeHexColor(value)
  const [hexDraft, setHexDraft] = useState(selected?.replace('#', '') ?? '')

  useEffect(() => {
    setHexDraft(selected?.replace('#', '') ?? '')
  }, [selected])

  useEffect(() => {
    if (!open) return
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  function commitHex(raw: string) {
    const normalized = normalizeHexColor(raw.startsWith('#') ? raw : `#${raw}`)
    if (normalized) onChange(normalized)
  }

  return (
    <div
      ref={rootRef}
      className={`relative ${field.settings?.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-3 rounded-full border px-4 py-3 text-left text-base"
        style={{
          backgroundColor: theme.inputBg,
          borderColor: theme.inputBorder,
          color: theme.textColor,
        }}
        aria-expanded={open}
        aria-label={field.label}
      >
        {selected ? (
          <span
            className="h-5 w-5 shrink-0 rounded-md border border-white/30"
            style={{ backgroundColor: selected }}
            aria-hidden
          />
        ) : (
          <Palette
            size={18}
            className="shrink-0 opacity-60"
            style={{ color: theme.mutedColor }}
            aria-hidden
          />
        )}
        <span
          className="min-w-0 flex-1 truncate"
          style={{ color: selected ? theme.textColor : theme.mutedColor }}
        >
          {selected ?? 'Choisissez une couleur'}
        </span>
      </button>

      {open ? (
        <div className="absolute top-full left-0 z-30 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <input
            type="color"
            value={selected ?? '#FFFFFF'}
            onChange={(event) => {
              const next = normalizeHexColor(event.target.value)
              if (next) onChange(next)
            }}
            className="h-36 w-full cursor-pointer rounded-xl border border-slate-200 bg-transparent p-1"
            aria-label="Choisir une couleur"
          />
          <div className="mt-3 flex items-center gap-2">
            <span
              className="h-8 w-8 shrink-0 rounded-md border border-slate-200"
              style={{ backgroundColor: selected ?? '#FFFFFF' }}
              aria-hidden
            />
            <div className="flex min-w-0 flex-1 items-center rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-800">
              <span className="mr-1 text-slate-400">#</span>
              <input
                value={hexDraft}
                onChange={(event) => {
                  const next = event.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6)
                  setHexDraft(next)
                  if (next.length === 3 || next.length === 6) commitHex(next)
                }}
                onBlur={() => commitHex(hexDraft)}
                className="min-w-0 flex-1 bg-transparent uppercase outline-none"
                placeholder="FFFFFF"
                aria-label="Code hexadécimal"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function DateRangePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const parsed = parseDateRangeValue(value)
  const startValue = parsed?.start ?? ''
  const endValue = parsed?.end ?? ''
  const min = resolveMinDate(field.settings) ?? undefined
  const max = resolveMaxDate(field.settings) ?? undefined
  const startPlaceholder = resolveStartPlaceholder(field.settings)
  const endPlaceholder = resolveEndPlaceholder(field.settings)

  function commit(nextStart: string, nextEnd: string) {
    onChange(serializeDateRangeValue(nextStart, nextEnd))
  }

  return (
    <div
      className={`flex items-center overflow-hidden rounded-xl border text-left ${
        field.settings?.halfWidth ? 'max-w-[50%]' : ''
      }`}
      style={{
        borderColor: theme.inputBorder,
        backgroundColor: theme.inputBg,
        color: theme.textColor,
      }}
    >
      <input
        type="date"
        value={startValue}
        min={min}
        max={endValue || max}
        placeholder={startPlaceholder}
        onChange={(event) => commit(event.target.value, endValue)}
        className="min-w-0 flex-1 border-0 bg-transparent px-4 py-3 text-base outline-none focus:ring-0"
        aria-label={`${field.label} — date de début`}
      />
      <span className="shrink-0 px-1 opacity-60" style={{ color: theme.mutedColor }} aria-hidden>
        →
      </span>
      <input
        type="date"
        value={endValue}
        min={startValue || min}
        max={max}
        placeholder={endPlaceholder}
        onChange={(event) => commit(startValue, event.target.value)}
        className="min-w-0 flex-1 border-0 bg-transparent px-3 py-3 text-base outline-none focus:ring-0"
        aria-label={`${field.label} — date de fin`}
      />
      <Calendar
        size={18}
        strokeWidth={2}
        className="mr-3 shrink-0 opacity-60"
        style={{ color: theme.mutedColor }}
        aria-hidden
      />
    </div>
  )
}

function TimePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const step = resolveTimeStepMinutes(field.settings)
  const timeOptions = buildTimeOptions(step).filter((option) =>
    isTimeInRange(option, field.settings),
  )
  const normalized = normalizeTimeToHHMM(value) ?? ''
  const placeholder = resolveTimePlaceholder(field.settings, field.placeholder)

  return (
    <div
      className={`relative text-left ${field.settings?.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      <select
        value={normalized}
        onChange={(event) => onChange(event.target.value)}
        className="w-full appearance-none rounded-xl border px-4 py-3 pr-10 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40"
        style={{
          backgroundColor: theme.inputBg,
          borderColor: theme.inputBorder,
          color: normalized ? theme.textColor : theme.mutedColor,
        }}
        aria-label={field.label}
      >
        <option value="">{placeholder}</option>
        {timeOptions.map((option) => (
          <option key={option} value={option}>
            {formatTimeForDisplay(option, field.settings)}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        strokeWidth={2}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60"
        style={{ color: theme.mutedColor }}
        aria-hidden
      />
    </div>
  )
}

function DateTimePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const parsed = parseDateTimeValue(value)
  const dateValue = parsed?.date ?? ''
  const timeValue = parsed?.time ?? ''
  const step = resolveTimeStepMinutes(field.settings)
  const timeOptions = buildTimeOptions(step)
  const min = resolveMinDate(field.settings) ?? undefined
  const max = resolveMaxDate(field.settings) ?? undefined
  const datePlaceholder = resolveDateFormatPlaceholder(field.settings, field.placeholder)

  function commit(nextDate: string, nextTime: string) {
    onChange(serializeDateTimeValue(nextDate, nextTime))
  }

  return (
    <div
      className="flex overflow-hidden rounded-xl border text-left"
      style={{
        borderColor: theme.inputBorder,
        backgroundColor: theme.inputBg,
        color: theme.textColor,
      }}
    >
      <div className="relative min-w-0 flex-1">
        <input
          type="date"
          value={dateValue}
          min={min}
          max={max}
          placeholder={datePlaceholder}
          onChange={(event) => commit(event.target.value, timeValue || '00:00')}
          className="w-full border-0 bg-transparent px-4 py-3 pr-10 text-base outline-none focus:ring-0"
          aria-label={`${field.label} — date`}
        />
        <Calendar
          size={18}
          strokeWidth={2}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 opacity-60"
          style={{ color: theme.mutedColor }}
          aria-hidden
        />
      </div>
      <div
        className="relative w-36 shrink-0 border-l"
        style={{ borderColor: theme.inputBorder }}
      >
        <select
          value={timeValue}
          onChange={(event) => commit(dateValue || new Date().toISOString().slice(0, 10), event.target.value)}
          className="w-full appearance-none bg-transparent px-3 py-3 pr-8 text-base outline-none"
          aria-label={`${field.label} — heure`}
        >
          <option value="">—</option>
          {timeOptions.map((option) => (
            <option key={option} value={option}>
              {formatTimeForDisplay(option, field.settings)}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          strokeWidth={2}
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60"
          style={{ color: theme.mutedColor }}
          aria-hidden
        />
      </div>
    </div>
  )
}

function DatePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const min = resolveMinDate(field.settings) ?? undefined
  const max = resolveMaxDate(field.settings) ?? undefined
  const placeholder = resolveDateFormatPlaceholder(field.settings, field.placeholder)

  return (
    <div className="relative text-left">
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border px-4 py-3 pr-11 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40"
        style={{
          backgroundColor: theme.inputBg,
          borderColor: theme.inputBorder,
          color: theme.textColor,
        }}
        aria-label={field.label}
      />
      <Calendar
        size={18}
        strokeWidth={2}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60"
        style={{ color: theme.mutedColor }}
        aria-hidden
      />
    </div>
  )
}

function ChoiceMatrixPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const rows = resolveMatrixRows(field.options)
  const columns = resolveMatrixColumns(field.settings)
  const multi = allowMatrixMultiple(field.settings)
  const answer = parseMatrixAnswer(value)

  function setRowValue(row: string, column: string) {
    const next: MatrixAnswer = { ...answer }
    if (multi) {
      const current = next[row]
      const list = Array.isArray(current)
        ? [...current]
        : typeof current === 'string' && current
          ? [current]
          : []
      if (list.includes(column)) {
        next[row] = list.filter((item) => item !== column)
      } else {
        next[row] = [...list, column]
      }
    } else {
      next[row] = column
    }
    onChange(serializeMatrixAnswer(next))
  }

  function isChecked(row: string, column: string): boolean {
    const current = answer[row]
    if (Array.isArray(current)) return current.includes(column)
    return current === column
  }

  return (
    <div className="overflow-x-auto text-left">
      <div className="min-w-[28rem] space-y-2">
        <div
          className="mb-1 grid items-center gap-2"
          style={{
            gridTemplateColumns: `minmax(8rem, 1.2fr) repeat(${columns.length}, minmax(4rem, 1fr))`,
          }}
        >
          <span />
          {columns.map((column) => (
            <p
              key={column}
              className="text-center text-sm font-medium"
              style={{ color: theme.mutedColor }}
            >
              {column}
            </p>
          ))}
        </div>
        {rows.map((row) => (
          <div
            key={row}
            className="grid items-center gap-2 rounded-xl border px-3 py-2.5"
            style={{
              gridTemplateColumns: `minmax(8rem, 1.2fr) repeat(${columns.length}, minmax(4rem, 1fr))`,
              borderColor: theme.inputBorder,
              backgroundColor: theme.inputBg,
            }}
          >
            <p className="min-w-0 text-sm font-medium" style={{ color: theme.textColor }}>
              {row}
            </p>
            {columns.map((column) => {
              const checked = isChecked(row, column)
              return (
                <button
                  key={`${row}-${column}`}
                  type="button"
                  aria-pressed={checked}
                  aria-label={`${row} — ${column}`}
                  onClick={() => setRowValue(row, column)}
                  className="flex justify-center"
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center border text-[10px] ${
                      multi ? 'rounded' : 'rounded-full'
                    }`}
                    style={{
                      borderColor: checked ? theme.buttonBg : theme.inputBorder,
                      backgroundColor: checked ? theme.buttonBg : 'transparent',
                      color: checked ? theme.buttonText : theme.mutedColor,
                    }}
                  >
                    {checked ? (multi ? '✓' : '●') : ''}
                  </span>
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

function CheckboxesPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const settings = field.settings
  const layout = resolveChoiceOptionsLayout(settings)
  const showOther = allowOtherOption(settings)
  const baseOptions = field.options?.length ? field.options : DEFAULT_MULTIPLE_CHOICE_OPTIONS
  const options = useMemo(() => {
    if (!shouldRandomizeOptions(settings)) return baseOptions
    return shuffleOptions(baseOptions, `${field.id}:${baseOptions.join('|')}`)
  }, [field.id, field.options, settings])
  const selected = useMemo(
    () => (value ? value.split(',').map((item) => item.trim()).filter(Boolean) : []),
    [value],
  )
  const otherPart = selected.find((item) => isOtherSelectedValue(item))
  const otherSelected = Boolean(otherPart)
  const [otherText, setOtherText] = useState(otherFreeText(otherPart))
  const max = typeof settings?.maxSelections === 'number' ? settings.maxSelections : null

  useEffect(() => {
    setOtherText(otherFreeText(otherPart))
  }, [otherPart])

  const layoutClass =
    layout === 'two'
      ? 'grid grid-cols-1 gap-2 sm:grid-cols-2'
      : layout === 'wrap'
        ? 'flex flex-wrap gap-2'
        : 'flex flex-col gap-2'

  function submitValue(option: string): string {
    return resolveOptionSubmitValue(option, baseOptions, settings)
  }

  function isSelected(option: string): boolean {
    const submit = submitValue(option)
    return selected.includes(submit) || selected.includes(option)
  }

  function commitSelected(next: string[]) {
    onChange(next.join(', '))
  }

  function toggleOption(option: string) {
    const submit = submitValue(option)
    const already = isSelected(option)
    let next: string[]
    if (already) {
      next = selected.filter((item) => item !== submit && item !== option)
    } else {
      if (max != null && selected.length >= max) return
      next = [...selected, submit]
    }
    commitSelected(next)
  }

  function toggleOther() {
    if (otherSelected) {
      commitSelected(selected.filter((item) => !isOtherSelectedValue(item)))
      return
    }
    if (max != null && selected.length >= max) return
    commitSelected([...selected, serializeOtherValue(otherText)])
  }

  return (
    <div className="space-y-3 text-left">
      <div className={layoutClass}>
        {options.map((option) => {
          const checked = isSelected(option)
          return (
            <button
              key={option}
              type="button"
              onClick={() => toggleOption(option)}
              className="flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: checked ? theme.buttonBg : theme.inputBorder,
                color: theme.textColor,
                ...(layout === 'wrap' ? { minWidth: '9rem' } : null),
              }}
            >
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px]"
                style={{
                  borderColor: checked ? theme.buttonBg : theme.inputBorder,
                  backgroundColor: checked ? theme.buttonBg : 'transparent',
                  color: checked ? theme.buttonText : theme.mutedColor,
                }}
              >
                {checked ? '✓' : ''}
              </span>
              <span className="min-w-0">{option}</span>
            </button>
          )
        })}
        {showOther ? (
          <button
            type="button"
            onClick={toggleOther}
            className="flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: otherSelected ? theme.buttonBg : theme.inputBorder,
              color: theme.textColor,
            }}
          >
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px]"
              style={{
                borderColor: otherSelected ? theme.buttonBg : theme.inputBorder,
                backgroundColor: otherSelected ? theme.buttonBg : 'transparent',
                color: otherSelected ? theme.buttonText : theme.mutedColor,
              }}
            >
              {otherSelected ? '✓' : ''}
            </span>
            <span>{OTHER_OPTION_LABEL}</span>
          </button>
        ) : null}
      </div>
      {showOther && otherSelected ? (
        <input
          value={otherText}
          onChange={(event) => {
            const nextText = event.target.value
            setOtherText(nextText)
            const withoutOther = selected.filter((item) => !isOtherSelectedValue(item))
            commitSelected([...withoutOther, serializeOtherValue(nextText)])
          }}
          placeholder="Précisez…"
          className="w-full rounded-xl border px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40"
          style={{
            backgroundColor: theme.inputBg,
            borderColor: theme.inputBorder,
            color: theme.textColor,
          }}
        />
      ) : null}
    </div>
  )
}

function MultipleChoicePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const settings = field.settings
  const choiceStyle = resolveChoiceStyle(settings)
  const layout = resolveChoiceOptionsLayout(settings)
  const showOther = allowOtherOption(settings)
  const baseOptions = field.options?.length ? field.options : DEFAULT_MULTIPLE_CHOICE_OPTIONS
  const options = useMemo(() => {
    if (!shouldRandomizeOptions(settings)) return baseOptions
    return shuffleOptions(baseOptions, `${field.id}:${baseOptions.join('|')}`)
  }, [field.id, field.options, settings])
  const otherSelected = isOtherSelectedValue(value)
  const [otherText, setOtherText] = useState(otherFreeText(value))

  useEffect(() => {
    setOtherText(otherFreeText(value))
  }, [value])

  const layoutClass =
    layout === 'two'
      ? 'grid grid-cols-1 gap-2 sm:grid-cols-2'
      : layout === 'wrap'
        ? 'flex flex-wrap gap-2'
        : 'flex flex-col gap-2'

  function selectOption(option: string) {
    onChange(resolveOptionSubmitValue(option, baseOptions, settings))
  }

  function isSelected(option: string): boolean {
    if (otherSelected) return false
    const submit = resolveOptionSubmitValue(option, baseOptions, settings)
    return value === submit || value === option
  }

  return (
    <div className="space-y-3 text-left">
      <div className={layoutClass}>
        {options.map((option) => {
          const selected = isSelected(option)
          const bubble = choiceStyle === 'bubble'
          return (
            <button
              key={option}
              type="button"
              onClick={() => selectOption(option)}
              className={`flex items-center gap-3 text-left text-sm transition ${
                bubble ? 'rounded-full border px-4 py-2.5' : 'w-full rounded-xl border px-4 py-3'
              }`}
              style={{
                backgroundColor: theme.inputBg,
                borderColor: selected ? theme.buttonBg : theme.inputBorder,
                color: theme.textColor,
                ...(layout === 'wrap' ? { minWidth: '9rem' } : null),
              }}
            >
              {!bubble ? (
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px]"
                  style={{
                    borderColor: selected ? theme.buttonBg : theme.inputBorder,
                    backgroundColor: selected ? theme.buttonBg : 'transparent',
                    color: selected ? theme.buttonText : theme.mutedColor,
                  }}
                >
                  {selected ? '●' : ''}
                </span>
              ) : null}
              <span className="min-w-0">{option}</span>
            </button>
          )
        })}
        {showOther ? (
          <button
            type="button"
            onClick={() => onChange(serializeOtherValue(otherText))}
            className={`flex items-center gap-3 text-left text-sm transition ${
              choiceStyle === 'bubble'
                ? 'rounded-full border px-4 py-2.5'
                : 'w-full rounded-xl border px-4 py-3'
            }`}
            style={{
              backgroundColor: theme.inputBg,
              borderColor: otherSelected ? theme.buttonBg : theme.inputBorder,
              color: theme.textColor,
            }}
          >
            {choiceStyle !== 'bubble' ? (
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px]"
                style={{
                  borderColor: otherSelected ? theme.buttonBg : theme.inputBorder,
                  backgroundColor: otherSelected ? theme.buttonBg : 'transparent',
                  color: otherSelected ? theme.buttonText : theme.mutedColor,
                }}
              >
                {otherSelected ? '●' : ''}
              </span>
            ) : null}
            <span>{OTHER_OPTION_LABEL}</span>
          </button>
        ) : null}
      </div>
      {showOther && otherSelected ? (
        <input
          value={otherText}
          onChange={(event) => {
            const next = event.target.value
            setOtherText(next)
            onChange(serializeOtherValue(next))
          }}
          placeholder="Précisez…"
          className="w-full rounded-xl border px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40"
          style={{
            backgroundColor: theme.inputBg,
            borderColor: theme.inputBorder,
            color: theme.textColor,
          }}
        />
      ) : null}
    </div>
  )
}

function LocationFieldInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const buttonLabel = resolveLocationButtonLabel(field.settings)
  const parsed = parseLocationValue(value)

  function requestLocation() {
    setError(null)
    if (!navigator.geolocation) {
      setError(
        field.settings?.errorMessage?.trim() ||
          'La géolocalisation n’est pas disponible sur cet appareil.',
      )
      return
    }
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setBusy(false)
        onChange(
          serializeLocationValue({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
          }),
        )
      },
      () => {
        setBusy(false)
        setError(
          field.settings?.errorMessage?.trim() ||
            'Impossible d’obtenir la localisation. Vérifiez les autorisations du navigateur.',
        )
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }

  return (
    <div className="text-left">
      <button
        type="button"
        onClick={requestLocation}
        disabled={busy}
        className="inline-flex w-full max-w-md items-start gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition disabled:opacity-60"
        style={{
          backgroundColor: theme.inputBg,
          borderColor: parsed ? theme.buttonBg : theme.inputBorder,
          color: theme.textColor,
        }}
      >
        {busy ? (
          <span
            className="mt-0.5 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70"
            aria-hidden
          />
        ) : (
          <MapPin size={16} className="mt-0.5 shrink-0" style={{ color: theme.mutedColor }} />
        )}
        {parsed && !busy ? (
          <span className="min-w-0 whitespace-pre-line leading-relaxed">
            {`Latitude: ${parsed.lat}\nLongitude: ${parsed.lng}`}
          </span>
        ) : (
          <span className="min-w-0 truncate">
            {busy ? 'Récupération des données de localisation…' : buttonLabel}
          </span>
        )}
      </button>
      {error ? <p className="mt-2 text-sm text-rose-400">{error}</p> : null}
    </div>
  )
}

function VoiceFieldInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const buttonLabel = resolveVoiceButtonLabel(field.settings)
  const enableTranscription = field.settings?.enableTranscription === true
  const existing = parseVoiceValue(value)
  const [recording, setRecording] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [liveTranscript, setLiveTranscript] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const pcmChunksRef = useRef<Float32Array[]>([])
  const sampleRateRef = useRef(44100)
  const startedAtRef = useRef<number>(0)
  const timerRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const recognitionRef = useRef<{ stop: () => void; abort?: () => void } | null>(null)
  const transcriptRef = useRef('')
  const playbackUrlRef = useRef<string | null>(null)

  function revokePlaybackUrl() {
    if (playbackUrlRef.current) {
      URL.revokeObjectURL(playbackUrlRef.current)
      playbackUrlRef.current = null
    }
    setPlaybackUrl(null)
  }

  useEffect(() => {
    return () => {
      if (timerRef.current != null) window.clearInterval(timerRef.current)
      streamRef.current?.getTracks().forEach((track) => track.stop())
      try {
        processorRef.current?.disconnect()
      } catch {
        // ignore
      }
      void audioContextRef.current?.close()
      try {
        recognitionRef.current?.stop()
      } catch {
        // ignore
      }
      if (playbackUrlRef.current) URL.revokeObjectURL(playbackUrlRef.current)
    }
  }, [])

  // Quand la valeur sérialisée change (ex. après enregistrement), créer une URL blob jouable.
  useEffect(() => {
    let cancelled = false
    async function syncPlayback() {
      if (!existing?.dataUrl) {
        revokePlaybackUrl()
        return
      }
      try {
        const response = await fetch(existing.dataUrl)
        const blob = await response.blob()
        if (cancelled) return
        if (playbackUrlRef.current) URL.revokeObjectURL(playbackUrlRef.current)
        const url = URL.createObjectURL(blob)
        playbackUrlRef.current = url
        setPlaybackUrl(url)
      } catch {
        if (!cancelled) {
          revokePlaybackUrl()
          setPlaybackUrl(existing.dataUrl)
        }
      }
    }
    void syncPlayback()
    return () => {
      cancelled = true
    }
    // existing?.dataUrl length + duration is enough to detect new recordings
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.dataUrl, existing?.durationMs])

  function startSpeechRecognition() {
    transcriptRef.current = ''
    setLiveTranscript('')
    if (!enableTranscription || typeof window === 'undefined') return

    type SpeechRecResult = { 0?: { transcript?: string }; isFinal?: boolean }
    type SpeechRecEvent = { results: ArrayLike<SpeechRecResult> }
    type SpeechRecInstance = {
      lang: string
      continuous: boolean
      interimResults: boolean
      onresult: ((event: SpeechRecEvent) => void) | null
      onerror: (() => void) | null
      start: () => void
      stop: () => void
      abort?: () => void
    }
    type SpeechRecCtor = new () => SpeechRecInstance

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor
      webkitSpeechRecognition?: SpeechRecCtor
    }
    const SpeechRecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRecognitionCtor) return

    const recognition = new SpeechRecognitionCtor()
    recognition.lang = 'fr-FR'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event) => {
      let text = ''
      for (let i = 0; i < event.results.length; i += 1) {
        text += event.results[i]?.[0]?.transcript ?? ''
      }
      transcriptRef.current = text.trim()
      setLiveTranscript(transcriptRef.current)
    }
    recognition.onerror = () => {
      // Best-effort : l’audio reste prioritaire.
    }
    try {
      recognition.start()
      recognitionRef.current = recognition
    } catch {
      recognitionRef.current = null
    }
  }

  function stopSpeechRecognition(): Promise<void> {
    return new Promise((resolve) => {
      const recognition = recognitionRef.current
      if (!recognition) {
        resolve()
        return
      }
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        recognitionRef.current = null
        resolve()
      }
      const timeout = window.setTimeout(finish, 450)
      try {
        const withEnd = recognition as { onend?: (() => void) | null }
        withEnd.onend = () => {
          window.clearTimeout(timeout)
          finish()
        }
        recognition.stop()
      } catch {
        window.clearTimeout(timeout)
        finish()
      }
    })
  }

  function teardownAudioGraph() {
    try {
      processorRef.current?.disconnect()
    } catch {
      // ignore
    }
    processorRef.current = null
    const ctx = audioContextRef.current
    audioContextRef.current = null
    if (ctx) void ctx.close().catch(() => undefined)
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }

  async function startRecording() {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(
        field.settings?.errorMessage?.trim() ||
          'L’enregistrement audio n’est pas disponible sur cet appareil.',
      )
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
        },
      })
      streamRef.current = stream

      // Capture PCM via Web Audio AVANT la Speech API (évite webm vide / player 0:00).
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      pcmChunksRef.current = []
      if (AudioCtx) {
        const ctx = new AudioCtx()
        audioContextRef.current = ctx
        await ctx.resume()
        sampleRateRef.current = ctx.sampleRate || 44100
        const source = ctx.createMediaStreamSource(stream)
        // ScriptProcessor : large support ; gain muet pour éviter le retour HP.
        const processor = ctx.createScriptProcessor(4096, 1, 1)
        processorRef.current = processor
        processor.onaudioprocess = (event) => {
          const input = event.inputBuffer.getChannelData(0)
          pcmChunksRef.current.push(new Float32Array(input))
        }
        const mute = ctx.createGain()
        mute.gain.value = 0
        source.connect(processor)
        processor.connect(mute)
        mute.connect(ctx.destination)
      }

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : ''
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onstop = () => {
        void (async () => {
          await stopSpeechRecognition()
          const durationMs = Math.max(250, Date.now() - startedAtRef.current)
          const webmBlob = new Blob(chunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          })
          const wavBlob =
            pcmChunksRef.current.length > 0
              ? encodeWavBlob(pcmChunksRef.current, sampleRateRef.current)
              : null
          teardownAudioGraph()

          // Priorité : webm si exploitable, sinon WAV PCM (lecture fiable).
          let finalBlob: Blob | null = null
          if (isUsableAudioBlob(webmBlob, durationMs)) {
            finalBlob = webmBlob
          } else if (wavBlob && isUsableAudioBlob(wavBlob, durationMs)) {
            finalBlob = wavBlob
          } else if (wavBlob && wavBlob.size > 44) {
            finalBlob = wavBlob
          } else if (webmBlob.size > 0) {
            finalBlob = webmBlob
          }

          if (!finalBlob || finalBlob.size < 64) {
            setError('Enregistrement vide. Réessayez (autorisez le micro).')
            return
          }

          try {
            const dataUrl = await blobToDataUrl(finalBlob)
            if (playbackUrlRef.current) URL.revokeObjectURL(playbackUrlRef.current)
            const url = URL.createObjectURL(finalBlob)
            playbackUrlRef.current = url
            setPlaybackUrl(url)
            onChange(
              serializeVoiceValue({
                mimeType: finalBlob.type || 'audio/wav',
                durationMs,
                dataUrl,
                transcript: transcriptRef.current || undefined,
              }),
            )
          } catch {
            setError('Impossible de finaliser l’enregistrement. Réessayez.')
          }
        })()
      }
      mediaRecorderRef.current = recorder
      startedAtRef.current = Date.now()
      setElapsedMs(0)
      setRecording(true)
      // Démarrer l’enregistreur AVANT la Speech API (conflit micro Chrome sinon).
      recorder.start(250)
      // Laisser le MediaRecorder/PCM démarrer, puis transcription en parallèle.
      window.setTimeout(() => {
        if (mediaRecorderRef.current === recorder && recorder.state === 'recording') {
          startSpeechRecognition()
        }
      }, 400)
      timerRef.current = window.setInterval(() => {
        setElapsedMs(Date.now() - startedAtRef.current)
      }, 200)
    } catch {
      teardownAudioGraph()
      setError(
        field.settings?.errorMessage?.trim() ||
          'Impossible d’accéder au micro. Vérifiez les autorisations du navigateur.',
      )
    }
  }

  function stopRecording() {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    setRecording(false)
    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.requestData()
      } catch {
        // ignore
      }
      recorder.stop()
    } else {
      void stopSpeechRecognition()
      teardownAudioGraph()
    }
  }

  function clearRecording() {
    onChange('')
    setError(null)
    setLiveTranscript('')
    transcriptRef.current = ''
    revokePlaybackUrl()
  }

  const audioSrc = playbackUrl || existing?.dataUrl || undefined

  return (
    <div className="space-y-3 text-left">
      {existing && !recording ? (
        <>
          <VoiceAudioPlayer
            src={audioSrc!}
            mutedLabelColor={theme.mutedColor}
          />
          <p className="text-xs" style={{ color: theme.mutedColor }}>
            Durée : {formatVoiceDuration(existing.durationMs)}
          </p>
          {existing.transcript?.trim() ? (
            <div
              className="max-w-md rounded-xl border px-3 py-2 text-sm"
              style={{ borderColor: theme.inputBorder, color: theme.textColor }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wide opacity-60">
                Transcription
              </p>
              <p className="mt-1 whitespace-pre-wrap">{existing.transcript.trim()}</p>
            </div>
          ) : enableTranscription ? (
            <p className="text-xs" style={{ color: theme.mutedColor }}>
              Aucune transcription capturée (navigateur non supporté ou micro silencieux).
            </p>
          ) : null}
          <button
            type="button"
            onClick={clearRecording}
            className="text-sm font-medium underline-offset-2 hover:underline"
            style={{ color: theme.mutedColor }}
          >
            Réenregistrer
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => {
              if (recording) stopRecording()
              else void startRecording()
            }}
            className="inline-flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-semibold transition"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: recording ? '#ef4444' : theme.inputBorder,
              color: theme.textColor,
            }}
          >
            {recording ? (
              <Square size={16} className="shrink-0 fill-current text-rose-500" />
            ) : (
              <Mic size={16} className="shrink-0" style={{ color: theme.mutedColor }} />
            )}
            <span>
              {recording
                ? `Arrêter (${formatVoiceDuration(elapsedMs)})`
                : buttonLabel}
            </span>
          </button>
          {recording && enableTranscription && liveTranscript ? (
            <p className="max-w-md text-sm italic opacity-80" style={{ color: theme.mutedColor }}>
              {liveTranscript}
            </p>
          ) : null}
        </>
      )}
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
    </div>
  )
}

function RatingPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const settings = field.settings
  const editable = isRatingEditable(settings)
  const current = parseRatingValue(value)

  return (
    <div className={settings?.halfWidth ? 'max-w-[50%]' : undefined}>
      <StarRatingInput
        value={current}
        maxStars={resolveStarCount(settings)}
        starColor={resolveStarColor(settings)}
        allowHalf={allowHalfStars(settings)}
        editable={editable}
        size={32}
        onChange={(next) => onChange(serializeRatingValue(next))}
        aria-label={field.label || 'Évaluation par étoiles'}
      />
      {!editable ? (
        <p className="mt-2 text-xs" style={{ color: theme.mutedColor }}>
          Lecture seule
        </p>
      ) : null}
    </div>
  )
}

function SliderPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  return (
    <div className={field.settings?.halfWidth ? 'max-w-[50%]' : undefined}>
      <SliderInput
        value={value}
        settings={field.settings}
        onChange={onChange}
        textColor={theme.textColor}
        mutedColor={theme.mutedColor}
        canvasBg={theme.canvasBg}
        fillColor={theme.buttonBg}
        aria-label={field.label || 'Curseur'}
      />
    </div>
  )
}

function OpinionScalePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  return (
    <div className={field.settings?.halfWidth ? 'max-w-[50%]' : undefined}>
      <OpinionScaleInput
        value={value}
        settings={field.settings}
        onChange={onChange}
        textColor={theme.textColor}
        mutedColor={theme.mutedColor}
        borderColor={theme.inputBorder}
        buttonBg={theme.buttonBg}
        buttonText={theme.buttonText}
        inputBg={theme.inputBg}
        aria-label={field.label || "Échelle d'opinion"}
      />
    </div>
  )
}

function SubmissionPickerPublicInput({
  formId,
  field,
  value,
  theme,
  onChange,
}: {
  formId: number
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  const [records, setRecords] = useState<PublicPickerRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)

  async function ensureLoaded() {
    if (loaded || loading) return
    setLoading(true)
    try {
      const response = await listPublicPickerRecords(formId, field.id)
      setRecords(response.records ?? [])
      setLoaded(true)
    } catch {
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={field.settings?.halfWidth ? 'max-w-[50%]' : undefined}>
      <SubmissionPickerInput
        value={value}
        settings={field.settings}
        onChange={onChange}
        textColor={theme.textColor}
        mutedColor={theme.mutedColor}
        borderColor={theme.inputBorder}
        inputBg={theme.inputBg}
        records={records}
        loading={loading}
        onOpenRequest={() => {
          void ensureLoaded()
        }}
        showInfoBanner={false}
        aria-label={field.label || 'Sélecteur de soumissions'}
      />
    </div>
  )
}

function SubformPublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  return (
    <div className={field.settings?.halfWidth ? 'max-w-[50%]' : undefined}>
      <SubformInput
        value={value}
        settings={field.settings}
        onChange={onChange}
        textColor={theme.textColor}
        mutedColor={theme.mutedColor}
        borderColor={theme.inputBorder}
        inputBg={theme.inputBg}
        buttonBg={theme.buttonBg}
        buttonText={theme.buttonText}
        showInfoBanner={false}
        aria-label={field.label || 'Sous-formulaire'}
      />
    </div>
  )
}

function TablePublicInput({
  field,
  value,
  theme,
  onChange,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
}) {
  return (
    <div className={field.settings?.halfWidth ? 'max-w-[50%]' : undefined}>
      <TableInput
        value={value}
        settings={field.settings}
        onChange={onChange}
        textColor={theme.textColor}
        mutedColor={theme.mutedColor}
        borderColor={theme.inputBorder}
        inputBg={theme.inputBg}
        editable
        showEmptyPrompt={false}
        aria-label={field.label || 'Tableau'}
      />
    </div>
  )
}

function RankingPublicInput({
  field,
  value,
  theme,
  onChange,
  answers = {},
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
  answers?: Record<number, string>
}) {
  const settings = field.settings
  const sourceFieldId = parseDynamicOptionsFieldId(settings?.dynamicOptionsSource)
  const sourceAnswer = useMemo(() => {
    if (sourceFieldId != null) return answers[sourceFieldId] ?? ''
    const source = settings?.dynamicOptionsSource?.trim() ?? ''
    const urlMatch = /^\{\{\s*url\.([^}]+)\s*\}\}$/i.exec(source)
    if (urlMatch && typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get(urlMatch[1].trim()) ?? ''
    }
    return ''
  }, [answers, settings?.dynamicOptionsSource, sourceFieldId])

  const baseOptions = useMemo(
    () =>
      resolveEffectiveRankingOptions(field.options, settings, sourceAnswer),
    [field.options, settings, sourceAnswer],
  )
  const displaySeed = useMemo(() => {
    if (!shouldRandomizeRanking(settings)) return baseOptions
    return shuffleOptions(baseOptions, `${field.id}:rank:${baseOptions.join('|')}`)
  }, [baseOptions, field.id, settings])

  /** Ordre choisi par clics (vide = rien encore classé). */
  const ranked = useMemo(() => parseRankingValue(value), [value])
  const rankedSet = useMemo(() => new Set(ranked), [ranked])
  const unranked = useMemo(
    () => displaySeed.filter((option) => !rankedSet.has(option)),
    [displaySeed, rankedSet],
  )

  function commit(next: string[]) {
    onChange(next.length > 0 ? serializeRankingValue(next) : '')
  }

  function rankOption(option: string) {
    if (rankedSet.has(option)) return
    commit([...ranked, option])
  }

  function clearRanking() {
    commit([])
  }

  const rows =
    ranked.length > 0
      ? [
          ...ranked.map((option, index) => ({
            option,
            rank: index + 1,
            ranked: true as const,
          })),
          ...unranked.map((option) => ({
            option,
            rank: null as number | null,
            ranked: false as const,
          })),
        ]
      : displaySeed.map((option) => ({
          option,
          rank: null as number | null,
          ranked: false as const,
        }))

  const emptyDynamic =
    isDynamicRankingOptions(settings) &&
    !sourceAnswer.trim() &&
    displaySeed.length === 0

  if (emptyDynamic) {
    return (
      <p className="text-sm" style={{ color: theme.mutedColor }}>
        Aucune option pour le moment — répondez d’abord au champ source.
      </p>
    )
  }
  return (
    <div
      className={`flex flex-col gap-2 text-left ${settings?.halfWidth ? 'max-w-[50%]' : ''}`}
    >
      {rows.map(({ option, rank, ranked: isRanked }) => (
        <button
          key={option}
          type="button"
          onClick={() => rankOption(option)}
          disabled={isRanked}
          className="flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition disabled:cursor-default"
          style={{
            borderColor: isRanked ? theme.buttonBg : theme.inputBorder,
            backgroundColor: theme.inputBg,
            color: theme.textColor,
            boxShadow: isRanked ? `0 0 0 1px ${theme.buttonBg}` : undefined,
          }}
        >
          {isRanked && rank != null ? (
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
              style={{
                backgroundColor: theme.buttonBg,
                color: theme.buttonText,
              }}
              aria-hidden
            >
              {rank}
            </span>
          ) : (
            <span
              className="inline-flex shrink-0"
              style={{ color: theme.mutedColor }}
              aria-hidden
            >
              <GripVertical size={16} strokeWidth={2} />
            </span>
          )}
          <span className="min-w-0 flex-1">{option}</span>
        </button>
      ))}

      {ranked.length > 0 ? (
        <button
          type="button"
          onClick={clearRanking}
          className="self-start text-sm font-medium underline-offset-2 hover:underline"
          style={{ color: theme.mutedColor }}
        >
          Effacer
        </button>
      ) : null}
    </div>
  )
}
