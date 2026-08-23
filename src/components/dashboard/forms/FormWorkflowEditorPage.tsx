import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  schedulingTriggerIds,
  workflowActions,
  workflowTriggers,
  type WorkflowActionId,
  type WorkflowTriggerId,
} from './formData'
import { useFormEditor } from './FormEditorContext'
import { IntegrationBrandIcon, WorkflowStepIcon } from './integrationIcons'
import { WorkflowEmailModal } from './WorkflowEmailModal'
import { WorkflowApprovalModal } from './WorkflowApprovalModal'
import { WorkflowWebhookModal } from './WorkflowWebhookModal'
import { WorkflowSlackModal } from './WorkflowSlackModal'
import { WorkflowFilterModal } from './WorkflowFilterModal'
import { WorkflowAiModal } from './WorkflowAiModal'
import { WorkflowDelayModal } from './WorkflowDelayModal'
import { WorkflowTeamsModal } from './WorkflowTeamsModal'
import { WorkflowDiscordModal } from './WorkflowDiscordModal'
import { WorkflowSmsModal } from './WorkflowSmsModal'
import {
  AbandonTriggerModal,
  SchedulingTriggerModal,
  type DurationUnit,
} from './WorkflowTriggerConfigModal'

function WorkflowGlyph({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="6" cy="7" r="2.2" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="18" cy="7" r="2.2" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="17" r="2.2" stroke="currentColor" strokeWidth="1.7" />
      <path stroke="currentColor" strokeWidth="1.7" d="M8 7h8M7.5 8.8 10.8 15M16.5 8.8 13.2 15" />
    </svg>
  )
}

function CursorIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M5 3.5 18.5 12l-5.8 1.4L15.8 21 13 22l-3.2-7.4L5 18.5V3.5z" />
    </svg>
  )
}

function CalendarGlyph({ mark }: { mark: 'x' | 'reschedule' | 'clock' }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" stroke="#fff" strokeWidth="1.7" />
      <path stroke="#fff" strokeWidth="1.7" d="M4 9.5h16M8 3.5v3M16 3.5v3" />
      {mark === 'x' ? (
        <path stroke="#fff" strokeWidth="1.7" strokeLinecap="round" d="m9.5 13 5 5M14.5 13l-5 5" />
      ) : null}
      {mark === 'reschedule' ? (
        <path
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinecap="round"
          d="M9 15.5c1.2 1.2 3.2 1.5 4.6.4M15.5 13.5v3h-3"
        />
      ) : null}
      {mark === 'clock' ? (
        <>
          <circle cx="15.5" cy="15.5" r="3.2" stroke="#fff" strokeWidth="1.4" />
          <path stroke="#fff" strokeWidth="1.4" strokeLinecap="round" d="M15.5 14v1.6l1.1.7" />
        </>
      ) : null}
    </svg>
  )
}

function TriggerIcon({ id }: { id: WorkflowTriggerId }) {
  if (id === 'form_submitted') return <WorkflowStepIcon type="form" className="h-8 w-8" />
  if (id === 'event_cancelled') {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-rose-500">
        <CalendarGlyph mark="x" />
      </span>
    )
  }
  if (id === 'event_rescheduled') {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-700">
        <CalendarGlyph mark="reschedule" />
      </span>
    )
  }
  if (id === 'before_event') {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-emerald-500">
        <CalendarGlyph mark="clock" />
      </span>
    )
  }
  return <WorkflowStepIcon type="clock" className="h-8 w-8" />
}

