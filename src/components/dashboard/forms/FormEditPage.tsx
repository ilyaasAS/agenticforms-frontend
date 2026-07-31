import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Lock,
  type LucideIcon,
} from 'lucide-react'
import { FormEditorShell } from './FormEditorShell'
import { FormFieldsEditor } from './FormFieldsEditor'
import { getTheme, pageTypeOptions, type FormPageType, type FormQuestion } from './formData'
import { mockUser } from '../accountData'
import { parseSchedulingMeta, SchedulingEditorView } from './SchedulingEditorView'
import { useFormDocument } from '../../../forms/useFormDocument'
import { LogicModal } from '../../builder/logic/LogicModal'
import { ElementsPanel } from '../../builder/elements/ElementsPanel'
import {
  CATALOG_MIME,
  ELEMENT_CATALOG,
  type CatalogElement,
} from '../../builder/elements/elementCatalog'
import { PageTabsBar } from '../../builder/pages/PageTabsBar'
import { isEditableKeyboardTarget } from '../../builder/pages/pageClipboard'
import { FieldSettingsSidebar } from '../../builder/fields/FieldSettingsSidebar'
import {
  CoverCanvas,
  CoverNameModal,
  CoverSettingsPanel,
  type CoverPagePatch,
} from '../../builder/cover'

/** Chat agent disponible via le switcher gauche (Elements / Agent). */
const AGENT_CHAT_ENABLED = true

const PAGE_TYPE_ICONS: Record<FormPageType, LucideIcon> = {
  form: FileText,
  cover: BookOpen,
  ending: CheckCircle2,
  review: Eye,
  payment: CreditCard,
  login: Lock,
  scheduling: Calendar,
}

type LeftPanelMode = 'elements' | 'agent'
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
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
    </div>
  )
}

