import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Bot, CheckCircle2, GitFork } from 'lucide-react'
import { FormEditorShell } from './FormEditorShell'
import { FormFieldsEditor } from './FormFieldsEditor'
import { getTheme, pageTypeOptions, type FormPage, type FormPageType, type FormQuestion } from './formData'
import { ThemePickerPanel } from './ThemePickerModal'
import { mockUser } from '../accountData'
import {
  CalendlyAccountPickerModal,
  NativeSchedulingSettingsPanel,
  NativeSchedulingSetupFlow,
  SchedulerPickerModal,
  SchedulingEditorView,
  SchedulingSettingsModal,
  SchedulingSettingsPanel,
  buildSchedulingMeta,
  isBadSchedulingSlotLabel,
  isSchedulingSlotField,
  parseSchedulingMeta,
  schedulingHostLabel,
  schedulingSlotDisplayLabel,
  type NativeSchedulingSetupResult,
  type SchedulingSettingsTab,
} from '../../builder/scheduling'
import { useAuth } from '../../../auth/AuthContext'
import {
  calendlyOAuthErrorMessage,
  getCalendlyStatus,
  listCalendlyEventTypes,
  startCalendlyOAuth,
  type CalendlyEventType,
} from '../../../api/calendlyApi'
import {
  disconnectStripe,
  getStripeStatus,
  startStripeOAuth,
  stripeOAuthErrorMessage,
} from '../../../api/stripeApi'
import { getGoogleCalendarStatus } from '../../../api/googleCalendarApi'
import { getForm, listForms, updateForm } from '../../../api/formApi'
import { useFormDocument } from '../../../forms/useFormDocument'
import { LogicModal } from '../../builder/logic/LogicModal'
import { ElementsPanel } from '../../builder/elements/ElementsPanel'
import {
  CATALOG_MIME,
  ELEMENT_CATALOG,
  type CatalogElement,
} from '../../builder/elements/elementCatalog'
import {
  buildCatalogFieldChangePayload,
  buildCatalogPlaceholder,
  buildCatalogSettings,
} from '../../builder/elements/catalogFieldDefaults'
import { PageTabsBar } from '../../builder/pages/PageTabsBar'
import { PageNameModal } from '../../builder/pages/PageNameModal'
import { MoveElementToPageModal } from '../../builder/pages/MoveElementToPageModal'
import {
  defaultPageNavLabel,
  type PageNameModalType,
} from '../../builder/pages/pageNameDefaults'
import { PageTypeGlyph } from '../../builder/pages/pageTypeIcons'
import { isEditableKeyboardTarget } from '../../builder/pages/pageClipboard'
import { FieldSettingsSidebar } from '../../builder/fields/FieldSettingsSidebar'
import {
  CoverCanvas,
  CoverSettingsPanel,
  type CoverPagePatch,
} from '../../builder/cover'
import {
  EndingBlockSettingsPanel,
  EndingCanvas,
  EndingSidebar,
  ENDING_ELEMENT_CATALOG,
  ENDING_ELEMENT_MIME,
  ENDING_MAIN_BLOCK_ID,
  createEndingBlock,
  isThanksBlock,
  normalizeEndingConfig,
  type EndingBlock,
  type EndingCatalogElement,
  type EndingConfig,
} from '../../builder/ending'
import {
  createSharedEndingBlock,
  isEndingSharedCatalogElement,
  normalizeCanvasOrder,
  normalizeContentBlocks,
  type FormCanvasItem,
} from '../../builder/fields/formEndingBridge'
import { sanitizeFieldCaption } from '../../builder/fields/captionSanitize'
import {
  buildCopiedFieldData,
  copiedFieldToCreatePayload,
  parseCopiedFieldData,
  shouldInterceptFieldClipboard,
  type CopiedFieldData,
} from '../../builder/fields/fieldClipboard'
import {
  buildCopiedContentBlockData,
  parseCopiedContentBlockData,
  type CopiedContentBlockData,
} from '../../builder/fields/contentBlockClipboard'
import {
  ReviewCanvas,
  ensureReviewContentBlocks,
  type ReviewCanvasSelection,
} from '../../builder/review/ReviewCanvas'
import { ReviewSettingsPanel, type ReviewSettingsPart } from '../../builder/review/ReviewSettingsPanel'
import {
  buildReviewRowsFromQuestions,
  collectReviewQuestions,
} from '../../builder/review/buildReviewRows'
import { normalizeReviewConfig } from '../../builder/review/reviewTypes'
import {
  LoginCanvas,
  LoginSettingsPanel,
  isPlaceholderLoginDescription,
  normalizeLoginConfig,
} from '../../builder/login'
import {
  PaymentCanvas,
  PaymentProductModal,
  PaymentSettingsPanel,
  PaymentSetupFlow,
  normalizePaymentConfig,
} from '../../builder/payment'
import {
  createDefaultProgressBar,
  FormProgressBarView,
} from '../../builder/progress/FormProgressBarView'
import { ProgressBarSettingsPanel } from '../../builder/progress/ProgressBarSettingsPanel'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import { ComingSoonBadge } from '../create/ComingSoonGate'
import { SHOW_AI_FEATURES } from '../cdaUiFlags'

/** Chat agent ouvert via le bouton « Agent IA » sous Thème (style Fillout). */
const AGENT_CHAT_ENABLED = SHOW_AI_FEATURES

const MOVE_ELEMENT_PAGE_TYPES = new Set(['form', 'scheduling'])

type MoveElementTarget =
  | { kind: 'field'; fieldId: number; fromPageId: string }
  | { kind: 'block'; blockId: string; fromPageId: string }

type LeftPanelMode = 'elements' | 'agent' | 'theme'
type AgentChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
}

function buildQuestionsFromPrompt(prompt: string): FormQuestion[] {
  const lower = prompt.toLowerCase()
  const questions: FormQuestion[] = []
  let ordre = 1

  const push = (texte_question: string, type_question: FormQuestion['type_question'], options?: string[]) => {
    questions.push({
      id_question: Date.now() + ordre,
      texte_question,
      type_question,
      ordre: ordre++,
      options,
      required: type_question === 'email',
    })
  }

  if (lower.includes('satisf') || lower.includes('avis') || lower.includes('feedback')) {
    push('Dans l’ensemble, comment évaluez-vous votre expérience ?', 'note')
    push('Qu’avez-vous le plus apprécié ?', 'texte')
    push('Que pourrions-nous améliorer ?', 'texte')
    push('Recommanderiez-vous notre service ?', 'choix_unique', ['Oui', 'Non', 'Peut-être'])
  } else if (lower.includes('inscription') || lower.includes('contact') || lower.includes('lead')) {
    push('Votre nom', 'texte')
    push('Votre email', 'email')
    push('Votre message', 'texte')
  } else if (lower.includes('événement') || lower.includes('event') || lower.includes('rsvp')) {
    push('Participerez-vous ?', 'choix_unique', ['Oui', 'Non', 'Peut-être'])
    push('Nombre de personnes', 'texte')
    push('Allergies ou commentaires', 'texte')
  } else {
    push('Votre nom', 'texte')
    push('Votre email', 'email')
    push(prompt.trim() ? `Parlez-nous de : ${prompt.trim().slice(0, 80)}` : 'Votre réponse', 'texte')
    push('Avez-vous quelque chose à ajouter ?', 'texte')
  }

  return questions
}

function titleFromPrompt(prompt: string) {
  const cleaned = prompt.trim()
  if (!cleaned) return 'Mon formulaire'
  if (cleaned.length <= 48) return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
  return `${cleaned.slice(0, 45).trim()}…`
}