function ActionIcon({ id, size = 'md' }: { id: WorkflowActionId; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'
  const icon = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'

  const tile = (bg: string, content: ReactNode, bordered = false) => (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center rounded-lg ${bg} ${
        bordered ? 'border border-slate-200 bg-white' : ''
      }`}
    >
      {content}
    </span>
  )

  if (id === 'send_email') {
    return tile(
      'bg-violet-100',
      <svg viewBox="0 0 24 24" className={icon} fill="none" aria-hidden="true">
        <rect x="3" y="6" width="18" height="12" rx="2" fill="#8B5CF6" />
        <path d="m5 8 7 5 7-5" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>,
    )
  }
  if (id === 'approval') {
    return tile(
      'bg-emerald-100',
      <svg viewBox="0 0 24 24" className={icon} fill="#10B981" aria-hidden="true">
        <path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm6 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM4.5 18c0-2 1.8-3.5 4.5-3.5.7 0 1.3.1 1.9.3-.2.5-.3 1-.3 1.5V18H4.5zm7.2 0v-.7c0-1.6 1.3-2.8 3.3-2.8 2.2 0 4 1.4 4 3.2V18h-7.3z" />
      </svg>,
    )
  }
  if (id === 'webhook') {
    return tile(
      '',
      <svg viewBox="0 0 24 24" className={icon} fill="none" aria-hidden="true">
        <circle cx="12" cy="6.5" r="2.2" fill="#F43F5E" />
        <circle cx="6.5" cy="16.5" r="2.2" fill="#94A3B8" />
        <circle cx="17.5" cy="16.5" r="2.2" fill="#94A3B8" />
        <path d="M12 8.7v3.4M12 12.1 8.4 15M12 12.1l3.6 2.9" stroke="#94A3B8" strokeWidth="1.6" />
      </svg>,
      true,
    )
  }
  if (id === 'slack') {
    return tile('', <IntegrationBrandIcon id="slack" className={icon} />, true)
  }
  if (id === 'filter') {
    return tile(
      'bg-teal-50',
      <svg viewBox="0 0 24 24" className={icon} fill="#0D9488" aria-hidden="true">
        <path d="M5 6h14l-5 6.2V18l-4-2v-3.8L5 6z" />
      </svg>,
    )
  }
  if (id === 'branch') {
    return tile(
      'bg-emerald-100',
      <svg viewBox="0 0 24 24" className={icon} fill="none" aria-hidden="true">
        <circle cx="7" cy="7" r="2.2" stroke="#059669" strokeWidth="1.8" />
        <circle cx="17" cy="7" r="2.2" stroke="#059669" strokeWidth="1.8" />
        <circle cx="12" cy="17" r="2.2" stroke="#059669" strokeWidth="1.8" />
        <path stroke="#059669" strokeWidth="1.8" d="M9 7h6M8 8.8 10.8 15M16 8.8 13.2 15" />
      </svg>,
    )
  }
  if (id === 'ai') {
    return tile(
      'bg-violet-100 border border-violet-200',
      <svg viewBox="0 0 24 24" className={icon} fill="#7C3AED" aria-hidden="true">
        <path d="M12 3.2 13.2 8H18l-3.8 2.8L15.6 16 12 13.4 8.4 16l1.4-5.2L6 8h4.8L12 3.2z" />
        <path d="M6.2 14.2 6.7 16H8.5l-1.4 1 .5 1.8-1.4-1-1.4 1 .5-1.8-1.4-1h1.8l.5-1.8z" />
        <path d="M17.5 13.5 17.8 14.8H19l-.9.7.3 1.2-.9-.7-.9.7.3-1.2-.9-.7h1.2l.3-1.3z" />
      </svg>,
    )
  }
  if (id === 'delay') {
    return tile(
      'bg-orange-50 border border-orange-200',
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-orange-500">
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7" stroke="#fff" strokeWidth="1.8" />
          <path stroke="#fff" strokeWidth="1.8" strokeLinecap="round" d="M12 8.5V12l2.2 1.5" />
        </svg>
      </span>,
    )
  }
  if (id === 'teams') {
    return tile('', <IntegrationBrandIcon id="teams" className={icon} />, true)
  }
  if (id === 'discord') {
    return tile('', <IntegrationBrandIcon id="discord" className={icon} />, true)
  }
  return tile('', <IntegrationBrandIcon id="twilio" className={icon} />, true)
}

function LogicEditIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        d="M5 8h8M17 8h2M11 16h8M5 16h2"
      />
      <circle cx="15" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="9" cy="16" r="2.2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function TrashGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 7h14M10 7V5h4v2M8 7l.8 12h6.4L16 7"
      />
    </svg>
  )
}

function createBranchPathId() {
  return `path-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function BranchActionNode({
  selected,
  paths,
  pathActions,
  onSelect,
  onEditPath,
  onAddPath,
  onDelete,
  onConnectPath,
  onOpenPathAction,
}: {
  selected: boolean
  paths: string[]
  pathActions: Record<string, WorkflowActionId>
  onSelect: () => void
  onEditPath: (pathId: string) => void
  onAddPath: () => void
  onDelete: () => void
  onConnectPath: (pathId: string, anchor: HTMLElement) => void
  onOpenPathAction: (actionId: WorkflowActionId) => void
}) {
  return (
    <div className="relative" onClick={(event) => event.stopPropagation()}>
      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect()
          }
        }}
        className={`min-w-[320px] rounded-xl border-2 bg-white shadow-sm transition ${
          selected ? 'border-[#60a5fa] shadow-[0_0_0_3px_rgba(96,165,250,0.25)]' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-3.5 py-2.5">
          <ActionIcon id="branch" size="sm" />
          <span className="text-sm font-semibold text-slate-900">Bifurquer</span>
        </div>

        <div className="flex items-stretch gap-2 px-3 py-3">
          {paths.map((pathId) => {
            const nested = pathActions[pathId]
            const nestedAction = nested
              ? workflowActions.find((item) => item.id === nested)
              : null
            return (
              <div key={pathId} className="flex min-w-[96px] flex-1 flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    onSelect()
                    onEditPath(pathId)
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#93c5fd] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2563eb] hover:bg-blue-50"
                >
                  <LogicEditIcon className="h-3.5 w-3.5 text-[#2563eb]" />
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    onConnectPath(pathId, event.currentTarget)
                  }}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-sm font-semibold leading-none text-slate-500 shadow-sm hover:border-[#2563eb] hover:text-[#2563eb]"
                  aria-label="Ajouter une action sur ce chemin"
                >
                  +
                </button>
                {nestedAction ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onOpenPathAction(nestedAction.id)
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-left shadow-sm hover:border-slate-300"
                  >
                    <ActionIcon id={nestedAction.id} size="sm" />
                    <span className="truncate text-[11px] font-semibold text-slate-800">
                      {nestedAction.label}
                    </span>
                  </button>
                ) : null}
              </div>
            )
          })}

          <div className="flex min-w-[72px] flex-col items-center gap-2">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onSelect()
                onAddPath()
              }}
              className="inline-flex w-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-slate-400 hover:bg-white"
            >
              + Ajouter
            </button>
            <span className="h-6 w-6" aria-hidden="true" />
          </div>
        </div>
      </div>

      {selected ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            onDelete()
          }}
          className="absolute -right-11 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-rose-500 shadow-sm hover:bg-rose-50"
          aria-label="Supprimer la bifurcation"
        >
          <TrashGlyph />
        </button>
      ) : null}
    </div>
  )
}

function ActionPickerMenu({
  anchorRect,
  onSelect,
  onClose,
}: {
  anchorRect: DOMRect
  onSelect: (id: WorkflowActionId) => void
  onClose: () => void
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<CSSProperties>({})

  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!menu) return
    menu.scrollTop = 0
    const gap = 8
    const height = menu.offsetHeight
    const width = Math.max(anchorRect.width, 320)
    let top = anchorRect.top - height - gap
    if (top < 12) top = Math.min(anchorRect.bottom + gap, window.innerHeight - height - 12)
    const left = Math.min(
      Math.max(12, anchorRect.left + anchorRect.width / 2 - width / 2),
      window.innerWidth - width - 12,
    )
    setStyle({ top, left, width })
  }, [anchorRect])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onClose} />
      <div
        ref={menuRef}
        style={style}
        className="absolute max-h-[min(70vh,560px)] overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {workflowActions.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-slate-50"
          >
            <ActionIcon id={item.id} />
            <span className="flex-1 text-sm font-semibold text-slate-800">{item.label}</span>
            {item.badge ? (
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                {item.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  )
}

type TriggerConfig = {
  pageId?: string
  amount?: number
  unit?: DurationUnit
}

export function FormWorkflowEditorPage() {
  const { formId } = useParams()
  const navigate = useNavigate()
  const { form } = useFormEditor()
  const backTo = `/dashboard/forms/${formId}/integrate`

  const schedulingPages = useMemo(
    () =>
      form.pages
        .filter((page) => page.type === 'scheduling')
        .map((page) => ({ id: page.id, title: page.title })),
    [form.pages],
  )

  const [title, setTitle] = useState('Nouveau flux de travail')
  const [editingTitle, setEditingTitle] = useState(false)
  const [triggerId, setTriggerId] = useState<WorkflowTriggerId | null>(null)
  const [pendingTriggerId, setPendingTriggerId] = useState<WorkflowTriggerId | null>(null)
  const [triggerConfig, setTriggerConfig] = useState<TriggerConfig>({})
  const [actionId, setActionId] = useState<WorkflowActionId | null>(null)
  const [triggerMenuOpen, setTriggerMenuOpen] = useState(true)
  const [actionMenuOpen, setActionMenuOpen] = useState(false)
  const [actionMenuRect, setActionMenuRect] = useState<DOMRect | null>(null)
  const [emailModalOpen, setEmailModalOpen] = useState(false)
  const [approvalModalOpen, setApprovalModalOpen] = useState(false)
  const [webhookModalOpen, setWebhookModalOpen] = useState(false)
  const [slackModalOpen, setSlackModalOpen] = useState(false)
  const [filterModalOpen, setFilterModalOpen] = useState(false)
  const [aiModalOpen, setAiModalOpen] = useState(false)
  const [delayModalOpen, setDelayModalOpen] = useState(false)
  const [teamsModalOpen, setTeamsModalOpen] = useState(false)
  const [discordModalOpen, setDiscordModalOpen] = useState(false)
  const [smsModalOpen, setSmsModalOpen] = useState(false)
  const [branchPaths, setBranchPaths] = useState<string[]>([])
  const [branchNodeSelected, setBranchNodeSelected] = useState(false)
  const [connectingPathId, setConnectingPathId] = useState<string | null>(null)
  const [pathActions, setPathActions] = useState<Record<string, WorkflowActionId>>({})
  const [configModal, setConfigModal] = useState<'scheduling' | 'abandon' | null>(null)
  const [zoom, setZoom] = useState(1)
  const actionAnchorRef = useRef<HTMLDivElement>(null)

  function openActionMenu() {
    const rect = actionAnchorRef.current?.getBoundingClientRect()
    if (rect) {
      setActionMenuRect(rect)
      setActionMenuOpen(true)
    }
  }

  function openActionMenuAfterPaint() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => openActionMenu())
    })
  }

  const trigger = useMemo(
    () => workflowTriggers.find((item) => item.id === triggerId) ?? null,
    [triggerId],
  )
  const action = useMemo(
    () => workflowActions.find((item) => item.id === actionId) ?? null,
    [actionId],
  )

  const canPublish = Boolean(triggerId && actionId)

  function openTriggerConfig(id: WorkflowTriggerId) {
    setPendingTriggerId(id)
    setTriggerMenuOpen(false)
    if (schedulingTriggerIds.includes(id)) {
      setConfigModal('scheduling')
      return
    }
    if (id === 'form_abandoned') {
      setConfigModal('abandon')
      return
    }
    confirmTrigger(id, {})
  }

  function confirmTrigger(id: WorkflowTriggerId, config: TriggerConfig) {
    setTriggerId(id)
    setTriggerConfig(config)
    setPendingTriggerId(null)
    setConfigModal(null)
    setActionId(null)
    setTitle((current) =>
      current === 'Nouveau flux de travail' ? 'Flux de travail sans titre' : current,
    )
    openActionMenuAfterPaint()
  }

  function closeConfigModal() {
    setConfigModal(null)
    setPendingTriggerId(null)
    if (!triggerId) setTriggerMenuOpen(true)
  }

  function selectAction(id: WorkflowActionId) {
    setActionId(id)
    setActionMenuOpen(false)
    if (id === 'branch') {
      setBranchPaths([createBranchPathId(), createBranchPathId()])
      setBranchNodeSelected(true)
      setPathActions({})
      setConnectingPathId(null)
      return
    }
    setBranchPaths([])
    setBranchNodeSelected(false)
    setPathActions({})
    setConnectingPathId(null)
    if (id === 'send_email') setEmailModalOpen(true)
    if (id === 'approval') setApprovalModalOpen(true)
    if (id === 'webhook') setWebhookModalOpen(true)
    if (id === 'slack') setSlackModalOpen(true)
    if (id === 'filter') setFilterModalOpen(true)
    if (id === 'ai') setAiModalOpen(true)
    if (id === 'delay') setDelayModalOpen(true)
    if (id === 'teams') setTeamsModalOpen(true)
    if (id === 'discord') setDiscordModalOpen(true)
    if (id === 'sms') setSmsModalOpen(true)
  }

  function clearAction() {
    setActionId(null)
    setBranchPaths([])
    setBranchNodeSelected(false)
    setPathActions({})
    setConnectingPathId(null)
    setFilterModalOpen(false)
    setAiModalOpen(false)
    setDelayModalOpen(false)
    setTeamsModalOpen(false)
    setDiscordModalOpen(false)
    setSmsModalOpen(false)
    openActionMenuAfterPaint()
  }

  function openActionModal(id: WorkflowActionId) {
    if (id === 'send_email') setEmailModalOpen(true)
    else if (id === 'approval') setApprovalModalOpen(true)
    else if (id === 'webhook') setWebhookModalOpen(true)
    else if (id === 'slack') setSlackModalOpen(true)
    else if (id === 'filter') setFilterModalOpen(true)
    else if (id === 'ai') setAiModalOpen(true)
    else if (id === 'delay') setDelayModalOpen(true)
    else if (id === 'teams') setTeamsModalOpen(true)
    else if (id === 'discord') setDiscordModalOpen(true)
    else if (id === 'sms') setSmsModalOpen(true)
    else if (id !== 'branch') openActionMenu()
  }

  function triggerSubtitle() {
    if (!trigger) return ''
    if (trigger.id === 'before_event' && triggerConfig.amount && triggerConfig.unit) {
      return `${triggerConfig.amount} ${triggerConfig.unit.toLowerCase()} avant`
    }
    if (trigger.id === 'form_abandoned' && triggerConfig.amount && triggerConfig.unit) {
      return `Abandon après ${triggerConfig.amount} ${triggerConfig.unit.toLowerCase()}`
    }
    if (triggerConfig.pageId) {
      const page = schedulingPages.find((item) => item.id === triggerConfig.pageId)
      if (page) return page.title
    }
    return trigger.description
  }

  // Feature non ouverte : bloquer l’accès URL directe sans supprimer le builder ci-dessous.
  const WORKFLOWS_EDITOR_ENABLED = false
  if (!WORKFLOWS_EDITOR_ENABLED) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5"
            aria-hidden="true"
          >
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          Bientôt
        </span>
        <h1 className="text-lg font-semibold text-slate-900">Nouveau flux de travail</h1>
        <p className="max-w-sm text-sm text-slate-500">
          Les workflows seront disponibles bientôt. Le builder reste dans le projet pour la suite.
        </p>
        <button
          type="button"
          onClick={() => navigate(backTo)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Retour aux intégrations
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col bg-white font-sans text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <button
          type="button"
          onClick={() => navigate(backTo)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          ‹ Retour ?
        </button>

        <div className="flex items-center gap-2">
          <WorkflowGlyph className="h-5 w-5 text-slate-500" />
          {editingTitle ? (
            <input
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={() => setEditingTitle(false)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setEditingTitle(false)
              }}
              className="rounded-lg border border-slate-200 px-2 py-1 text-sm font-semibold outline-none focus:border-[#2563eb]"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="rounded-lg px-2 py-1 text-sm font-semibold hover:bg-slate-50"
            >
              {title}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ▶ Test
          </button>
          <button
            type="button"
            disabled={!canPublish}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition ${
              canPublish ? 'bg-slate-900 hover:bg-slate-800' : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Publier
          </button>
        </div>
      </header>

      <div
        className="relative flex-1 overflow-auto"
        style={{
          backgroundColor: '#f8fafc',
          backgroundImage: 'radial-gradient(#cbd5e1 1.2px, transparent 1.2px)',
          backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
        }}
        onClick={() => {
          setTriggerMenuOpen(false)
          setActionMenuOpen(false)
          setBranchNodeSelected(false)
        }}
      >
        <div
          className="flex min-h-full items-center justify-center py-16"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          <div
            className={`flex flex-col items-center ${
              action?.id === 'branch' ? 'w-auto min-w-[360px]' : 'w-[360px]'
            }`}
          >
            {!trigger ? (
              <div className="relative w-full" onClick={(event) => event.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setTriggerMenuOpen((open) => !open)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-sky-300 bg-white px-4 py-3.5 text-sm font-semibold text-slate-800 shadow-sm"
                >
                  <CursorIcon className="h-4 w-4 text-sky-500" />
                  Sélectionnez un déclencheur
                </button>
                {triggerMenuOpen ? (
                  <div className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    {workflowTriggers.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openTriggerConfig(item.id)}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50"
                      >
                        <TriggerIcon id={item.id} />
                        <span className="flex-1 text-sm font-medium text-slate-800">{item.label}</span>
                        {item.badge ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              item.badgeTone === 'addon'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    // Re-open config for this trigger, or switch via menu
                    if (
                      schedulingTriggerIds.includes(trigger.id) ||
                      trigger.id === 'form_abandoned'
                    ) {
                      setPendingTriggerId(trigger.id)
                      setConfigModal(
                        trigger.id === 'form_abandoned' ? 'abandon' : 'scheduling',
                      )
                      return
                    }
                    setTriggerMenuOpen((open) => !open)
                    setActionMenuOpen(false)
                  }}
                  className="relative flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm hover:border-slate-300"
                >
                  <TriggerIcon id={trigger.id} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {trigger.label}
                    </span>
                    <span className="block truncate text-xs text-slate-500">{triggerSubtitle()}</span>
                  </span>
                  {triggerMenuOpen ? (
                    <div
                      className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {workflowTriggers.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openTriggerConfig(item.id)}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50"
                        >
                          <TriggerIcon id={item.id} />
                          <span className="flex-1 text-sm font-medium text-slate-800">
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </button>

                <div className="relative my-1 flex h-12 w-full flex-col items-center justify-center">
                  <div className="h-full w-px bg-slate-300" />
                  <div className="absolute bottom-0 h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-slate-300" />
                </div>

                <div
                  ref={actionAnchorRef}
                  className="relative w-full"
                  onClick={(event) => event.stopPropagation()}
                >
                  {action?.id === 'branch' ? (
                    <BranchActionNode
                      selected={branchNodeSelected}
                      paths={branchPaths}
                      pathActions={pathActions}
                      onSelect={() => setBranchNodeSelected(true)}
                      onEditPath={() => setFilterModalOpen(true)}
                      onAddPath={() =>
                        setBranchPaths((current) => [...current, createBranchPathId()])
                      }
                      onDelete={clearAction}
                      onConnectPath={(pathId, anchor) => {
                        setBranchNodeSelected(true)
                        setConnectingPathId(pathId)
                        setActionMenuRect(anchor.getBoundingClientRect())
                        setActionMenuOpen(true)
                      }}
                      onOpenPathAction={openActionModal}
                    />
                  ) : action ? (
                    <button
                      type="button"
                      onClick={() => openActionModal(action.id)}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm hover:border-slate-300"
                    >
                      <ActionIcon id={action.id} size="sm" />
                      <span className="text-sm font-semibold text-slate-900">{action.label}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={openActionMenu}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#2563eb] bg-blue-50/60 px-4 py-3.5 text-sm font-semibold text-[#2563eb] shadow-[0_0_0_4px_rgba(37,99,235,0.08)]"
                    >
                      <CursorIcon className="h-4 w-4" />
                      Sélectionnez une action
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="absolute bottom-5 left-5 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setZoom((value) => Math.min(1.4, Number((value + 0.1).toFixed(1))))}
            className="px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            aria-label="Zoom avant"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoom((value) => Math.max(0.7, Number((value - 0.1).toFixed(1))))}
            className="border-t border-slate-100 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            aria-label="Zoom arrière"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="border-t border-slate-100 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
            aria-label="Recadrer"
          >
            ⌖
          </button>
        </div>

        <Link
          to={backTo}
          className="absolute bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg"
          aria-label="Aide"
        >
          ?
        </Link>
      </div>

      {actionMenuOpen && actionMenuRect ? (
        <ActionPickerMenu
          anchorRect={actionMenuRect}
          onClose={() => {
            setActionMenuOpen(false)
            setConnectingPathId(null)
          }}
          onSelect={(id) => {
            setActionMenuOpen(false)
            if (connectingPathId) {
              if (id === 'branch') {
                setConnectingPathId(null)
                return
              }
              setPathActions((current) => ({ ...current, [connectingPathId]: id }))
              setConnectingPathId(null)
              openActionModal(id)
              return
            }
            selectAction(id)
          }}
        />
      ) : null}

      {emailModalOpen ? (
        <WorkflowEmailModal
          onClose={() => setEmailModalOpen(false)}
          onDone={() => setEmailModalOpen(false)}
        />
      ) : null}

      {approvalModalOpen ? (
        <WorkflowApprovalModal
          onClose={() => setApprovalModalOpen(false)}
          onDone={() => setApprovalModalOpen(false)}
        />
      ) : null}

      {webhookModalOpen ? (
        <WorkflowWebhookModal
          onClose={() => setWebhookModalOpen(false)}
          onDone={() => setWebhookModalOpen(false)}
        />
      ) : null}

      {slackModalOpen ? (
        <WorkflowSlackModal
          onClose={() => setSlackModalOpen(false)}
          onDone={() => setSlackModalOpen(false)}
        />
      ) : null}

      {filterModalOpen ? (
        <WorkflowFilterModal
          onClose={() => setFilterModalOpen(false)}
          onDone={() => setFilterModalOpen(false)}
        />
      ) : null}

      {aiModalOpen ? (
        <WorkflowAiModal
          onClose={() => setAiModalOpen(false)}
          onDone={() => setAiModalOpen(false)}
        />
      ) : null}

      {delayModalOpen ? (
        <WorkflowDelayModal
          onClose={() => setDelayModalOpen(false)}
          onDone={() => setDelayModalOpen(false)}
        />
      ) : null}

      {teamsModalOpen ? (
        <WorkflowTeamsModal
          onClose={() => setTeamsModalOpen(false)}
          onDone={() => setTeamsModalOpen(false)}
        />
      ) : null}

      {discordModalOpen ? (
        <WorkflowDiscordModal
          onClose={() => setDiscordModalOpen(false)}
          onDone={() => setDiscordModalOpen(false)}
        />
      ) : null}

      {smsModalOpen ? (
        <WorkflowSmsModal
          onClose={() => setSmsModalOpen(false)}
          onDone={() => setSmsModalOpen(false)}
        />
      ) : null}

      {configModal === 'scheduling' && pendingTriggerId ? (
        <SchedulingTriggerModal
          showTimeBefore={pendingTriggerId === 'before_event'}
          pages={
            schedulingPages.length > 0
              ? schedulingPages
              : [{ id: 'demo-scheduling', title: 'Page de planification' }]
          }
          initialPageId={triggerConfig.pageId}
          initialAmount={triggerConfig.amount ?? 30}
          initialUnit={triggerConfig.unit ?? 'Minutes'}
          onClose={closeConfigModal}
          onDone={(config) => confirmTrigger(pendingTriggerId, config)}
        />
      ) : null}

      {configModal === 'abandon' && pendingTriggerId ? (
        <AbandonTriggerModal
          initialAmount={triggerConfig.amount ?? 30}
          initialUnit={triggerConfig.unit ?? 'Minutes'}
          onClose={closeConfigModal}
          onDone={(config) => confirmTrigger(pendingTriggerId, config)}
        />
      ) : null}
    </div>
  )
}