function PageTypeMenu({ onSelect, onClose }: { onSelect: (type: FormPageType) => void; onClose: () => void }) {
  return (
    <div className="absolute bottom-14 left-0 z-20 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
      <div className="border-b border-slate-100 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Choisir un type de page
      </div>
      <div className="max-h-80 overflow-y-auto p-1">
        {pageTypeOptions.map((option) => {
          const Icon = PAGE_TYPE_ICONS[option.type]
          return (
            <button
              key={option.type}
              type="button"
              onClick={() => {
                onSelect(option.type)
                onClose()
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-slate-50"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${option.iconBg}`}
                aria-hidden
              >
                <Icon size={18} strokeWidth={2} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">{option.label}</span>
                <span className="block text-xs text-slate-500">{option.description}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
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
        body: 'Aperçu des informations collectées avant le paiement. Les champs restent ceux du formulaire.',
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
  const {
    formId,
    form,
    activePageId,
    setActivePageId,
    renameForm,
    setFormTitle,
    updatePage,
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
  } = useFormDocument()
  const [showRename, setShowRename] = useState(false)
  const [showPageMenu, setShowPageMenu] = useState(false)
  const [showLogic, setShowLogic] = useState(false)
  const [pendingCoverName, setPendingCoverName] = useState(false)
  const [dropActive, setDropActive] = useState(false)
  const [leftPanel, setLeftPanel] = useState<LeftPanelMode>('elements')
  const [selectedFieldId, setSelectedFieldId] = useState<number | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [agentMessage, setAgentMessage] = useState('')
  const [agentBusy, setAgentBusy] = useState(false)
  const [chat, setChat] = useState<AgentChatMessage[]>([])
  const [agentHighlighted, setAgentHighlighted] = useState(false)
  const agentInputRef = useRef<HTMLTextAreaElement>(null)
  const coverPersistTimerRef = useRef<number | null>(null)

  const selectedQuestion =
    questions.find((question) => question.id_question === selectedFieldId) ?? null

  const theme = getTheme(form.themeId)
  const activePage = form.pages.find((page) => page.id === activePageId) ?? form.pages[0]
  const isCoverPage = activePage?.type === 'cover'
  const primaryCoverId = form.pages.find((page) => page.type === 'cover')?.id
  const showsCentralFields =
    activePage?.type === 'form' ||
    activePage?.type === 'review' ||
    activePage?.type === 'payment' ||
    activePage?.type === 'login'

  function scheduleCoverPersist() {
    if (coverPersistTimerRef.current != null) {
      window.clearTimeout(coverPersistTimerRef.current)
    }
    coverPersistTimerRef.current = window.setTimeout(() => {
      coverPersistTimerRef.current = null
      void persistPages().catch(() => undefined)
    }, 450)
  }

  function handleCoverSettingsChange(patch: CoverPagePatch) {
    if (!activePage || activePage.type !== 'cover') return
    updatePage(activePage.id, patch)
    scheduleCoverPersist()
  }

  function handleSelectPageType(type: FormPageType) {
    setShowPageMenu(false)
    if (type === 'cover') {
      setPendingCoverName(true)
      return
    }
    addPage(type)
  }

  useEffect(() => {
    return () => {
      if (coverPersistTimerRef.current != null) {
        window.clearTimeout(coverPersistTimerRef.current)
      }
    }
  }, [])

  async function handleInsertElement(element: CatalogElement) {
    if (element.pageFeature === 'payment') {
      addPage('payment')
      return
    }
    if (element.pageFeature === 'scheduling') {
      addPage('scheduling')
      return
    }
    if (activePage?.type !== 'form' && activePage?.type !== 'review') {
      const formPage = form.pages.find((page) => page.type === 'form')
      if (formPage) setActivePageId(formPage.id)
    }
    try {
      await addCatalogElement({
        label: element.defaultLabel,
        fieldType: element.fieldType,
        required: false,
        options: element.defaultOptions,
        uiComponent: element.id,
        placeholder: element.stub ? `Stub · ${element.label}` : null,
      })
    } catch {
      // error surfaced via context
    }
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
      setLeftPanel('agent')
      setAgentHighlighted(true)
      requestAnimationFrame(() => agentInputRef.current?.focus())
    }
    if (changed) setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'v') return
      if (isEditableKeyboardTarget(event.target)) return
      event.preventDefault()
      void pastePage().catch(() => undefined)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pastePage])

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
      {error && (
        <div className="flex items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={clearError} className="font-medium underline">
            Fermer
          </button>
        </div>
      )}
      {isSaving && (
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-medium text-slate-500">
          Enregistrement…
        </div>
      )}
      <div className="flex h-[calc(100vh-57px)] min-h-[600px]">
        <div className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
          <div className="flex gap-1 border-b border-slate-100 p-2">
            <button
              type="button"
              onClick={() => setLeftPanel('elements')}
              className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold ${
                leftPanel === 'elements'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {isCoverPage ? 'Paramètres' : 'Elements'}
            </button>
            <button
              type="button"
              onClick={() => {
                setLeftPanel('agent')
                setAgentHighlighted(true)
              }}
              className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold ${
                leftPanel === 'agent'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Agent AI
            </button>
          </div>
          {leftPanel === 'elements' ? (
            <div className="min-h-0 flex-1 overflow-hidden">
              {isCoverPage && activePage ? (
                <CoverSettingsPanel
                  page={activePage}
                  questions={questions}
                  calculations={form.calculations}
                  onChange={handleCoverSettingsChange}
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

        <section className="relative flex min-w-0 flex-1 flex-col">
          <div className="absolute left-4 top-4 z-10">
            <button
              type="button"
              className="rounded-lg border border-white/20 bg-white/90 px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm backdrop-blur"
            >
              🎨 Thème
            </button>
          </div>

          <div
            className={`relative flex flex-1 overflow-hidden ${
              dropActive ? 'ring-2 ring-inset ring-[#2563eb]' : ''
            }`}
            style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes(CATALOG_MIME)) {
                event.preventDefault()
                setDropActive(true)
              }
            }}
            onDragLeave={() => setDropActive(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDropActive(false)
              const elementId = event.dataTransfer.getData(CATALOG_MIME)
              const element = ELEMENT_CATALOG.find((item) => item.id === elementId)
              if (element) void handleInsertElement(element)
            }}
          >
            {form.backgroundImage && (
              <div
                className="absolute inset-y-0 right-0 hidden w-1/2 bg-cover bg-center md:block"
                style={{ backgroundImage: `url(${form.backgroundImage})` }}
                aria-hidden="true"
              />
            )}
            <div
              className={`relative z-10 flex flex-1 items-center justify-center overflow-auto ${
                isCoverPage &&
                (activePage?.customCoverLayout === 'split-left' ||
                  activePage?.customCoverLayout === 'split-right')
                  ? 'p-0'
                  : 'p-8'
              } ${form.backgroundImage ? 'md:w-1/2 md:flex-none' : ''}`}
              style={{
                backgroundColor: form.backgroundImage ? theme.canvasBg : undefined,
              }}
            >
            {activePage?.type === 'ending' ? (
              <div className="max-w-md text-center">
                <div
                  className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full text-2xl text-white"
                  style={{ backgroundColor: theme.buttonBg }}
                >
                  ✓
                </div>
                <input
                  value={activePage.title}
                  onChange={(event) => updatePage(activePage.id, { title: event.target.value })}
                  className="w-full bg-transparent text-center text-3xl font-semibold outline-none"
                  style={{ color: theme.textColor }}
                />
                <textarea
                  value={activePage.description ?? ''}
                  onChange={(event) => updatePage(activePage.id, { description: event.target.value })}
                  rows={2}
                  className="mt-3 w-full resize-none bg-transparent text-center text-sm outline-none"
                  style={{ color: theme.mutedColor }}
                />
                <button
                  type="button"
                  className="mt-6 rounded-lg px-4 py-2.5 text-sm font-semibold"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
                >
                  Créer le vôtre avec AgenticForms
                </button>
              </div>
            ) : activePage?.type === 'scheduling' ? (
              <SchedulingEditorView
                meetingTitle={form.title}
                durationLabel={parseSchedulingMeta(activePage.description).durationLabel}
                timezone={parseSchedulingMeta(activePage.description).timezone}
                onTimezoneChange={(value) => {
                  const current = activePage.description ?? ''
                  const durationMatch = current.match(/duration=([^|]+)/)
                  const linkMatch = current.match(/link=([^|]+)/)
                  const locationMatch = current.match(/location=([^|]+)/)
                  const durationLabel =
                    durationMatch?.[1] ?? parseSchedulingMeta(current).durationLabel
                  const parts = [`duration=${durationLabel}`, `tz=${value}`]
                  if (linkMatch?.[1]) parts.push(`link=${linkMatch[1]}`)
                  if (locationMatch?.[1]) parts.push(`location=${locationMatch[1]}`)
                  updatePage(activePage.id, { description: parts.join('|') })
                }}
              />
            ) : activePage?.type === 'cover' ? (
              <CoverCanvas
                page={activePage}
                theme={theme}
                onTitleChange={(title) => {
                  updatePage(activePage.id, { title })
                  if (activePage.id === primaryCoverId) setFormTitle(title)
                }}
                onTitleBlur={() => {
                  if (activePage.id === primaryCoverId) {
                    if (form.title.trim()) {
                      void renameForm(form.title).catch(() => undefined)
                    }
                    return
                  }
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
            ) : showsCentralFields ? (
              <div className="w-full max-w-lg text-left">
                {activePage?.type !== 'form' && (() => {
                  const hint = activePage ? secondaryPageHint(activePage.type) : null
                  return hint ? (
                    <div
                      className="mb-5 rounded-xl border px-4 py-3 text-center"
                      style={{ borderColor: theme.inputBorder, backgroundColor: theme.inputBg }}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: theme.mutedColor }}>
                        {hint.title}
                      </p>
                      <p className="mt-1 text-sm" style={{ color: theme.textColor }}>
                        {hint.body}
                      </p>
                    </div>
                  ) : null
                })()}
                {activePage?.type === 'form' && (
                  <input
                    value={activePage.title}
                    onChange={(event) => updatePage(activePage.id, { title: event.target.value })}
                    className="mb-6 w-full bg-transparent text-center text-2xl font-semibold outline-none"
                    style={{ color: theme.textColor }}
                  />
                )}
                {activePage?.type === 'review' && (
                  <h2
                    className="mb-4 text-center text-xl font-semibold"
                    style={{ color: theme.textColor }}
                  >
                    Vérifiez vos réponses
                  </h2>
                )}
                {activePage?.type === 'payment' && (
                  <h2
                    className="mb-4 text-center text-xl font-semibold"
                    style={{ color: theme.textColor }}
                  >
                    Paiement
                  </h2>
                )}
                {activePage?.type === 'login' && (
                  <h2
                    className="mb-4 text-center text-xl font-semibold"
                    style={{ color: theme.textColor }}
                  >
                    Connexion
                  </h2>
                )}
                <FormFieldsEditor
                  readOnly={activePage?.type !== 'form'}
                  emptyHint={
                    activePage?.type === 'form'
                      ? undefined
                      : 'Aucun champ à prévisualiser — ajoutez des questions sur la page Formulaire.'
                  }
                  textColor={theme.textColor}
                  mutedColor={theme.mutedColor}
                  inputBg={theme.inputBg}
                  inputBorder={theme.inputBorder}
                  selectedFieldId={selectedFieldId}
                  onSelectField={(id) => {
                    setSelectedFieldId(id)
                    if (id != null) setSettingsOpen(true)
                  }}
                  onOpenSettings={(id) => {
                    setSelectedFieldId(id)
                    setSettingsOpen((open) => (selectedFieldId === id ? !open : true))
                  }}
                  settingsOpen={settingsOpen && selectedFieldId != null}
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

          <div className="relative z-20 flex items-center justify-between overflow-visible border-t border-slate-200 bg-white px-4 py-3">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowPageMenu((value) => !value)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                + Ajouter une page
              </button>
              {showPageMenu && (
                <PageTypeMenu
                  onSelect={handleSelectPageType}
                  onClose={() => setShowPageMenu(false)}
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
              className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Logic
            </button>
          </div>
        </section>

        {settingsOpen && selectedQuestion ? (
          <FieldSettingsSidebar
            question={selectedQuestion}
            isSaving={isSaving}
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
            onDelete={async (fieldId) => {
              if (!window.confirm('Supprimer ce champ ?')) return
              await deleteField(fieldId)
              setSelectedFieldId(null)
              setSettingsOpen(false)
            }}
            onChangeType={async (fieldId, fieldType) => {
              await updateField(fieldId, { fieldType })
            }}
          />
        ) : null}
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
      {pendingCoverName ? (
        <CoverNameModal
          onCancel={() => setPendingCoverName(false)}
          onContinue={(title) => {
            setPendingCoverName(false)
            addPage('cover', { title })
            setLeftPanel('elements')
          }}
        />
      ) : null}
      {showLogic && <LogicModal onClose={() => setShowLogic(false)} />}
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