function RenameModal({
  title,
  onClose,
  onSave,
}: {
  title: string
  onClose: () => void
  onSave: (value: string) => void
}) {
  const [value, setValue] = useState(title)

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Renommer votre formulaire</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>
        <input
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
        />
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => onSave(value.trim() || title)}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Continuer
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function PageTypeMenu({
  onSelect,
  onClose,
  anchorRef,
}: {
  onSelect: (type: FormPageType) => void
  onClose: () => void
  anchorRef: React.RefObject<HTMLElement | null>
}) {
  const [pos, setPos] = useState<{ bottom: number; left: number } | null>(null)

  useEffect(() => {
    function place() {
      const rect = anchorRef.current?.getBoundingClientRect()
      if (!rect) return
      setPos({
        bottom: window.innerHeight - rect.top + 8,
        left: Math.max(12, Math.min(rect.left, window.innerWidth - 300)),
      })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchorRef])

  return createPortal(
    <>
      <button
        type="button"
        className="fixed inset-0 z-[80] cursor-default"
        aria-label="Fermer le menu"
        onClick={onClose}
      />
      <div
        data-page-type-menu
        className="fixed z-[90] w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        style={{
          bottom: pos?.bottom ?? 72,
          left: pos?.left ?? 16,
          visibility: pos ? 'visible' : 'hidden',
        }}
        role="menu"
      >
        <div className="border-b border-slate-100 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Choisir un type de page
        </div>
        <div className="max-h-80 overflow-y-auto p-1">
          {pageTypeOptions.map((option) => {
            return (
              <button
                key={option.type}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelect(option.type)
                  onClose()
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-slate-50"
              >
                <PageTypeGlyph type={option.type} iconSize={18} className="h-8 w-8" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900">{option.label}</span>
                  <span className="block text-xs text-slate-500">{option.description}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </>,
    document.body,
  )
}

function secondaryPageHint(type: FormPageType): { title: string; body: string } | null {
  switch (type) {
    case 'review':
      return {
        title: 'Aperçu — Révision',
        body: 'Les répondants reliront ces champs avant envoi. L’édition se fait sur la page Questions.',
      }
    case 'payment':
      return {
        title: 'Aperçu — Paiement',
        body: 'Les répondants verront ce produit avant de payer. Stripe sera branché ensuite.',
      }
    case 'login':
      return {
        title: 'Aperçu — Connexion',
        body: 'Prévisualisation des champs partagés. La connexion (email / SSO) s’ajoutera autour de ce flux.',
      }
    default:
      return null
  }
}

export function FormEditPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { members } = useWorkspace()
  const { user } = useAuth()
  const {
    formId,
    form,
    activePageId,
    setActivePageId,
    renameForm,
    setTheme,
    setBackgroundImage,
    updatePage,
    setProgressBar,
    updateDescription,
    addPage,
    loadForm,
    saveQuestions,
    isLoading,
    isSaving,
    error,
    clearError,
    isFormReady,
    isInvalidId,
    retry,
    addCatalogElement,
    reorderPages,
    setPageAsFirst,
    renamePage,
    duplicatePage,
    deletePage,
    copyPage,
    pastePage,
    pageClipboardToast,
    updateField,
    addField,
    deleteField,
    questions,
    persistPages,
    formWorkspaceId,
  } = useFormDocument()
  const [showRename, setShowRename] = useState(false)
  const [showPageMenu, setShowPageMenu] = useState(false)
  const pageMenuRef = useRef<HTMLDivElement | null>(null)
  const [showLogic, setShowLogic] = useState(false)
  const [pendingPageName, setPendingPageName] = useState<PageNameModalType | null>(null)
  const [paymentSetupOpen, setPaymentSetupOpen] = useState(false)
  const [paymentProductEditOpen, setPaymentProductEditOpen] = useState(false)
  const [dropActive, setDropActive] = useState(false)
  const [leftPanel, setLeftPanel] = useState<LeftPanelMode>('elements')
  const [selectedFieldId, setSelectedFieldId] = useState<number | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [endingSettingsBlockId, setEndingSettingsBlockId] = useState<string | null>(null)
  const [formContentBlockId, setFormContentBlockId] = useState<string | null>(null)
  const [formContentSettingsBlockId, setFormContentSettingsBlockId] = useState<string | null>(null)
  const [reviewSelected, setReviewSelected] = useState<ReviewCanvasSelection | null>(null)
  const [reviewSettingsPart, setReviewSettingsPart] = useState<ReviewSettingsPart | null>(null)
  const [progressSettingsOpen, setProgressSettingsOpen] = useState(false)
  const [agentMessage, setAgentMessage] = useState('')
  const [agentBusy, setAgentBusy] = useState(false)
  const [chat, setChat] = useState<AgentChatMessage[]>([])
  const [agentHighlighted, setAgentHighlighted] = useState(false)
  const agentInputRef = useRef<HTMLTextAreaElement>(null)
  const coverPersistTimerRef = useRef<number | null>(null)
  const fieldTypeToastTimerRef = useRef<number | null>(null)
  const [fieldTypeToast, setFieldTypeToast] = useState<string | null>(null)
  const copiedFieldRef = useRef<CopiedFieldData | null>(null)
  const copiedBlockRef = useRef<CopiedContentBlockData | null>(null)
  const [moveElementTarget, setMoveElementTarget] = useState<MoveElementTarget | null>(null)
  const [schedulerPickerOpen, setSchedulerPickerOpen] = useState(false)
  const [schedulingSettingsOpen, setSchedulingSettingsOpen] = useState(false)
  const [calendlyOAuthConnected, setCalendlyOAuthConnected] = useState(false)
  const [calendlyEvents, setCalendlyEvents] = useState<CalendlyEventType[]>([])
  const [calendlyAccountEmail, setCalendlyAccountEmail] = useState<string | null>(null)
  const [calendlyAccountPickerOpen, setCalendlyAccountPickerOpen] = useState(false)
  const [stripeConnected, setStripeConnected] = useState(false)
  const [stripeEmail, setStripeEmail] = useState<string | null>(null)
  const [stripeConnectEnabled, setStripeConnectEnabled] = useState(false)
  const [nativeSetupOpen, setNativeSetupOpen] = useState(false)
  const [nativeSchedulingTab, setNativeSchedulingTab] = useState<'event' | 'booking'>('event')
  const [nativeSettingsOpen, setNativeSettingsOpen] = useState(false)
  const [nativeSettingsTab, setNativeSettingsTab] = useState<SchedulingSettingsTab>('availability')
  const prunedSchedulingSlotsRef = useRef(false)
  const prunedOrphanFieldsRef = useRef(false)
  const canvasScrollRef = useRef<HTMLDivElement | null>(null)
  const leftPanelScrollRef = useRef<HTMLDivElement | null>(null)

  const selectedQuestion = ((): FormQuestion | null => {
    const question =
      form.pages
        .flatMap((page) => page.questions)
        .find((item) => item.id_question === selectedFieldId) ?? null
    if (!question) return null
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
  })()

  function showFieldTypeToast(message: string) {
    setFieldTypeToast(message)
    if (fieldTypeToastTimerRef.current != null) {
      window.clearTimeout(fieldTypeToastTimerRef.current)
    }
    fieldTypeToastTimerRef.current = window.setTimeout(() => {
      setFieldTypeToast(null)
      fieldTypeToastTimerRef.current = null
    }, 2800)
  }

  async function handleChangeFieldCatalog(fieldId: number, element: CatalogElement) {
    if (element.stub) return
    const question =
      form.pages
        .flatMap((page) => page.questions)
        .find((item) => item.id_question === fieldId) ?? null
    if (!question) return
    const currentType = question.fieldType ?? 'TEXT'
    if (currentType === element.fieldType && (question.uiComponent ?? '') === element.id) {
      return
    }
    try {
      await updateField(fieldId, buildCatalogFieldChangePayload(element, question))
      showFieldTypeToast(`Champ changé en ${element.label}`)
    } catch {
      // Erreur affichée via le contexte éditeur.
    }
  }

  const theme = getTheme(form.themeId)
  const activePage = form.pages.find((page) => page.id === activePageId) ?? form.pages[0]
  const isCoverPage = activePage?.type === 'cover'
  const isEndingPage = activePage?.type === 'ending'
  const isReviewPage = activePage?.type === 'review'
  const isLoginPage = activePage?.type === 'login'
  const isPaymentPage = activePage?.type === 'payment'
  const primaryCoverId = form.pages.find((page) => page.type === 'cover')?.id
  const showsCentralFields = activePage?.type === 'form'
  const reviewConfig = normalizeReviewConfig(activePage?.reviewConfig)
  const loginConfig = normalizeLoginConfig(activePage?.loginConfig)
  const paymentConfig = normalizePaymentConfig(activePage?.paymentConfig)
  const reviewRows = buildReviewRowsFromQuestions(form.pages, reviewConfig)
  const formQuestionsForReview = collectReviewQuestions(form.pages)

  const endingConfig = normalizeEndingConfig(activePage?.endingConfig)

  useEffect(() => {
    if (!isEndingPage) setEndingSettingsBlockId(null)
  }, [isEndingPage])

  useEffect(() => {
    if (!isReviewPage) {
      setReviewSelected(null)
      setReviewSettingsPart(null)
    }
  }, [isReviewPage])

  useEffect(() => {
    if (!showsCentralFields && !isReviewPage) {
      setFormContentBlockId(null)
      setFormContentSettingsBlockId(null)
    }
  }, [showsCentralFields, isReviewPage])

  /** Page Revoir : garantir un bloc Titre catalogue si absent. */
  useEffect(() => {
    if (!isReviewPage || !activePage) return
    const ensured = ensureReviewContentBlocks(activePage)
    const current = normalizeContentBlocks(activePage.contentBlocks)
    if (ensured.length === current.length && ensured.every((b, i) => b.id === current[i]?.id)) {
      return
    }
    updatePage(activePage.id, { contentBlocks: ensured })
    scheduleCoverPersist()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois par page id
  }, [isReviewPage, activePage?.id])

  // Comme la page Merci : clic hors élément / panneau → désélection + fermeture options.
  useEffect(() => {
    if (isEndingPage) return
    if (
      !selectedFieldId &&
      !settingsOpen &&
      !formContentBlockId &&
      !formContentSettingsBlockId &&
      !reviewSelected &&
      !reviewSettingsPart
    ) {
      return
    }

    function clearFormCanvasSelection() {
      setSelectedFieldId(null)
      setSettingsOpen(false)
      setFormContentBlockId(null)
      setFormContentSettingsBlockId(null)
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('[data-form-field-chrome]')) return
      if (target.closest('[data-review-chrome]')) return
      if (target.closest('[data-form-settings-panel]')) return
      if (target.closest('[data-page-type-menu]')) return
      if (target.closest('[data-conditional-logic-builder]')) return
      if (target.closest('[data-ending-settings-panel]')) return
      if (target.closest('[data-review-settings-panel]')) return
      if (target.closest('[data-ending-code-modal]')) return
      if (target.closest('[role="dialog"][aria-modal="true"]')) return
      clearFormCanvasSelection()
      setReviewSelected(null)
      setReviewSettingsPart(null)
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [
    isEndingPage,
    selectedFieldId,
    settingsOpen,
    formContentBlockId,
    formContentSettingsBlockId,
    reviewSelected,
    reviewSettingsPart,
  ])

  useEffect(() => {
    if (!showPageMenu) return

    function onDocPointerDown(event: PointerEvent) {
      const target = event.target as Node | null
      if (!target) return
      if (pageMenuRef.current?.contains(target)) return
      if (target instanceof Element && target.closest('[data-page-type-menu]')) return
      setShowPageMenu(false)
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setShowPageMenu(false)
    }

    document.addEventListener('pointerdown', onDocPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onDocPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [showPageMenu])

  function scheduleCoverPersist() {
    if (coverPersistTimerRef.current != null) {
      window.clearTimeout(coverPersistTimerRef.current)
    }
    coverPersistTimerRef.current = window.setTimeout(() => {
      coverPersistTimerRef.current = null
      void persistPages().catch(() => {
        // L’erreur est déjà posée dans FormEditorContext via setError.
      })
    }, 450)
  }

  function handleCoverSettingsChange(patch: CoverPagePatch) {
    if (!activePage || activePage.type !== 'cover') return
    updatePage(activePage.id, patch)
    scheduleCoverPersist()
  }

  function handleEndingConfigChange(next: EndingConfig) {
    if (!activePage || activePage.type !== 'ending') return
    updatePage(activePage.id, { endingConfig: normalizeEndingConfig(next) })
    scheduleCoverPersist()
  }

  function updateSecondaryBlock(blockId: string, patch: Partial<EndingBlock>) {
    if (!activePage || activePage.type !== 'ending') return
    if (blockId === ENDING_MAIN_BLOCK_ID) return
    const config = normalizeEndingConfig(activePage.endingConfig)
    handleEndingConfigChange({
      ...config,
      blocks: (config.blocks ?? []).map((block) =>
        block.id === blockId ? { ...block, ...patch } : block,
      ),
    })
  }

  function enableProgressBar() {
    const existing = form.progressBar
    if (existing?.enabled) {
      setProgressSettingsOpen(true)
      setEndingSettingsBlockId(null)
      setSettingsOpen(false)
      setSelectedFieldId(null)
      setFormContentSettingsBlockId(null)
      return
    }
    const next = createDefaultProgressBar(theme.buttonBg)
    setProgressBar(next)
    if (activePage) {
      updatePage(activePage.id, {
        progressStepId: activePage.progressStepId || next.steps[0]?.id || null,
      })
    }
    setProgressSettingsOpen(true)
    setEndingSettingsBlockId(null)
    setSettingsOpen(false)
    setSelectedFieldId(null)
    scheduleCoverPersist()
  }

  function requestLoginPage() {
    if (form.pages.some((page) => page.type === 'login')) {
      const existing = form.pages.find((page) => page.type === 'login')
      if (existing) setActivePageId(existing.id)
      return
    }
    setPendingPageName('login')
  }

  function commitNamedPage(type: PageNameModalType, title: string) {
    setPendingPageName(null)
    if (type === 'scheduling') {
      void addCalendlySchedulingPage(title)
      return
    }
    addPage(type, { title })
    setLeftPanel('elements')
  }

  function requestPaymentPage() {
    setPaymentSetupOpen(true)
  }

  function handleAddEndingElement(element: EndingCatalogElement) {
    if (element.id === 'payment_page') {
      requestPaymentPage()
      return
    }
    if (element.id === 'login_page') {
      requestLoginPage()
      return
    }
    if (element.id === 'scheduling_page') {
      setSchedulerPickerOpen(true)
      return
    }
    if (element.id === 'progress_bar') {
      enableProgressBar()
      return
    }
    if (!activePage || activePage.type !== 'ending') return
    const config = normalizeEndingConfig(activePage.endingConfig)
    const block = createEndingBlock(element.id, { label: element.label })
    handleEndingConfigChange({
      ...config,
      blocks: [...(config.blocks ?? []), block],
    })
  }

  function handleSelectPageType(type: FormPageType) {
    setShowPageMenu(false)
    if (type === 'scheduling') {
      setSchedulerPickerOpen(true)
      return
    }
    if (type === 'login') {
      requestLoginPage()
      return
    }
    if (type === 'payment') {
      requestPaymentPage()
      return
    }
    if (type === 'cover' || type === 'form' || type === 'ending' || type === 'review') {
      setPendingPageName(type)
      return
    }
    addPage(type)
  }

  const isSchedulingPage = activePage?.type === 'scheduling'
  const schedulingMeta = parseSchedulingMeta(activePage?.description)
  const isNativeSchedulingPage = isSchedulingPage && schedulingMeta.provider === 'native'
  const nativeOrganizerLabel = (() => {
    if (schedulingMeta.organizer.trim()) return schedulingMeta.organizer.trim()
    const byId = members.find((member) => String(member.userId) === schedulingMeta.organizerId)
    if (byId) return schedulingHostLabel(byId.fullName, byId.email)
    const self = members.find((member) => member.userId === user?.id)
    if (self) return schedulingHostLabel(self.fullName, self.email)
    return user?.fullName?.trim() || user?.email || `${mockUser.firstName} ${mockUser.lastName.toUpperCase()}`
  })()
  const nativeBookingFields =
    isNativeSchedulingPage && activePage
      ? activePage.questions.map((question) => ({
          id: question.id_question,
          label: question.texte_question,
          caption: question.settings?.caption ?? null,
          uiComponent: question.uiComponent,
          fieldType: question.fieldType,
          required: question.required,
          options: question.options ?? [],
          placeholder: question.placeholder ?? null,
        }))
      : []

  function patchSchedulingMeta(patch: Partial<typeof schedulingMeta>) {
    if (!activePage || activePage.type !== 'scheduling') return
    const prev = parseSchedulingMeta(activePage.description)
    const next = { ...prev, ...patch }
    updatePage(activePage.id, { description: buildSchedulingMeta(next) })
    scheduleCoverPersist()
    void syncNativeSchedulingAcrossWorkspace(prev, next)
  }

  async function syncNativeSchedulingAcrossWorkspace(
    prevMeta: typeof schedulingMeta,
    sourceMeta: typeof schedulingMeta,
  ) {
    if (!formWorkspaceId || !formId || prevMeta.provider !== 'native') return
    const sharedKeys: Array<keyof typeof schedulingMeta> = [
      'availabilitySchedules',
      'availabilitySchedule',
      'durationLabel',
      'timezone',
      'startTimeIncrement',
      'limitFutureBookings',
      'limitFutureMode',
      'limitFutureDays',
      'limitFutureStart',
      'limitFutureEnd',
      'minNoticeEnabled',
      'minNoticeHours',
      'dailyEventLimitEnabled',
      'dailyEventLimit',
      'bufferEnabled',
      'bufferBefore',
      'bufferAfter',
      'destinationCalendar',
      'conflictCalendars',
      'calendarConnected',
      'calendarEmail',
    ]

    try {
      const forms = await listForms(formWorkspaceId)
      await Promise.all(
        forms
          .filter((item) => item.id !== formId)
          .map(async (summary) => {
            const detail = await getForm(formWorkspaceId, summary.id)
            if (!detail.pages?.length) return
            let touched = false
            const nextPages = detail.pages.map((page) => {
              if (page.type !== 'scheduling' || !page.description) return page
              const pageMeta = parseSchedulingMeta(page.description)
              if (pageMeta.provider !== 'native') return page
              const merged = { ...pageMeta }
              for (const key of sharedKeys) {
                ;(merged as typeof schedulingMeta)[key] = sourceMeta[key] as never
              }
              const nextDescription = buildSchedulingMeta(merged)
              if (nextDescription === page.description) return page
              touched = true
              return { ...page, description: nextDescription }
            })
            if (!touched) return
            await updateForm(formWorkspaceId, summary.id, { pages: nextPages })
          }),
      )
    } catch {
      // Keep current form changes even if workspace propagation fails.
    }
  }


  async function loadCalendlyEvents() {
    const payload = await listCalendlyEventTypes()
    setCalendlyEvents(payload.events ?? [])
    return payload.events ?? []
  }

  async function refreshCalendlyConnection() {
    const status = await getCalendlyStatus()
    setCalendlyOAuthConnected(status.connected)
    setCalendlyAccountEmail(status.email)
    if (!status.connected) {
      setCalendlyEvents([])
      return status
    }
    try {
      await loadCalendlyEvents()
    } catch {
      setCalendlyEvents([])
    }
    return status
  }

  function attachCalendlyToPage(resetEvent = false) {
    patchSchedulingMeta(
      resetEvent ? { linked: true, url: '', eventName: '' } : { linked: true },
    )
    setSchedulingSettingsOpen(true)
    setCalendlyAccountPickerOpen(false)
  }

  async function runCalendlyOAuth(switchAccount = false) {
    const previousEmail = calendlyAccountEmail
    const result = await startCalendlyOAuth({ switchAccount })
    if (!result.ok) {
      if (result.error !== 'cancelled') {
        showFieldTypeToast(calendlyOAuthErrorMessage(result.error))
      }
      return false
    }
    try {
      const status = await refreshCalendlyConnection()
      if (
        switchAccount
        && previousEmail
        && status.email
        && status.email.toLowerCase() === previousEmail.toLowerCase()
      ) {
        showFieldTypeToast(
          'Toujours le même compte Calendly. Déconnecte-toi d’abord sur calendly.com (photo → Log out), puis réessaie. Si Calendly passe par Google, choisis « Utiliser un autre compte ».',
        )
        return false
      }
      attachCalendlyToPage(switchAccount)
      return true
    } catch {
      showFieldTypeToast(calendlyOAuthErrorMessage('oauth_failed'))
      return false
    }
  }

  async function handleConnectCalendly() {
    if (calendlyOAuthConnected) {
      setCalendlyAccountPickerOpen(true)
      return
    }
    await runCalendlyOAuth(false)
  }

  async function handleRefreshCalendlyEvents() {
    if (!calendlyOAuthConnected) {
      await handleConnectCalendly()
      return
    }
    try {
      await loadCalendlyEvents()
    } catch {
      showFieldTypeToast('Impossible de rafraîchir les événements Calendly.')
    }
  }

  async function refreshStripeConnection() {
    const status = await getStripeStatus()
    setStripeConnected(status.connected)
    setStripeEmail(status.email)
    setStripeConnectEnabled(status.connectEnabled)
    return status
  }

  async function handleConnectStripe() {
    if (stripeConnected) {
      showFieldTypeToast(
        stripeEmail
          ? `Stripe connecté (${stripeEmail})`
          : 'Stripe est déjà connecté.',
      )
      return
    }
    const result = await startStripeOAuth()
    if (!result.ok) {
      if (result.error !== 'cancelled') {
        showFieldTypeToast(stripeOAuthErrorMessage(result.error))
      }
      return
    }
    try {
      const status = await refreshStripeConnection()
      if (!status.configured) {
        showFieldTypeToast(stripeOAuthErrorMessage('not_configured'))
        return
      }
      showFieldTypeToast(
        status.connectEnabled
          ? 'Stripe connecté.'
          : 'Stripe prêt (mode plateforme — clés API).',
      )
    } catch {
      showFieldTypeToast(stripeOAuthErrorMessage('oauth_failed'))
    }
  }

  async function handleDisconnectStripe() {
    try {
      await disconnectStripe()
      setStripeConnected(false)
      setStripeEmail(null)
      const status = await refreshStripeConnection()
      if (status.connected && !status.connectEnabled) {
        showFieldTypeToast('Mode plateforme actif : les clés API Stripe restent utilisables.')
      } else {
        showFieldTypeToast('Stripe déconnecté.')
      }
    } catch {
      showFieldTypeToast('Impossible de déconnecter Stripe.')
    }
  }

  function handleSelectCalendlyEvent(
    url: string,
    eventName: string,
    durationMinutes?: number | null,
  ) {
    patchSchedulingMeta({
      url,
      eventName,
      durationLabel:
        durationMinutes && durationMinutes > 0
          ? `${durationMinutes} minutes`
          : schedulingMeta.durationLabel,
    })
  }

  function handleDisconnectCalendly() {
    patchSchedulingMeta({ linked: false, url: '', eventName: '' })
    setSchedulingSettingsOpen(true)
  }

  async function addNativeSchedulingPage(result: NativeSchedulingSetupResult) {
    addPage('scheduling', {
      title: result.eventName,
      description: buildSchedulingMeta({
        provider: 'native',
        durationLabel: result.durationLabel,
        timezone: 'Europe/Paris',
        eventName: result.eventName,
        slug: result.slug,
        meetingType: result.meetingType,
        location: result.location,
        locationType: result.locationType,
        organizer: result.organizer,
        organizerId: result.organizerId,
        hosts: result.hosts,
        additionalHostId: result.additionalHostId,
        roundRobinHosts: result.roundRobinHosts,
        linked: true,
      }),
    })
    setSchedulerPickerOpen(false)
    setNativeSetupOpen(false)
    setNativeSchedulingTab('event')
  }

  async function addCalendlySchedulingPage(title?: string) {
    addPage('scheduling', {
      title,
      description: buildSchedulingMeta({
        provider: 'calendly',
        durationLabel: '30 minutes',
        timezone: 'Europe/Paris',
      }),
    })
    setSchedulerPickerOpen(false)
    setSchedulingSettingsOpen(false)
    setLeftPanel('elements')
  }

  useEffect(() => {
    return () => {
      if (coverPersistTimerRef.current != null) {
        window.clearTimeout(coverPersistTimerRef.current)
      }
    }
  }, [])

  async function refreshGoogleCalendarConnection() {
    try {
      const status = await getGoogleCalendarStatus()
      if (status.connected) {
        patchSchedulingMeta({
          calendarConnected: true,
          calendarEmail: status.email ?? schedulingMeta.calendarEmail,
        })
      } else if (schedulingMeta.calendarConnected) {
        patchSchedulingMeta({ calendarConnected: false })
      }
      return status
    } catch {
      return { configured: false, connected: false, email: null }
    }
  }

  useEffect(() => {
    if (!isNativeSchedulingPage) return
    void refreshGoogleCalendarConnection().catch(() => undefined)
  }, [isNativeSchedulingPage, activePage?.id])

  useEffect(() => {
    if (!isSchedulingPage) return
    void refreshCalendlyConnection().catch(() => undefined)
  }, [isSchedulingPage])

  useEffect(() => {
    if (!isPaymentPage) return
    void refreshStripeConnection().catch(() => undefined)
  }, [isPaymentPage, activePage?.id])

  useEffect(() => {
    prunedSchedulingSlotsRef.current = false
    prunedOrphanFieldsRef.current = false
  }, [form.id_form])

  useEffect(() => {
    if (!isFormReady || prunedSchedulingSlotsRef.current) return
    const keep = new Set<number>()
    for (const page of form.pages) {
      if (page.type !== 'scheduling') continue
      const slot = page.questions.find((question) => isSchedulingSlotField(question))
      if (slot) keep.add(slot.id_question)
    }
    const extras = questions.filter(
      (question) => isSchedulingSlotField(question) && !keep.has(question.id_question),
    )
    prunedSchedulingSlotsRef.current = true
    if (extras.length === 0) return
    void (async () => {
      for (const extra of extras) {
        try {
          await deleteField(extra.id_question)
        } catch {
          // Le nettoyage peut être relancé au prochain chargement.
        }
      }
    })()
  }, [deleteField, form.pages, form.id_form, isFormReady, questions])

  /** Corrige les libellés IA absurdes sur les champs créneau (ex. « Parlez-nous de : s »). */
  useEffect(() => {
    if (!isFormReady) return
    void (async () => {
      for (const page of form.pages) {
        if (page.type !== 'scheduling') continue
        for (const question of page.questions) {
          if (!isSchedulingSlotField(question)) continue
          if (!isBadSchedulingSlotLabel(question.texte_question)) continue
          const nextLabel = schedulingSlotDisplayLabel(question.texte_question, page)
          try {
            await updateField(question.id_question, { label: nextLabel })
          } catch {
            // Retry au prochain chargement.
          }
        }
      }
    })()
  }, [form.id_form, form.pages, isFormReady, updateField])

  useEffect(() => {
    if (!isFormReady || prunedOrphanFieldsRef.current) return
    prunedOrphanFieldsRef.current = true
    const assigned = new Set<number>()
    for (const page of form.pages) {
      for (const question of page.questions) {
        assigned.add(question.id_question)
      }
    }
    // Ne plus supprimer les champs custom des pages scheduling (Fillout-like).
    // On ne nettoie que les champs orphelins (présents en base, absents de toute page).
    const orphanCustomIds = questions
      .filter((question) => !assigned.has(question.id_question) && !isSchedulingSlotField(question))
      .map((question) => question.id_question)
    if (orphanCustomIds.length === 0) return
    void (async () => {
      for (const fieldId of orphanCustomIds) {
        try {
          await deleteField(fieldId)
        } catch {
          // Le nettoyage peut être relancé au prochain chargement.
        }
      }
    })()
  }, [deleteField, form.pages, form.id_form, isFormReady, questions])

  useEffect(() => {
    if (!isNativeSchedulingPage) setNativeSchedulingTab('event')
  }, [isNativeSchedulingPage, activePage?.id])

  // Évite le “saut” vertical : on repart en haut du canvas / panneau à chaque page
  useEffect(() => {
    canvasScrollRef.current?.scrollTo({ top: 0, left: 0 })
    leftPanelScrollRef.current?.scrollTo({ top: 0, left: 0 })
  }, [activePageId])

  async function handleInsertElement(element: CatalogElement, atIndex?: number) {
    if (element.pageFeature === 'payment') {
      requestPaymentPage()
      return
    }
    if (element.pageFeature === 'login') {
      requestLoginPage()
      return
    }
    if (element.pageFeature === 'scheduling') {
      setSchedulerPickerOpen(true)
      return
    }
    if (element.pageFeature === 'progress') {
      enableProgressBar()
      return
    }

    let page = activePage
    const isSchedulingTarget = page?.type === 'scheduling'
    if (page?.type !== 'form' && !isSchedulingTarget) {
      const formPage = form.pages.find((item) => item.type === 'form')
      if (formPage) {
        setActivePageId(formPage.id)
        page = formPage
      }
    }
    if (!page) return

    // Briques déjà faites sur la page de Fin → mêmes EndingBlock + panneau paramètres.
    if (isEndingSharedCatalogElement(element)) {
      const block = createSharedEndingBlock(element)
      const contentBlocks = normalizeContentBlocks([...(page.contentBlocks ?? []), block])
      const currentOrder = normalizeCanvasOrder(
        page.canvasOrder,
        page.contentBlocks ?? [],
        page.questions.map((q) => q.id_question),
      )
      const insertAt =
        atIndex != null && Number.isFinite(atIndex)
          ? Math.max(0, Math.min(atIndex, currentOrder.length))
          : currentOrder.length
      const canvasOrder: FormCanvasItem[] = [...currentOrder]
      canvasOrder.splice(insertAt, 0, { kind: 'block', id: block.id })
      updatePage(page.id, { contentBlocks, canvasOrder })
      setFormContentBlockId(block.id)
      setFormContentSettingsBlockId(null)
      setSelectedFieldId(null)
      setSettingsOpen(false)
      setEndingSettingsBlockId(null)
      scheduleCoverPersist()
      return
    }

    try {
      const created = await addCatalogElement(
        {
          label: element.defaultLabel,
          fieldType: element.fieldType,
          required: element.fieldType === 'CAPTCHA',
          options: element.defaultOptions,
          uiComponent: element.id,
          placeholder: buildCatalogPlaceholder(element),
          settings: buildCatalogSettings(element),
        },
        page.id,
      )
      // Page scheduling : conserver canvasOrder pour le FormFieldsEditor (Calendly),
      // puis persister les pages (évite la perte au refresh).
      if (isSchedulingTarget) {
        const latestPage = form.pages.find((item) => item.id === page!.id) ?? page
        const currentOrder = normalizeCanvasOrder(
          latestPage.canvasOrder,
          latestPage.contentBlocks ?? [],
          [
            ...latestPage.questions.map((q) => q.id_question),
            created.id_question,
          ],
        )
        const withoutNew = currentOrder.filter(
          (item) => !(item.kind === 'field' && item.id === created.id_question),
        )
        const insertAt =
          atIndex != null && Number.isFinite(atIndex)
            ? Math.max(0, Math.min(atIndex, withoutNew.length))
            : withoutNew.length
        withoutNew.splice(insertAt, 0, { kind: 'field', id: created.id_question })
        updatePage(page.id, { canvasOrder: withoutNew })
        await persistPages().catch(() => undefined)
      } else {
        const latestPage = form.pages.find((item) => item.id === page!.id) ?? page
        const currentOrder = normalizeCanvasOrder(
          latestPage.canvasOrder,
          latestPage.contentBlocks ?? [],
          [
            ...latestPage.questions.map((q) => q.id_question),
            created.id_question,
          ],
        )
        const withoutNew = currentOrder.filter(
          (item) => !(item.kind === 'field' && item.id === created.id_question),
        )
        const insertAt =
          atIndex != null && Number.isFinite(atIndex)
            ? Math.max(0, Math.min(atIndex, withoutNew.length))
            : withoutNew.length
        withoutNew.splice(insertAt, 0, { kind: 'field', id: created.id_question })
        updatePage(page.id, { canvasOrder: withoutNew })
        // Pas de moveFieldToIndex : le reorder API exige tous les champs du formulaire
        // (multi-pages) ; l’ordre visible est déjà géré par canvasOrder.
        scheduleCoverPersist()
      }
      setSelectedFieldId(created.id_question)
      setFormContentBlockId(null)
      setFormContentSettingsBlockId(null)
      setSettingsOpen(true)
      if (isSchedulingTarget && schedulingMeta.provider === 'native') {
        setNativeSchedulingTab('booking')
      }
    } catch {
      // error surfaced via context
    }
  }

  async function copySelectedField() {
    if (!showsCentralFields || selectedFieldId == null || !activePage) return
    const question = selectedQuestion
    if (!question) return
    await copyFieldElement(question)
  }

  async function copyFieldElement(question: FormQuestion) {
    const payload = buildCopiedFieldData(question)
    copiedFieldRef.current = payload
    copiedBlockRef.current = null
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload))
    } catch {
      // Ref mémoire suffit si le clipboard système est bloqué.
    }
    showFieldTypeToast('Champ copié')
  }

  function findContentBlockOnPage(
    page: {
      type: string
      contentBlocks?: FormPage['contentBlocks']
      endingConfig?: FormPage['endingConfig']
    },
    blockId: string,
  ): EndingBlock | undefined {
    if (page.type === 'ending') {
      return normalizeEndingConfig(page.endingConfig).blocks?.find((item) => item.id === blockId)
    }
    return normalizeContentBlocks(page.contentBlocks).find((item) => item.id === blockId)
  }

  function cloneContentBlock(source: EndingBlock): EndingBlock {
    return createEndingBlock(source.type, {
      label: source.label,
      text: source.text,
      description: source.description,
      url: source.url,
      alignment: source.alignment,
      level: source.level,
      src: source.src,
      alt: source.alt,
      html: source.html,
      css: source.css,
      allowScripts: source.allowScripts,
      renderInIframe: source.renderInIframe,
      buttonText: source.buttonText,
      buttonColor: source.buttonColor,
      openInNewTab: source.openInNewTab,
      borderStyle: source.borderStyle,
      alertType: source.alertType,
      halfWidth: source.halfWidth,
      maxHeight: source.maxHeight,
      socialLinks: source.socialLinks,
      iconStyle: source.iconStyle,
    })
  }

  async function copyContentBlockElement(blockId: string) {
    if (!activePage) return
    const block = findContentBlockOnPage(activePage, blockId)
    if (!block || isThanksBlock(block)) return
    const payload = buildCopiedContentBlockData(block)
    copiedBlockRef.current = payload
    copiedFieldRef.current = null
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload))
    } catch {
      // Ref mémoire suffit si le clipboard système est bloqué.
    }
    showFieldTypeToast('Élément copié')
  }

  /** Planification native : pas de Copier / Se déplacer (Calendly / Cal.com OK). */
  function pageUsesNativeScheduling(page: { type: string; description?: string | null }): boolean {
    return page.type === 'scheduling' && parseSchedulingMeta(page.description).provider === 'native'
  }

  /** Destination « Se déplacer » : Calendly/Cal.com autorisés, native exclue. */
  function isAllowedMoveDestination(
    page: { id: string; type: string; description?: string | null },
    fromPageId: string,
    kind: MoveElementTarget['kind'],
  ): boolean {
    if (page.id === fromPageId) return false
    if (page.type === 'scheduling') {
      const provider = parseSchedulingMeta(page.description).provider
      return provider === 'calendly' || provider === 'calcom'
    }
    if (page.type === 'ending') return kind === 'block'
    return MOVE_ELEMENT_PAGE_TYPES.has(page.type)
  }

  function moveDestinationPages(fromPageId: string, kind: MoveElementTarget['kind']) {
    return form.pages.filter((page) => isAllowedMoveDestination(page, fromPageId, kind))
  }

  function canMoveCopyFromCurrentPage(): boolean {
    if (!activePage) return false
    // Pas depuis une page planification native (Calendly / form / ending OK).
    if (pageUsesNativeScheduling(activePage)) return false
    return true
  }

  function moveFieldToPage(fieldId: number, fromPageId: string, toPageId: string) {
    const question = form.pages
      .flatMap((page) => page.questions)
      .find((item) => item.id_question === fieldId)
    if (!question) return

    const sourcePage = form.pages.find((page) => page.id === fromPageId)
    const targetPage = form.pages.find((page) => page.id === toPageId)
    if (!sourcePage || !targetPage) return

    const sourceQuestions = sourcePage.questions.filter((item) => item.id_question !== fieldId)
    const sourceOrder = normalizeCanvasOrder(
      sourcePage.canvasOrder,
      sourcePage.contentBlocks ?? [],
      sourceQuestions.map((item) => item.id_question),
    ).filter((item) => !(item.kind === 'field' && item.id === fieldId))

    updatePage(fromPageId, {
      questions: sourceQuestions,
      canvasOrder: sourceOrder,
    })

    const targetQuestions = [
      ...targetPage.questions.filter((item) => item.id_question !== fieldId),
      question,
    ]
    const targetOrderBase = normalizeCanvasOrder(
      targetPage.canvasOrder,
      targetPage.contentBlocks ?? [],
      targetQuestions.map((item) => item.id_question),
    ).filter((item) => !(item.kind === 'field' && item.id === fieldId))
    const targetOrder: FormCanvasItem[] = [
      ...targetOrderBase,
      { kind: 'field', id: fieldId },
    ]

    updatePage(toPageId, {
      questions: targetQuestions,
      canvasOrder: targetOrder,
    })

    setActivePageId(toPageId)
    setSelectedFieldId(fieldId)
    setFormContentBlockId(null)
    setFormContentSettingsBlockId(null)
    setSettingsOpen(true)
    scheduleCoverPersist()
  }

  function moveContentBlockToPage(blockId: string, fromPageId: string, toPageId: string) {
    const sourcePage = form.pages.find((page) => page.id === fromPageId)
    const targetPage = form.pages.find((page) => page.id === toPageId)
    if (!sourcePage || !targetPage) return

    const block = findContentBlockOnPage(sourcePage, blockId)
    if (!block || isThanksBlock(block)) return

    if (sourcePage.type === 'ending') {
      const sourceConfig = normalizeEndingConfig(sourcePage.endingConfig)
      updatePage(fromPageId, {
        endingConfig: normalizeEndingConfig({
          ...sourceConfig,
          blocks: (sourceConfig.blocks ?? []).filter((item) => item.id !== blockId),
        }),
      })
      if (endingSettingsBlockId === blockId) setEndingSettingsBlockId(null)
    } else {
      const nextSourceBlocks = normalizeContentBlocks(sourcePage.contentBlocks).filter(
        (item) => item.id !== blockId,
      )
      const sourceOrder = normalizeCanvasOrder(
        sourcePage.canvasOrder,
        sourcePage.contentBlocks ?? [],
        sourcePage.questions.map((item) => item.id_question),
      ).filter((item) => !(item.kind === 'block' && item.id === blockId))

      updatePage(fromPageId, {
        contentBlocks: nextSourceBlocks,
        canvasOrder: sourceOrder,
      })
      if (formContentBlockId === blockId) setFormContentBlockId(null)
      if (formContentSettingsBlockId === blockId) setFormContentSettingsBlockId(null)
    }

    if (targetPage.type === 'ending') {
      const config = normalizeEndingConfig(targetPage.endingConfig)
      const endingBlocks = [...(config.blocks ?? []), block]
      updatePage(toPageId, {
        endingConfig: normalizeEndingConfig({ ...config, blocks: endingBlocks }),
      })
      setActivePageId(toPageId)
      setEndingSettingsBlockId(blockId)
      setFormContentBlockId(null)
      setFormContentSettingsBlockId(null)
      setSelectedFieldId(null)
      setSettingsOpen(false)
      setReviewSelected(null)
      scheduleCoverPersist()
      return
    }

    const targetBlocks = [...normalizeContentBlocks(targetPage.contentBlocks), block]
    const targetOrderBase = normalizeCanvasOrder(
      targetPage.canvasOrder,
      targetPage.contentBlocks ?? [],
      targetPage.questions.map((item) => item.id_question),
    ).filter((item) => !(item.kind === 'block' && item.id === blockId))
    const targetOrder: FormCanvasItem[] = [...targetOrderBase, { kind: 'block', id: blockId }]

    updatePage(toPageId, {
      contentBlocks: targetBlocks,
      canvasOrder: targetOrder,
    })

    setActivePageId(toPageId)
    setFormContentBlockId(blockId)
    setFormContentSettingsBlockId(blockId)
    setSelectedFieldId(null)
    setSettingsOpen(false)
    setEndingSettingsBlockId(null)
    scheduleCoverPersist()
  }

  function confirmMoveElement(targetPageId: string) {
    if (!moveElementTarget) return
    if (moveElementTarget.kind === 'field') {
      moveFieldToPage(moveElementTarget.fieldId, moveElementTarget.fromPageId, targetPageId)
    } else {
      moveContentBlockToPage(moveElementTarget.blockId, moveElementTarget.fromPageId, targetPageId)
    }
    setMoveElementTarget(null)
  }

  async function pasteFieldOnFormPage() {
    if (!showsCentralFields || !activePage || activePage.type !== 'form') return

    let snapshot = copiedFieldRef.current
    if (!snapshot) {
      try {
        const raw = await navigator.clipboard.readText()
        const parsed = parseCopiedFieldData(raw)
        if (parsed) {
          snapshot = parsed
          copiedFieldRef.current = parsed
        }
      } catch {
        // ignore clipboard read errors
      }
    }
    if (!snapshot) return

    try {
      const created = await addCatalogElement(
        copiedFieldToCreatePayload(snapshot.field),
        activePage.id,
      )

      const latestPage = form.pages.find((item) => item.id === activePage.id) ?? activePage
      const currentOrder = normalizeCanvasOrder(
        latestPage.canvasOrder,
        latestPage.contentBlocks ?? [],
        [...latestPage.questions.map((q) => q.id_question), created.id_question],
      )
      const withoutNew = currentOrder.filter(
        (item) => !(item.kind === 'field' && item.id === created.id_question),
      )
      let insertAt = withoutNew.length
      if (selectedFieldId != null) {
        const afterIdx = withoutNew.findIndex(
          (item) => item.kind === 'field' && item.id === selectedFieldId,
        )
        if (afterIdx >= 0) insertAt = afterIdx + 1
      }
      withoutNew.splice(insertAt, 0, { kind: 'field', id: created.id_question })
      updatePage(activePage.id, { canvasOrder: withoutNew })
      scheduleCoverPersist()

      setSelectedFieldId(created.id_question)
      setFormContentBlockId(null)
      setFormContentSettingsBlockId(null)
      setSettingsOpen(false)
    } catch {
      // Erreur affichée via le contexte éditeur.
    }
  }

  async function pasteContentBlockOnCurrentPage() {
    if (!activePage) return
    if (pageUsesNativeScheduling(activePage)) return

    const snapshot = copiedBlockRef.current
    if (!snapshot?.block || isThanksBlock(snapshot.block)) return

    const copy = cloneContentBlock(snapshot.block)

    if (activePage.type === 'ending') {
      const config = normalizeEndingConfig(endingConfig)
      const blocks = [...(config.blocks ?? [])]
      let insertAt = blocks.length
      if (endingSettingsBlockId) {
        const afterIdx = blocks.findIndex((item) => item.id === endingSettingsBlockId)
        if (afterIdx >= 0) insertAt = afterIdx + 1
      }
      blocks.splice(insertAt, 0, copy)
      handleEndingConfigChange({ ...config, blocks })
      setEndingSettingsBlockId(copy.id)
      showFieldTypeToast('Élément collé')
      return
    }

    if (!showsCentralFields && !isReviewPage) return

    const previous = normalizeContentBlocks(activePage.contentBlocks)
    let insertAt = previous.length
    if (formContentBlockId) {
      const afterIdx = previous.findIndex((item) => item.id === formContentBlockId)
      if (afterIdx >= 0) insertAt = afterIdx + 1
    }
    const nextBlocks = [...previous]
    nextBlocks.splice(insertAt, 0, copy)

    const canvasOrder = normalizeCanvasOrder(
      activePage.canvasOrder,
      activePage.contentBlocks ?? [],
      activePage.questions.map((q) => q.id_question),
    )
    let orderInsertAt = canvasOrder.length
    if (formContentBlockId) {
      const afterIdx = canvasOrder.findIndex(
        (item) => item.kind === 'block' && item.id === formContentBlockId,
      )
      if (afterIdx >= 0) orderInsertAt = afterIdx + 1
    } else if (selectedFieldId != null) {
      const afterIdx = canvasOrder.findIndex(
        (item) => item.kind === 'field' && item.id === selectedFieldId,
      )
      if (afterIdx >= 0) orderInsertAt = afterIdx + 1
    }
    const nextOrder = [...canvasOrder]
    nextOrder.splice(orderInsertAt, 0, { kind: 'block', id: copy.id })

    updatePage(activePage.id, { contentBlocks: nextBlocks, canvasOrder: nextOrder })
    setFormContentBlockId(copy.id)
    setFormContentSettingsBlockId(copy.id)
    setSelectedFieldId(null)
    setSettingsOpen(false)
    scheduleCoverPersist()
    showFieldTypeToast('Élément collé')
  }

  async function pasteFromClipboardOnEditor() {
    if (!activePage) return
    if (pageUsesNativeScheduling(activePage)) return

    // Prefer in-memory clipboard; fall back to system clipboard (block then field).
    let blockSnapshot = copiedBlockRef.current
    let fieldSnapshot = copiedFieldRef.current
    if (!blockSnapshot && !fieldSnapshot) {
      try {
        const raw = await navigator.clipboard.readText()
        const parsedBlock = parseCopiedContentBlockData(raw)
        if (parsedBlock) {
          blockSnapshot = parsedBlock
          copiedBlockRef.current = parsedBlock
          copiedFieldRef.current = null
        } else {
          const parsedField = parseCopiedFieldData(raw)
          if (parsedField) {
            fieldSnapshot = parsedField
            copiedFieldRef.current = parsedField
            copiedBlockRef.current = null
          }
        }
      } catch {
        // ignore clipboard read errors
      }
    }

    if (blockSnapshot) {
      await pasteContentBlockOnCurrentPage()
      return
    }
    if (fieldSnapshot && showsCentralFields && activePage.type === 'form') {
      await pasteFieldOnFormPage()
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return

      const key = event.key.toLowerCase()

      if (key === 'c') {
        if (showsCentralFields && formContentBlockId) {
          if (!shouldInterceptFieldClipboard(event.target)) return
          event.preventDefault()
          event.stopPropagation()
          void copyContentBlockElement(formContentBlockId)
          return
        }
        if (isEndingPage && endingSettingsBlockId && endingSettingsBlockId !== ENDING_MAIN_BLOCK_ID) {
          if (!shouldInterceptFieldClipboard(event.target)) return
          event.preventDefault()
          event.stopPropagation()
          void copyContentBlockElement(endingSettingsBlockId)
          return
        }
        if (showsCentralFields && selectedFieldId != null) {
          if (!shouldInterceptFieldClipboard(event.target)) return
          event.preventDefault()
          event.stopPropagation()
          void copySelectedField()
          return
        }
      }

      if (key === 'v') {
        const canPasteBlockHere =
          showsCentralFields || isEndingPage || isReviewPage
        const hasEditorClipboard =
          copiedBlockRef.current != null || copiedFieldRef.current != null

        if (canPasteBlockHere || (showsCentralFields && hasEditorClipboard)) {
          if (!shouldInterceptFieldClipboard(event.target)) return
          event.preventDefault()
          event.stopPropagation()
          void pasteFromClipboardOnEditor()
          return
        }
      }

      if (isEditableKeyboardTarget(event.target)) return

      if (key === 'v') {
        event.preventDefault()
        void pastePage().catch(() => undefined)
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [
    pastePage,
    showsCentralFields,
    selectedFieldId,
    formContentBlockId,
    endingSettingsBlockId,
    isEndingPage,
    isReviewPage,
    activePage,
    form.pages,
    selectedQuestion,
    endingConfig,
  ])

  function updateFormContentBlock(blockId: string, patch: Partial<EndingBlock>) {
    const page = form.pages.find((item) => item.id === activePageId) ?? activePage
    if (!page) return
    const previous = normalizeContentBlocks(page.contentBlocks ?? [])
    const contentBlocks = previous.map((block) =>
      block.id === blockId ? { ...block, ...patch } : block,
    )
    // Évite de perdre html/css si le patch arrive pendant un re-render.
    updatePage(page.id, { contentBlocks })
    scheduleCoverPersist()
  }

  function deleteFormContentBlock(blockId: string) {
    if (!activePage) return
    const contentBlocks = normalizeContentBlocks(activePage.contentBlocks ?? []).filter(
      (block) => block.id !== blockId,
    )
    const canvasOrder = normalizeCanvasOrder(
      activePage.canvasOrder,
      activePage.contentBlocks ?? [],
      activePage.questions.map((q) => q.id_question),
    ).filter((item) => !(item.kind === 'block' && item.id === blockId))
    updatePage(activePage.id, { contentBlocks, canvasOrder })
    if (formContentBlockId === blockId) setFormContentBlockId(null)
    if (formContentSettingsBlockId === blockId) setFormContentSettingsBlockId(null)
    scheduleCoverPersist()
  }

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    let changed = false

    if (next.get('rename') === '1') {
      setShowRename(true)
      next.delete('rename')
      changed = true
    }
    if (next.get('agent') === '1') {
      next.delete('agent')
      changed = true
      if (SHOW_AI_FEATURES) {
        setLeftPanel('agent')
        setAgentHighlighted(true)
        requestAnimationFrame(() => agentInputRef.current?.focus())
      }
    }
    if (changed) setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  function sendAgentMessage(raw?: string) {
    if (!AGENT_CHAT_ENABLED) return
    const text = (raw ?? agentMessage).trim()
    if (!text || agentBusy) return

    const userMsg: AgentChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    }
    setChat((current) => [...current, userMsg])
    setAgentMessage('')
    setAgentBusy(true)

    window.setTimeout(() => {
      void (async () => {
      const questions = buildQuestionsFromPrompt(text)
      const cover = form.pages.find((page) => page.type === 'cover')
      const page = form.pages.find((item) => item.type === 'form')
      const nextPages = form.pages.map((item) => {
        if (cover && item.id === cover.id) {
          return {
            ...item,
            title: titleFromPrompt(text),
            description: 'Formulaire généré avec l’aide de l’Agent IA',
          }
        }
        if (page && item.id === page.id) {
          return { ...item, title: 'Questions', questions }
        }
        return item
      })

      loadForm({
        ...form,
        title: titleFromPrompt(text),
        prompt_ia: text,
        pages: nextPages,
      })

        try {
          await renameForm(titleFromPrompt(text))
          await saveQuestions(questions)
      if (page) setActivePageId(page.id)
      setChat((current) => [
        ...current,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `J’ai ajouté ${questions.length} questions à votre formulaire. Vous pouvez les ajuster ou me demander d’autres modifications.`,
        },
      ])
        } catch {
          setChat((current) => [
            ...current,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              text: 'Les questions ont été préparées localement, mais la sauvegarde serveur a échoué. Réessayez.',
            },
          ])
        } finally {
      setAgentBusy(false)
      setAgentHighlighted(false)
        }
      })()
    }, 700)
  }

  if (isInvalidId || formId == null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-6">
        <p className="text-sm text-slate-600">Identifiant de formulaire invalide.</p>
        <Link to="/dashboard" className="text-sm font-medium text-[#2563eb] hover:underline">
          Retour au dashboard
        </Link>
      </div>
    )
  }

  if (isLoading && !isFormReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm font-medium text-slate-500">Chargement du formulaire…</p>
      </div>
    )
  }

  if (error && !isFormReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-6">
        <p className="max-w-md text-center text-sm text-red-700">{error}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={retry}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
          >
            Réessayer
          </button>
          <Link to="/dashboard" className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white">
            Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <FormEditorShell activeTab="edit">
      <div className="relative flex h-full min-h-0 flex-col">
      {error && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={clearError} className="font-medium underline">
            Fermer
          </button>
        </div>
      )}
      <div className="relative flex min-h-0 flex-1">
        {/* Largeur + hauteur stables : min-h-0 empêche le panneau de pousser tout le layout */}
        <div className="flex h-full min-h-0 w-80 shrink-0 flex-col overflow-hidden border-r border-slate-200 bg-white">
          <div
            ref={leftPanelScrollRef}
            className="af-scroll-stable flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden"
          >
          {leftPanel === 'theme' ? (
            <ThemePickerPanel
              currentThemeId={form.themeId}
              onSelect={(themeId) => {
                setTheme(themeId)
                setBackgroundImage(null)
              }}
              onApplyAiTheme={(imageUrl) => {
                setBackgroundImage(imageUrl)
                setTheme('dark')
              }}
              onClose={() => setLeftPanel('elements')}
            />
          ) : leftPanel === 'elements' ? (
            <div className="min-h-0 flex-1 overflow-hidden">
              {isCoverPage && activePage ? (
                <CoverSettingsPanel
                  page={activePage}
                  calculations={form.calculations}
                  onChange={handleCoverSettingsChange}
                />
              ) : isEndingPage && activePage ? (
                <EndingSidebar
                  endingConfig={endingConfig}
                  setEndingConfig={handleEndingConfigChange}
                  onAddBlock={(elementId) => {
                    const endingElement = ENDING_ELEMENT_CATALOG.find((item) => item.id === elementId)
                    if (endingElement) handleAddEndingElement(endingElement)
                  }}
                  currentFormId={formId}
                />
              ) : isLoginPage && activePage ? (
                <LoginSettingsPanel
                  config={loginConfig}
                  formId={formId}
                  workspaceId={formWorkspaceId}
                  onChange={(patch) => {
                    updatePage(activePage.id, {
                      loginConfig: { ...loginConfig, ...patch },
                    })
                    scheduleCoverPersist()
                  }}
                />
              ) : isPaymentPage && activePage ? (
                <PaymentSettingsPanel
                  config={paymentConfig}
                  onChange={(patch) => {
                    const next = { ...paymentConfig, ...patch }
                    updatePage(activePage.id, {
                      paymentConfig: next,
                      title: next.productName.trim() || 'Paiement',
                      navLabel: next.productName.trim() || 'Paiement',
                    })
                    scheduleCoverPersist()
                  }}
                  onEditProduct={() => setPaymentProductEditOpen(true)}
                  stripeConnected={stripeConnected}
                  stripeEmail={stripeEmail}
                  onConnectStripe={() => {
                    void handleConnectStripe()
                  }}
                  onDisconnectStripe={
                    stripeConnectEnabled
                      ? () => {
                          void handleDisconnectStripe()
                        }
                      : undefined
                  }
                  onGoToEnding={() => {
                    const ending = form.pages.find((page) => page.type === 'ending') ?? null
                    if (ending) {
                      setActivePageId(ending.id)
                      setLeftPanel('elements')
                    } else {
                      showFieldTypeToast('Ajoutez d’abord une page de fin')
                    }
                  }}
                />
              ) : isReviewPage && activePage ? (
                <EndingSidebar
                  endingConfig={normalizeEndingConfig({
                    type: 'page',
                    confetti: false,
                    hideMainBlock: true,
                    blocks: normalizeContentBlocks(activePage.contentBlocks),
                  })}
                  setEndingConfig={(next: EndingConfig) => {
                    updatePage(activePage.id, {
                      contentBlocks: normalizeContentBlocks(next.blocks),
                    })
                    scheduleCoverPersist()
                  }}
                  onAddBlock={(elementId) => {
                    const endingElement = ENDING_ELEMENT_CATALOG.find((item) => item.id === elementId)
                    if (!endingElement) return
                    if (
                      endingElement.id === 'payment_page' ||
                      endingElement.id === 'login_page' ||
                      endingElement.id === 'scheduling_page'
                    ) {
                      handleAddEndingElement(endingElement)
                      return
                    }
                    const block = createEndingBlock(endingElement.id, { label: endingElement.label })
                    const contentBlocks = normalizeContentBlocks([
                      ...(activePage.contentBlocks ?? []),
                      block,
                    ])
                    updatePage(activePage.id, { contentBlocks })
                    scheduleCoverPersist()
                  }}
                  currentFormId={formId}
                />
              ) : isNativeSchedulingPage && activePage ? (
                <NativeSchedulingSettingsPanel
                  docked
                  formId={form.id_form}
                  meta={schedulingMeta}
                  organizerLabel={nativeOrganizerLabel}
                  calendarEmail={
                    schedulingMeta.calendarConnected
                      ? schedulingMeta.calendarEmail || user?.email || mockUser.email
                      : undefined
                  }
                  onChange={(patch) => patchSchedulingMeta(patch)}
                  onOpenSchedulingSettings={(tab) => {
                    setNativeSettingsTab(tab)
                    setNativeSettingsOpen(true)
                  }}
                  activeTab={nativeSchedulingTab}
                  onTabChange={setNativeSchedulingTab}
                  onInsertBookingField={(element) => void handleInsertElement(element)}
                  prefillOptions={form.pages
                    .filter((page) => page.id !== activePage.id)
                    .flatMap((page) => page.questions)
                    .filter((question) => !isSchedulingSlotField(question))
                    .map((question) => ({
                      id: String(question.id_question),
                      label: question.texte_question,
                    }))}
                />
              ) : (
                <ElementsPanel onInsert={(element) => void handleInsertElement(element)} />
              )}
            </div>
          ) : (
        <aside
              className={`flex min-h-0 flex-1 flex-col ${
                agentHighlighted ? 'ring-2 ring-inset ring-violet-200' : ''
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Agent</p>
              <p className="text-xs text-slate-500">Nouveau chat ▾</p>
            </div>
                <button
                  type="button"
                  onClick={() => setLeftPanel('elements')}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  aria-label="Fermer l’agent"
                  title="Fermer"
                >
                  Fermer
                </button>
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto px-4 py-4">
            {chat.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-2 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-2xl">
                  ✨
                </div>
                <p className="text-base font-semibold text-slate-900">
                      Bonjour {mockUser.firstName}, comment puis-je vous aider avec votre
                      formulaire ?
                </p>
                <p className="mt-2 text-sm text-slate-500">
                      Demandez à l&apos;agent de modifier les champs, la logique et la
                      validation.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {chat.map((message) => (
                  <div
                    key={message.id}
                    className={`rounded-xl px-3 py-2 text-sm ${
                      message.role === 'user'
                        ? 'ml-6 bg-[#2563eb] text-white'
                        : 'mr-6 border border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    {message.text}
                  </div>
                ))}
                {agentBusy ? (
                  <p className="text-xs font-medium text-violet-600">L’agent réfléchit…</p>
                ) : null}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 p-4">
            <div
              className={`rounded-xl border p-2 ${
                    agentHighlighted
                      ? 'border-violet-300 ring-2 ring-violet-100'
                      : 'border-slate-200'
              }`}
            >
              <textarea
                ref={agentInputRef}
                data-agent-chat-input
                value={agentMessage}
                onChange={(event) => setAgentMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    sendAgentMessage()
                  }
                }}
                rows={2}
                placeholder="Demandez à l'agent de vous aider..."
                className="w-full resize-none border-0 text-sm outline-none placeholder:text-slate-400"
              />
              <div className="flex items-center justify-between px-1 pb-1">
                <button type="button" className="text-slate-400" aria-label="Joindre">
                  +
                </button>
                <button
                  type="button"
                  disabled={!agentMessage.trim() || agentBusy}
                  onClick={() => sendAgentMessage()}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${
                    agentMessage.trim() && !agentBusy
                      ? 'bg-[#2563eb] hover:bg-blue-700'
                      : 'cursor-not-allowed bg-slate-300'
                  }`}
                >
                  Envoyer
                </button>
              </div>
            </div>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Suggestions
            </p>
            <button
              type="button"
              onClick={() =>
                    sendAgentMessage(
                      'Créer un formulaire de satisfaction client avec note et commentaires',
                    )
              }
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            >
              Créer un formulaire de satisfaction
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/forms/new/import/pdf')}
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            >
              Importer un PDF comme formulaire
            </button>
          </div>
        </aside>
          )}
          </div>
        </div>

        <section className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Cadre preview : hauteur fixe du parent — le contenu scroll à l’intérieur (anti-tremblement) */}
          <div className="relative min-h-0 flex-1 overflow-hidden bg-slate-100 p-6">
            <div className="mx-auto h-full max-h-[800px] w-full max-w-[1200px]">
            {/* Form preview frame — fenêtre flottante */}
            <div
              className={`relative h-full overflow-hidden rounded-2xl shadow-2xl ${
                dropActive && !isEndingPage ? 'ring-2' : ''
              }`}
              style={{
                backgroundColor: theme.canvasBg,
                color: theme.textColor,
                ...(dropActive && !isEndingPage
                  ? ({ boxShadow: `0 0 0 2px ${theme.buttonBg}` } as const)
                  : null),
              }}
              onDragOver={(event) => {
                if (isEndingPage) {
                  event.preventDefault()
                  event.stopPropagation()
                  event.dataTransfer.dropEffect = 'copy'
                  return
                }
                if (
                  event.dataTransfer.types.includes(CATALOG_MIME) ||
                  event.dataTransfer.types.includes(ENDING_ELEMENT_MIME)
                ) {
                  event.preventDefault()
                  setDropActive(true)
                }
              }}
              onDragEnter={(event) => {
                if (!isEndingPage) return
                event.preventDefault()
                event.stopPropagation()
              }}
              onDragLeave={() => {
                if (!isEndingPage) setDropActive(false)
              }}
              onDrop={(event) => {
                if (isEndingPage) {
                  event.preventDefault()
                  event.stopPropagation()
                  const elementType = (
                    event.dataTransfer.getData('text/plain') ||
                    event.dataTransfer.getData(ENDING_ELEMENT_MIME)
                  ).trim()
                  if (!elementType || elementType.startsWith('block:')) return
                  const endingElement = ENDING_ELEMENT_CATALOG.find((item) => item.id === elementType)
                  if (endingElement) handleAddEndingElement(endingElement)
                  return
                }
                event.preventDefault()
                setDropActive(false)
                const endingElementId = event.dataTransfer.getData(ENDING_ELEMENT_MIME)
                if (endingElementId) {
                  const endingElement = ENDING_ELEMENT_CATALOG.find(
                    (item) => item.id === endingElementId,
                  )
                  if (endingElement) handleAddEndingElement(endingElement)
                  return
                }
                const elementId = event.dataTransfer.getData(CATALOG_MIME)
                const element = ELEMENT_CATALOG.find((item) => item.id === elementId)
                if (element) void handleInsertElement(element)
              }}
            >
              <div className="pointer-events-auto absolute left-4 top-3 z-20 flex max-w-[calc(100%-2rem)] flex-row flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (leftPanel === 'theme') {
                      setLeftPanel('elements')
                      return
                    }
                    setLeftPanel('theme')
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium shadow-sm transition-colors ${
                    leftPanel === 'theme'
                      ? 'border-[#2563eb] bg-white text-[#2563eb]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                  aria-pressed={leftPanel === 'theme'}
                  title={leftPanel === 'theme' ? 'Fermer les thèmes' : 'Ouvrir les thèmes'}
                >
                  <span aria-hidden>🎨</span>
                  Thème
                </button>
                <button
                  type="button"
                  disabled={!SHOW_AI_FEATURES}
                  onClick={() => {
                    if (!SHOW_AI_FEATURES) return
                    if (leftPanel === 'agent') {
                      setLeftPanel('elements')
                      return
                    }
                    setLeftPanel('agent')
                    setAgentHighlighted(true)
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium shadow-sm transition-colors ${
                    !SHOW_AI_FEATURES
                      ? 'cursor-not-allowed border-slate-200 bg-white text-slate-400'
                      : leftPanel === 'agent'
                        ? 'border-[#2563eb] bg-white text-[#2563eb]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                  title={
                    !SHOW_AI_FEATURES
                      ? 'Bientôt disponible'
                      : leftPanel === 'agent'
                        ? 'Fermer l’agent de formulaire'
                        : 'Ouvrir l’agent de formulaire'
                  }
                  aria-label={!SHOW_AI_FEATURES ? 'Agent IA — bientôt disponible' : 'Agent IA'}
                  aria-pressed={leftPanel === 'agent'}
                >
                  {!SHOW_AI_FEATURES ? <ComingSoonBadge className="py-0" /> : null}
                  <Bot
                    size={13}
                    className={SHOW_AI_FEATURES ? 'text-[#2563eb]' : 'text-slate-400'}
                    aria-hidden
                  />
                  Agent IA
                </button>
              </div>

              {form.backgroundImage && !isCoverPage ? (
              <div
                className="absolute inset-y-0 right-0 hidden w-1/2 bg-cover bg-center md:block"
                style={{ backgroundImage: `url(${form.backgroundImage})` }}
                aria-hidden="true"
              />
              ) : null}

            <div
                ref={canvasScrollRef}
                className={`af-scroll-stable absolute inset-0 z-10 overflow-x-hidden overflow-y-auto ${
                  form.backgroundImage && !isCoverPage ? 'md:right-1/2 md:left-0 md:w-auto' : ''
              }`}
              style={{
                  backgroundColor:
                    form.backgroundImage && !isCoverPage ? theme.canvasBg : undefined,
                }}
                onDragOver={
                  isEndingPage
                    ? (event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        event.dataTransfer.dropEffect = 'copy'
                      }
                    : undefined
                }
                onDragEnter={
                  isEndingPage
                    ? (event) => {
                        event.preventDefault()
                        event.stopPropagation()
                      }
                    : undefined
                }
                onDrop={
                  isEndingPage
                    ? (event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        const elementType = (
                          event.dataTransfer.getData('text/plain') ||
                          event.dataTransfer.getData(ENDING_ELEMENT_MIME)
                        ).trim()
                        if (!elementType || elementType.startsWith('block:')) return
                        const endingElement = ENDING_ELEMENT_CATALOG.find(
                          (item) => item.id === elementType,
                        )
                        if (endingElement) handleAddEndingElement(endingElement)
                      }
                    : undefined
                }
              >
                <div
                  className={
                    isCoverPage &&
                    activePage?.customCoverLayout &&
                    activePage.customCoverLayout !== 'centered'
                      ? // Split / plein écran : remplir tout le cadre (comme l’aperçu)
                        'relative flex h-full min-h-0 w-full items-stretch'
                      : isCoverPage
                        ? 'relative flex min-h-full w-full items-start justify-center px-8 pb-10 pt-10'
                        : 'relative flex min-h-full w-full items-start justify-center px-8 pb-10 pt-16'
                  }
                >
                {form.progressBar?.enabled && !isCoverPage ? (
                  <div className="pointer-events-auto absolute top-0 right-0 left-0 z-20 px-4 pt-3">
                    <div className="mx-auto max-w-2xl">
                      <FormProgressBarView
                        config={form.progressBar}
                        currentStepId={activePage?.progressStepId}
                        editable
                        onEdit={() => {
                          setProgressSettingsOpen(true)
                          setEndingSettingsBlockId(null)
                          setSettingsOpen(false)
                          setSelectedFieldId(null)
                        }}
                      />
              </div>
                  </div>
                ) : null}
                {activePage?.type === 'ending' ? (
                  <EndingCanvas
                    page={activePage}
                    endingConfig={endingConfig}
                    theme={theme}
                    questions={questions}
                    pages={form.pages}
                    calculations={form.calculations}
                    settingsBlockId={endingSettingsBlockId}
                    onChangePage={(patch) => {
                      updatePage(activePage.id, patch)
                      scheduleCoverPersist()
                    }}
                    onChangeConfig={(next) => {
                      handleEndingConfigChange(next)
                      if (
                        endingSettingsBlockId &&
                        endingSettingsBlockId !== ENDING_MAIN_BLOCK_ID &&
                        !(next.blocks ?? []).some((block) => block.id === endingSettingsBlockId)
                      ) {
                        setEndingSettingsBlockId(null)
                      }
                    }}
                    onOpenSettings={(blockId) => {
                      setEndingSettingsBlockId(blockId)
                      setSettingsOpen(false)
                      setSelectedFieldId(null)
                      setFormContentBlockId(null)
                      setFormContentSettingsBlockId(null)
                      setProgressSettingsOpen(false)
                    }}
                    onCloseSettings={() => setEndingSettingsBlockId(null)}
                    onAddBlock={(elementType) => {
                      const endingElement = ENDING_ELEMENT_CATALOG.find(
                        (item) => item.id === elementType,
                      )
                      if (endingElement) handleAddEndingElement(endingElement)
                    }}
                  />
            ) : activePage?.type === 'scheduling' ? (
              <div
                className={`flex w-full flex-col items-center gap-6 ${
                  isNativeSchedulingPage ? 'max-w-[920px]' : 'max-w-xl'
                }`}
              >
              <SchedulingEditorView
                    meta={schedulingMeta}
                    fieldConnected={schedulingMeta.linked}
                    organizerLabel={nativeOrganizerLabel}
                    onTimezoneChange={(value) => patchSchedulingMeta({ timezone: value })}
                    onOpenSettings={() => {
                      if (schedulingMeta.provider !== 'native') {
                        setSchedulingSettingsOpen(true)
                      }
                    }}
                    nativeViewMode={nativeSchedulingTab}
                    nativeBookingFields={nativeBookingFields}
                    nativeSelectedFieldId={selectedFieldId}
                    onNativeSelectField={(fieldId) => {
                      setSelectedFieldId(fieldId)
                      setFormContentBlockId(null)
                      setFormContentSettingsBlockId(null)
                      setEndingSettingsBlockId(null)
                      setReviewSettingsPart(null)
                      setSettingsOpen(false)
                    }}
                    onNativeOpenFieldSettings={(fieldId) => {
                      setSelectedFieldId(fieldId)
                      setFormContentBlockId(null)
                      setFormContentSettingsBlockId(null)
                      setEndingSettingsBlockId(null)
                      setReviewSettingsPart(null)
                      setProgressSettingsOpen(false)
                      setSettingsOpen(true)
                    }}
                    onNativeDuplicateField={(fieldId) => {
                      const question = form.pages
                        .flatMap((page) => page.questions)
                        .find((item) => item.id_question === fieldId)
                      if (!question || !activePage) return
                      void (async () => {
                        try {
                          const created = await addCatalogElement(
                            {
                              label: `${question.texte_question} (copie)`,
                              fieldType: question.fieldType ?? 'TEXT',
                              required: Boolean(question.required),
                              options: question.options,
                              placeholder: question.placeholder ?? null,
                              uiComponent: question.uiComponent ?? null,
                              settings: question.settings ?? null,
                            },
                            activePage.id,
                          )
                          setSelectedFieldId(created.id_question)
                          setNativeSchedulingTab('booking')
                          await persistPages().catch(() => undefined)
                        } catch {
                          // error via context
                        }
                      })()
                    }}
                    onNativeDeleteField={(fieldId) => {
                      void (async () => {
                        try {
                          await deleteField(fieldId)
                          if (selectedFieldId === fieldId) {
                            setSelectedFieldId(null)
                            setSettingsOpen(false)
                          }
                          await persistPages().catch(() => undefined)
                        } catch {
                          // error via context
                        }
                      })()
                    }}
                    onNativeChangeFieldCatalog={(fieldId, element) => {
                      void handleChangeFieldCatalog(fieldId, element)
                    }}
                    onNativeUpdateFieldLabel={(fieldId, label) => {
                      const question = form.pages
                        .flatMap((page) => page.questions)
                        .find((item) => item.id_question === fieldId)
                      if (!question) return
                      void updateField(fieldId, {
                        label,
                        settings: {
                          ...(question.settings ?? {}),
                          caption: label,
                        },
                      }).catch(() => undefined)
                    }}
                    onNativeEnterBooking={() => setNativeSchedulingTab('booking')}
                    onNativeEnterEvent={() => setNativeSchedulingTab('event')}
                    onCalendlyInsertCatalog={(element) => {
                      void handleInsertElement(element)
                    }}
              />
              {schedulingMeta.provider !== 'native' ? (
                <div className="w-full max-w-lg">
                  <FormFieldsEditor
                    readOnly={false}
                    emptyHint="Faites glisser les questions depuis la gauche pour les ajouter sous Calendly"
                    textColor={theme.textColor}
                    mutedColor={theme.mutedColor}
                    inputBg={theme.inputBg}
                    inputBorder={theme.inputBorder}
                    accentColor={theme.buttonBg}
                    theme={theme}
                    questionsOverride={(activePage.questions ?? []).filter(
                      (question) => !isSchedulingSlotField(question),
                    )}
                    contentBlocks={normalizeContentBlocks(activePage.contentBlocks)}
                    canvasOrder={normalizeCanvasOrder(
                      activePage.canvasOrder,
                      activePage.contentBlocks ?? [],
                      (activePage.questions ?? [])
                        .filter((question) => !isSchedulingSlotField(question))
                        .map((q) => q.id_question),
                    )}
                    selectedContentBlockId={formContentBlockId}
                    onSelectContentBlock={(blockId) => {
                      setFormContentBlockId(blockId)
                      setFormContentSettingsBlockId(null)
                      setSelectedFieldId(null)
                      setSettingsOpen(false)
                      setEndingSettingsBlockId(null)
                    }}
                    onOpenContentBlockSettings={(blockId) => {
                      setFormContentBlockId(blockId)
                      setFormContentSettingsBlockId(blockId)
                      setSelectedFieldId(null)
                      setSettingsOpen(false)
                      setEndingSettingsBlockId(null)
                      setProgressSettingsOpen(false)
                    }}
                    onUpdateContentBlock={updateFormContentBlock}
                    onDeleteContentBlock={deleteFormContentBlock}
                    onReorderCanvas={(nextOrder) => {
                      updatePage(activePage.id, { canvasOrder: nextOrder })
                      scheduleCoverPersist()
                    }}
                    selectedFieldId={selectedFieldId}
                    onSelectField={(id) => {
                      setSelectedFieldId(id)
                      setFormContentBlockId(null)
                      setFormContentSettingsBlockId(null)
                      setSettingsOpen(false)
                    }}
                    onOpenSettings={(id) => {
                      setSelectedFieldId(id)
                      setFormContentBlockId(null)
                      setFormContentSettingsBlockId(null)
                      setSettingsOpen((open) => (selectedFieldId === id ? !open : true))
                    }}
                    settingsOpen={settingsOpen && selectedFieldId != null}
                    onInsertCatalogAt={async (elementId, atIndex) => {
                      const element = ELEMENT_CATALOG.find((item) => item.id === elementId)
                      if (element) await handleInsertElement(element, atIndex)
                    }}
                    onChangeFieldCatalog={handleChangeFieldCatalog}
                  />
                </div>
              ) : null}
              </div>
            ) : activePage?.type === 'cover' ? (
                  <CoverCanvas
                    page={activePage}
                    theme={theme}
                    questions={questions}
                    calculations={form.calculations ?? []}
                    onTitleChange={(title) => {
                      updatePage(activePage.id, { title })
                    }}
                    onTitleBlur={() => {
                      void persistPages().catch(() => undefined)
                    }}
                    onDescriptionChange={(description) =>
                      updatePage(activePage.id, { description })
                    }
                    onDescriptionBlur={() => {
                      const raw = activePage.description ?? ''
                      const normalized =
                        raw.trim() === '' ||
                        raw.trim() === 'Description (optionnel)' ||
                        raw.trim() === 'Description (optional)'
                          ? null
                          : raw.trim()
                      if (activePage.id === primaryCoverId) {
                        void updateDescription(normalized).catch(() => undefined)
                      } else {
                        void persistPages().catch(() => undefined)
                      }
                    }}
                  />
                ) : isReviewPage && activePage ? (
                  <ReviewCanvas
                    contentBlocks={normalizeContentBlocks(activePage.contentBlocks)}
                    rows={reviewRows}
                    config={reviewConfig}
                    theme={theme}
                    questions={questions}
                    pages={form.pages}
                    calculations={form.calculations}
                    selected={
                      reviewSelected ??
                      (formContentBlockId
                        ? { kind: 'block', id: formContentBlockId }
                        : null)
                    }
                    settingsSelection={
                      reviewSettingsPart === 'summary'
                        ? { kind: 'summary' }
                        : reviewSettingsPart === 'button'
                          ? { kind: 'button' }
                          : formContentSettingsBlockId
                            ? { kind: 'block', id: formContentSettingsBlockId }
                            : null
                    }
                    onSelect={(selection) => {
                      setReviewSelected(selection)
                      setSelectedFieldId(null)
                      setSettingsOpen(false)
                      setEndingSettingsBlockId(null)
                      setProgressSettingsOpen(false)
                      if (selection?.kind === 'block') {
                        setFormContentBlockId(selection.id)
                        setFormContentSettingsBlockId(selection.id)
                        setReviewSettingsPart(null)
                      } else if (selection?.kind === 'summary') {
                        setFormContentBlockId(null)
                        setFormContentSettingsBlockId(null)
                        setReviewSettingsPart('summary')
                      } else if (selection?.kind === 'button') {
                        setFormContentBlockId(null)
                        setFormContentSettingsBlockId(null)
                        setReviewSettingsPart('button')
                      } else {
                        setFormContentBlockId(null)
                        setFormContentSettingsBlockId(null)
                        setReviewSettingsPart(null)
                      }
                    }}
                    onOpenSettings={(selection) => {
                      setReviewSelected(selection)
                      if (selection.kind === 'summary') {
                        setReviewSettingsPart('summary')
                        setFormContentBlockId(null)
                        setFormContentSettingsBlockId(null)
                      } else if (selection.kind === 'button') {
                        setReviewSettingsPart('button')
                        setFormContentBlockId(null)
                        setFormContentSettingsBlockId(null)
                      } else {
                        setReviewSettingsPart(null)
                        setFormContentBlockId(selection.id)
                        setFormContentSettingsBlockId(selection.id)
                      }
                      setSelectedFieldId(null)
                      setSettingsOpen(false)
                      setEndingSettingsBlockId(null)
                      setProgressSettingsOpen(false)
                    }}
                    onUpdateBlock={updateFormContentBlock}
                    onDuplicateBlock={(blockId) => {
                      const source = normalizeContentBlocks(activePage.contentBlocks).find(
                        (block) => block.id === blockId,
                      )
                      if (!source) return
                      const copy = createEndingBlock(source.type, {
                        label: source.label,
                        text: source.text,
                        description: source.description,
                        url: source.url,
                        alignment: source.alignment,
                        level: source.level,
                        src: source.src,
                        alt: source.alt,
                        html: source.html,
                        css: source.css,
                        allowScripts: source.allowScripts,
                        renderInIframe: source.renderInIframe,
                        buttonText: source.buttonText,
                        buttonColor: source.buttonColor,
                        openInNewTab: source.openInNewTab,
                        borderStyle: source.borderStyle,
                        alertType: source.alertType,
                        halfWidth: source.halfWidth,
                        maxHeight: source.maxHeight,
                        socialLinks: source.socialLinks,
                        iconStyle: source.iconStyle,
                      })
                      const blocks = normalizeContentBlocks(activePage.contentBlocks)
                      const index = blocks.findIndex((block) => block.id === blockId)
                      const next = [...blocks]
                      next.splice(index < 0 ? next.length : index + 1, 0, copy)
                      updatePage(activePage.id, { contentBlocks: next })
                      setFormContentBlockId(copy.id)
                      setReviewSelected({ kind: 'block', id: copy.id })
                      scheduleCoverPersist()
                    }}
                    onDeleteBlock={(blockId) => {
                      deleteFormContentBlock(blockId)
                      if (formContentBlockId === blockId) setFormContentBlockId(null)
                      if (formContentSettingsBlockId === blockId) {
                        setFormContentSettingsBlockId(null)
                      }
                      if (reviewSelected?.kind === 'block' && reviewSelected.id === blockId) {
                        setReviewSelected(null)
                      }
                    }}
                  />
                ) : isLoginPage && activePage ? (
                  <LoginCanvas
                    config={loginConfig}
                    theme={theme}
                    editorMode
                    onTitleChange={(title) => {
                      updatePage(activePage.id, {
                        loginConfig: { ...loginConfig, title },
                      })
                    }}
                    onDescriptionChange={(description) => {
                      updatePage(activePage.id, {
                        loginConfig: { ...loginConfig, description },
                      })
                    }}
                    onTitleBlur={() => {
                      void persistPages().catch(() => undefined)
                    }}
                    onDescriptionBlur={() => {
                      const raw = loginConfig.description ?? ''
                      const normalized = isPlaceholderLoginDescription(raw) ? '' : raw.trim()
                      if (normalized !== loginConfig.description) {
                        updatePage(activePage.id, {
                          loginConfig: { ...loginConfig, description: normalized },
                        })
                      }
                      void persistPages().catch(() => undefined)
                    }}
                  />
                ) : isPaymentPage && activePage ? (
                  <PaymentCanvas
                    config={paymentConfig}
                    theme={theme}
                    editorMode
                    stripeConnected={stripeConnected}
                    onConnectStripe={() => {
                      void handleConnectStripe()
                    }}
                  />
                ) : showsCentralFields ? (
                  <div className="w-full max-w-lg text-left">
                    {activePage?.type !== 'form' &&
                      (() => {
                        const hint = activePage ? secondaryPageHint(activePage.type) : null
                        return hint ? (
                          <div
                            className="mb-5 rounded-xl border px-4 py-3 text-center"
                            style={{
                              borderColor: theme.inputBorder,
                              backgroundColor: theme.inputBg,
                            }}
                          >
                            <p
                              className="text-xs font-semibold uppercase tracking-wide"
                              style={{ color: theme.mutedColor }}
                            >
                              {hint.title}
                            </p>
                            <p className="mt-1 text-sm" style={{ color: theme.textColor }}>
                              {hint.body}
                            </p>
                          </div>
                        ) : null
                      })()}
                    <FormFieldsEditor
                      readOnly={activePage?.type !== 'form'}
                      emptyHint={
                        activePage?.type === 'form'
                          ? 'Faites glisser les questions depuis la gauche pour créer votre formulaire'
                          : 'Aucun champ à prévisualiser — ajoutez des questions sur la page Formulaire.'
                      }
                      textColor={theme.textColor}
                      mutedColor={theme.mutedColor}
                      inputBg={theme.inputBg}
                      inputBorder={theme.inputBorder}
                      accentColor={theme.buttonBg}
                      theme={theme}
                      contentBlocks={normalizeContentBlocks(activePage?.contentBlocks)}
                      canvasOrder={normalizeCanvasOrder(
                        activePage?.canvasOrder,
                        activePage?.contentBlocks ?? [],
                        (activePage?.questions ?? []).map((q) => q.id_question),
                      )}
                      selectedContentBlockId={formContentBlockId}
                      onSelectContentBlock={(blockId) => {
                        setFormContentBlockId(blockId)
                        setFormContentSettingsBlockId(null)
                        setSelectedFieldId(null)
                        setSettingsOpen(false)
                        setEndingSettingsBlockId(null)
                      }}
                      onOpenContentBlockSettings={(blockId) => {
                        setFormContentBlockId(blockId)
                        setFormContentSettingsBlockId(blockId)
                        setSelectedFieldId(null)
                        setSettingsOpen(false)
                        setEndingSettingsBlockId(null)
                        setProgressSettingsOpen(false)
                      }}
                      onUpdateContentBlock={updateFormContentBlock}
                      onDeleteContentBlock={deleteFormContentBlock}
                      onReorderCanvas={(nextOrder) => {
                        if (!activePage) return
                        updatePage(activePage.id, { canvasOrder: nextOrder })
                        scheduleCoverPersist()
                      }}
                      selectedFieldId={selectedFieldId}
                      onSelectField={(id) => {
                        setSelectedFieldId(id)
                        setFormContentBlockId(null)
                        setFormContentSettingsBlockId(null)
                        setSettingsOpen(false)
                      }}
                      onOpenSettings={(id) => {
                        setSelectedFieldId(id)
                        setFormContentBlockId(null)
                        setFormContentSettingsBlockId(null)
                        setSettingsOpen((open) => (selectedFieldId === id ? !open : true))
                      }}
                      settingsOpen={settingsOpen && selectedFieldId != null}
                      onInsertCatalogAt={async (elementId, atIndex) => {
                        const element = ELEMENT_CATALOG.find((item) => item.id === elementId)
                        if (element) await handleInsertElement(element, atIndex)
                      }}
                      onChangeFieldCatalog={handleChangeFieldCatalog}
                    />
              </div>
            ) : (
              <div className="w-full max-w-lg text-left">
                <input
                  value={activePage?.title ?? ''}
                  onChange={(event) =>
                    activePage && updatePage(activePage.id, { title: event.target.value })
                  }
                  className="mb-6 w-full bg-transparent text-center text-2xl font-semibold outline-none"
                  style={{ color: theme.textColor }}
                />
                    <p className="text-center text-sm" style={{ color: theme.mutedColor }}>
                      Page « {activePage?.type} » — contenu spécifique à venir.
                    </p>
                  </div>
                )}
              </div>
              </div>
            </div>
            </div>
          </div>

          {/* overflow-visible : le menu « Ajouter une page » s’ouvre vers le haut */}
          <div className="relative z-30 flex shrink-0 items-center justify-between border-t border-slate-200 bg-white px-4 py-3">
            <div className="relative shrink-0" ref={pageMenuRef}>
              <button
                type="button"
                onClick={() => setShowPageMenu((value) => !value)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                aria-expanded={showPageMenu}
                aria-haspopup="menu"
              >
                + Ajouter une page
              </button>
              {showPageMenu && (
                <PageTypeMenu
                  onSelect={handleSelectPageType}
                  onClose={() => setShowPageMenu(false)}
                  anchorRef={pageMenuRef}
                />
              )}
            </div>

            <div className="min-w-0 flex-1 px-3">
              <PageTabsBar
                pages={form.pages}
                activePageId={activePageId}
                onSelect={setActivePageId}
                onReorder={(from, to) => void reorderPages(from, to)}
                onSetAsFirst={(pageId) => void setPageAsFirst(pageId)}
                onRename={(pageId, title) => void renamePage(pageId, title)}
                onDuplicate={(pageId) => void duplicatePage(pageId)}
                onDelete={(pageId) => void deletePage(pageId)}
                onCopy={(pageId) => {
                  void copyPage(pageId)
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowLogic(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <GitFork size={16} strokeWidth={2} aria-hidden />
              Logic
            </button>
          </div>
        </section>

        {isReviewPage && activePage && reviewSettingsPart ? (
          <ReviewSettingsPanel
            page={activePage}
            part={reviewSettingsPart}
            formQuestions={formQuestionsForReview}
            pages={form.pages}
            onChange={(patch) => {
              updatePage(activePage.id, patch)
              scheduleCoverPersist()
            }}
            onClose={() => setReviewSettingsPart(null)}
          />
        ) : null}

        {settingsOpen && selectedQuestion && !formContentBlockId ? (
          <FieldSettingsSidebar
            question={selectedQuestion}
            isSaving={isSaving}
            workspaceId={formWorkspaceId}
            currentFormId={formId}
            onClose={() => setSettingsOpen(false)}
            onUpdate={async (fieldId, payload) => {
              await updateField(fieldId, payload)
            }}
            onDuplicate={async (question) => {
              const created = await addField({
                label: `${question.texte_question} (copie)`,
                fieldType: question.fieldType ?? 'TEXT',
                required: Boolean(question.required),
                options: question.options,
                placeholder: question.placeholder ?? null,
                uiComponent: question.uiComponent ?? null,
                settings: question.settings ?? null,
              })
              setSelectedFieldId(created.id_question)
            }}
            onCopy={
              canMoveCopyFromCurrentPage()
                ? (question) => {
                    void copyFieldElement(question)
                  }
                : undefined
            }
            onMove={
              canMoveCopyFromCurrentPage() &&
              activePage &&
              moveDestinationPages(activePage.id, 'field').length > 0
                ? (question) => {
                    setMoveElementTarget({
                      kind: 'field',
                      fieldId: question.id_question,
                      fromPageId: activePage.id,
                    })
                  }
                : undefined
            }
            onDelete={async (fieldId) => {
              await deleteField(fieldId)
              setSelectedFieldId(null)
              setSettingsOpen(false)
            }}
            onChangeType={async (fieldId, catalogId) => {
              const element = ELEMENT_CATALOG.find(
                (item) => item.id === catalogId && !item.stub,
              )
              if (element) await handleChangeFieldCatalog(fieldId, element)
            }}
          />
        ) : null}

        {isEndingPage && endingSettingsBlockId ? (
          <EndingBlockSettingsPanel
            title={
              endingSettingsBlockId === ENDING_MAIN_BLOCK_ID
                ? 'Merci'
                : endingConfig.blocks?.find((block) => block.id === endingSettingsBlockId)?.label ||
                  endingConfig.blocks?.find((block) => block.id === endingSettingsBlockId)?.type ||
                  'Élément'
            }
            endingConfig={endingConfig}
            settingsBlockId={endingSettingsBlockId}
            questions={questions}
            pages={form.pages.map((page) => ({
              id: page.id,
              type: page.type,
              title: page.title,
            }))}
            onChangeConfig={handleEndingConfigChange}
            onUpdateBlock={updateSecondaryBlock}
            onSelectBlock={(blockId) => setEndingSettingsBlockId(blockId)}
            onClose={() => setEndingSettingsBlockId(null)}
            onDuplicateBlock={(blockId) => {
              const config = normalizeEndingConfig(endingConfig)
              const source = (config.blocks ?? []).find((block) => block.id === blockId)
              if (!source || isThanksBlock(source)) return
              const copy = cloneContentBlock(source)
              const blocks = [...(config.blocks ?? [])]
              const index = blocks.findIndex((block) => block.id === blockId)
              blocks.splice(index < 0 ? blocks.length : index + 1, 0, copy)
              handleEndingConfigChange({ ...config, blocks })
              setEndingSettingsBlockId(copy.id)
            }}
            onCopyBlock={
              canMoveCopyFromCurrentPage()
                ? (blockId) => {
                    void copyContentBlockElement(blockId)
                  }
                : undefined
            }
            onMoveBlock={
              canMoveCopyFromCurrentPage() &&
              activePage &&
              moveDestinationPages(activePage.id, 'block').length > 0
                ? (blockId) => {
                    setMoveElementTarget({
                      kind: 'block',
                      blockId,
                      fromPageId: activePage.id,
                    })
                  }
                : undefined
            }
            onDeleteBlock={(blockId) => {
              const config = normalizeEndingConfig(endingConfig)
              handleEndingConfigChange({
                ...config,
                blocks: (config.blocks ?? []).filter((block) => block.id !== blockId),
              })
              if (endingSettingsBlockId === blockId) setEndingSettingsBlockId(null)
            }}
          />
        ) : null}

        {!isEndingPage && formContentSettingsBlockId && activePage ? (
          <EndingBlockSettingsPanel
            title={
              normalizeContentBlocks(activePage.contentBlocks).find(
                (block) => block.id === formContentSettingsBlockId,
              )?.label ||
              normalizeContentBlocks(activePage.contentBlocks).find(
                (block) => block.id === formContentSettingsBlockId,
              )?.type ||
              'Élément'
            }
            endingConfig={normalizeEndingConfig({
              type: 'page',
              confetti: false,
              hideMainBlock: true,
              blocks: normalizeContentBlocks(activePage.contentBlocks),
            })}
            settingsBlockId={formContentSettingsBlockId}
            questions={questions}
            pages={form.pages.map((page) => ({
              id: page.id,
              type: page.type,
              title: page.title,
            }))}
            onChangeConfig={() => undefined}
            onUpdateBlock={updateFormContentBlock}
            onSelectBlock={(blockId) => {
              setFormContentBlockId(blockId)
              setFormContentSettingsBlockId(blockId)
            }}
            onClose={() => setFormContentSettingsBlockId(null)}
            onDuplicateBlock={(blockId) => {
              const source = normalizeContentBlocks(activePage.contentBlocks).find(
                (block) => block.id === blockId,
              )
              if (!source) return
              const copy = createEndingBlock(source.type, {
                label: source.label,
                text: source.text,
                description: source.description,
                url: source.url,
                alignment: source.alignment,
                level: source.level,
                src: source.src,
                alt: source.alt,
                html: source.html,
                css: source.css,
                allowScripts: source.allowScripts,
                renderInIframe: source.renderInIframe,
                buttonText: source.buttonText,
                buttonColor: source.buttonColor,
                openInNewTab: source.openInNewTab,
                borderStyle: source.borderStyle,
                alertType: source.alertType,
                halfWidth: source.halfWidth,
                maxHeight: source.maxHeight,
                socialLinks: source.socialLinks,
                iconStyle: source.iconStyle,
              })
              const blocks = normalizeContentBlocks(activePage.contentBlocks)
              const index = blocks.findIndex((block) => block.id === blockId)
              const next = [...blocks]
              next.splice(index < 0 ? next.length : index + 1, 0, copy)
              const canvasOrder = normalizeCanvasOrder(
                activePage.canvasOrder,
                activePage.contentBlocks ?? [],
                activePage.questions.map((q) => q.id_question),
              )
              const orderIndex = canvasOrder.findIndex(
                (item) => item.kind === 'block' && item.id === blockId,
              )
              const nextOrder = [...canvasOrder]
              nextOrder.splice(
                orderIndex < 0 ? nextOrder.length : orderIndex + 1,
                0,
                { kind: 'block', id: copy.id },
              )
              updatePage(activePage.id, { contentBlocks: next, canvasOrder: nextOrder })
              setFormContentBlockId(copy.id)
              setFormContentSettingsBlockId(copy.id)
              scheduleCoverPersist()
            }}
            onCopyBlock={
              canMoveCopyFromCurrentPage()
                ? (blockId) => {
                    void copyContentBlockElement(blockId)
                  }
                : undefined
            }
            onMoveBlock={
              canMoveCopyFromCurrentPage() &&
              moveDestinationPages(activePage.id, 'block').length > 0
                ? (blockId) => {
                    setMoveElementTarget({
                      kind: 'block',
                      blockId,
                      fromPageId: activePage.id,
                    })
                  }
                : undefined
            }
            onDeleteBlock={(blockId) => {
              deleteFormContentBlock(blockId)
            }}
          />
        ) : null}

        {isNativeSchedulingPage && nativeSettingsOpen ? (
          <SchedulingSettingsModal
            open={nativeSettingsOpen}
            initialTab={nativeSettingsTab}
            meta={schedulingMeta}
            userEmail={user?.email || mockUser.email}
            onClose={() => setNativeSettingsOpen(false)}
            onChange={(patch) => patchSchedulingMeta(patch)}
          />
        ) : null}

        {isSchedulingPage && schedulingSettingsOpen && activePage && schedulingMeta.provider !== 'native' ? (
            <SchedulingSettingsPanel
              meta={schedulingMeta}
              fieldConnected={schedulingMeta.linked}
              events={calendlyEvents}
              onChange={(patch) => patchSchedulingMeta(patch)}
              onConnectCalendly={() => {
                void handleConnectCalendly()
              }}
              onRefreshEvents={() => {
                void handleRefreshCalendlyEvents()
              }}
              onSelectEvent={handleSelectCalendlyEvent}
              onDisconnect={() => {
                handleDisconnectCalendly()
              }}
              onClose={() => setSchedulingSettingsOpen(false)}
            />
        ) : null}

        {progressSettingsOpen && form.progressBar?.enabled ? (
          <ProgressBarSettingsPanel
            config={form.progressBar}
            currentStepId={activePage?.progressStepId}
            onChangeConfig={(next) => {
              setProgressBar(next)
              scheduleCoverPersist()
            }}
            onChangeCurrentStepId={(stepId) => {
              if (!activePage) return
              updatePage(activePage.id, { progressStepId: stepId })
              scheduleCoverPersist()
            }}
            onDelete={() => {
              setProgressBar(null)
              setProgressSettingsOpen(false)
              scheduleCoverPersist()
            }}
            onClose={() => setProgressSettingsOpen(false)}
          />
        ) : null}
      </div>
      </div>

      {showRename && (
        <RenameModal
          title={form.title}
          onClose={() => setShowRename(false)}
          onSave={(title) => {
            void renameForm(title)
              .then(() => setShowRename(false))
              .catch(() => undefined)
          }}
        />
      )}
      {pendingPageName ? (
        <PageNameModal
          key={pendingPageName}
          type={pendingPageName}
          initialTitle={defaultPageNavLabel(pendingPageName, form.pages)}
          onCancel={() => setPendingPageName(null)}
          onContinue={(title) => commitNamedPage(pendingPageName, title)}
        />
      ) : null}
      {moveElementTarget ? (
        <MoveElementToPageModal
          pages={moveDestinationPages(moveElementTarget.fromPageId, moveElementTarget.kind)}
          fromPageId={moveElementTarget.fromPageId}
          onCancel={() => setMoveElementTarget(null)}
          onConfirm={confirmMoveElement}
        />
      ) : null}
      {schedulerPickerOpen ? (
        <SchedulerPickerModal
          onClose={() => setSchedulerPickerOpen(false)}
          onSelect={(id) => {
            if (id === 'calendly') {
              setSchedulerPickerOpen(false)
              setPendingPageName('scheduling')
              return
            }
            if (id === 'native') {
              setSchedulerPickerOpen(false)
              setNativeSetupOpen(true)
              return
            }
            setSchedulerPickerOpen(false)
            showFieldTypeToast('Disponible dans la version finale')
          }}
        />
      ) : null}
      {calendlyAccountPickerOpen ? (
        <CalendlyAccountPickerModal
          email={calendlyAccountEmail}
          onClose={() => setCalendlyAccountPickerOpen(false)}
          onContinue={() => {
            attachCalendlyToPage()
          }}
          onConnectNew={() => {
            setCalendlyAccountPickerOpen(false)
            void runCalendlyOAuth(true)
          }}
        />
      ) : null}
      {nativeSetupOpen ? (
        <NativeSchedulingSetupFlow
          onClose={() => setNativeSetupOpen(false)}
          onComplete={(result) => {
            void addNativeSchedulingPage(result)
          }}
        />
      ) : null}
      {paymentSetupOpen ? (
        <PaymentSetupFlow
          onClose={() => setPaymentSetupOpen(false)}
          onComplete={(config) => {
            setPaymentSetupOpen(false)
            const label = config.productName.trim() || 'Paiement'
            addPage('payment', { title: label, paymentConfig: config })
            setLeftPanel('elements')
          }}
        />
      ) : null}
      {paymentProductEditOpen && isPaymentPage && activePage ? (
        <PaymentProductModal
          mode="edit"
          paymentType={paymentConfig.paymentType}
          initialConfig={paymentConfig}
          onClose={() => setPaymentProductEditOpen(false)}
          onSubmit={(next) => {
            updatePage(activePage.id, {
              paymentConfig: next,
              title: next.productName.trim() || 'Paiement',
              navLabel: next.productName.trim() || 'Paiement',
            })
            setPaymentProductEditOpen(false)
            scheduleCoverPersist()
            void persistPages().catch(() => undefined)
          }}
        />
      ) : null}
      {showLogic && <LogicModal onClose={() => setShowLogic(false)} />}
      {fieldTypeToast ? (
        <div
          role="status"
          className="pointer-events-none fixed top-6 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-xl"
        >
          <CheckCircle2 size={18} className="text-emerald-500" strokeWidth={2.5} aria-hidden />
          {fieldTypeToast}
        </div>
      ) : null}
      {pageClipboardToast ? (
        <div
          role="status"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-lg bg-slate-900/95 px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          {pageClipboardToast}
        </div>
      ) : null}
    </FormEditorShell>
  )
}
