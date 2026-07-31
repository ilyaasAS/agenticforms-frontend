import { useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IntegrationBrandIcon } from './integrationIcons'

type WorkflowApprovalModalProps = {
  onClose: () => void
  onDone: () => void
}

type Channel = 'email' | 'slack_dm' | 'slack_channel'

type ApprovalOption = {
  id: string
  label: string
  color: string
}

type InputTypeId =
  | 'short_text'
  | 'long_text'
  | 'number'
  | 'checkbox'
  | 'dropdown'
  | 'multi_select'

type ApproverField = {
  id: string
  type: InputTypeId
  label: string
  required: boolean
  showFor: string
  choices?: string[]
}

const newOptionColors = ['#3b82f6', '#eab308', '#a855f7', '#f97316', '#06b6d4', '#84cc16']

const inputTypes: Array<{
  id: InputTypeId
  label: string
  icon: string
  labelPlaceholder: string
}> = [
  { id: 'short_text', label: 'Texte court', icon: 'Aa', labelPlaceholder: 'ex. Note, Commentaire' },
  { id: 'long_text', label: 'Texte long', icon: '≡', labelPlaceholder: 'ex. Feedback' },
  { id: 'number', label: 'Nombre', icon: '#', labelPlaceholder: 'ex. Quantité' },
  { id: 'checkbox', label: 'Case à cocher', icon: '☑', labelPlaceholder: 'ex. Confirmé' },
  { id: 'dropdown', label: 'Liste déroulante', icon: '↕', labelPlaceholder: 'ex. Statut' },
  { id: 'multi_select', label: 'Sélection multiple', icon: '☰', labelPlaceholder: 'ex. Tags' },
]

function needsChoices(type: InputTypeId) {
  return type === 'dropdown' || type === 'multi_select'
}

function parseChoices(raw: string) {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function HelpDot() {
  return (
    <span
      className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 text-[10px] text-slate-400"
      title="Aide"
    >
      ?
    </span>
  )
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition ${
        checked ? 'bg-slate-900' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-4' : ''
        }`}
      />
    </button>
  )
}

function Accordion({
  title,
  help,
  open,
  onToggle,
  children,
}: {
  title: string
  help?: boolean
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <div className={`rounded-xl border ${open ? 'border-[#2563eb]' : 'border-slate-200'}`}>
      <div className="flex items-center justify-between px-4 py-3">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
          {title}
          {help ? <HelpDot /> : null}
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label={open ? 'Réduire' : 'Développer'}
        >
          {open ? '▴' : '▾'}
        </button>
      </div>
      {open ? (
        <div
          className="border-t border-slate-100 px-4 py-4"
          onClick={(event) => event.stopPropagation()}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}

function ChooseInputTypeModal({
  onClose,
  onAdd,
}: {
  onClose: () => void
  onAdd: (type: InputTypeId, label: string, choices?: string[]) => void
}) {
  const [selected, setSelected] = useState<InputTypeId>('short_text')
  const [label, setLabel] = useState('')
  const [optionsRaw, setOptionsRaw] = useState('')
  const [triedSubmit, setTriedSubmit] = useState(false)

  const selectedType = inputTypes.find((type) => type.id === selected) ?? inputTypes[0]
  const showOptions = needsChoices(selected)
  const parsedChoices = parseChoices(optionsRaw)
  const optionsError = showOptions && triedSubmit && parsedChoices.length === 0

  function handleAdd() {
    setTriedSubmit(true)
    if (showOptions && parsedChoices.length === 0) return
    onAdd(selected, label.trim() || 'Nouvelle saisie', showOptions ? parsedChoices : undefined)
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5">
          <h3 className="text-base font-semibold text-slate-900">Choisir un type de saisie</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="space-y-1">
            {inputTypes.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => {
                  setSelected(type.id)
                  setTriedSubmit(false)
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                  selected === type.id
                    ? 'bg-slate-100 font-semibold text-slate-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600">
                  {type.icon}
                </span>
                <span className="flex-1">{type.label}</span>
                {selected === type.id ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] text-white">
                    ✓
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800">
              Libellé de la saisie
            </label>
            <input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder={selectedType.labelPlaceholder}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
            />
          </div>

          {showOptions ? (
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-800">Options</label>
              <input
                value={optionsRaw}
                onChange={(event) => setOptionsRaw(event.target.value)}
                placeholder="ex. Approuvé, Refusé"
                className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${
                  optionsError
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-slate-200 focus:border-[#2563eb]'
                }`}
              />
              {optionsError ? (
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-rose-500">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-rose-400 text-[10px]">
                    !
                  </span>
                  Au moins une option est requise
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={handleAdd}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Ajouter la saisie
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function WorkflowApprovalModal({ onClose, onDone }: WorkflowApprovalModalProps) {
  const [channel, setChannel] = useState<Channel>('email')
  const [approvers, setApprovers] = useState<string[]>([])
  const [approverDraft, setApproverDraft] = useState('')
  const [options, setOptions] = useState<ApprovalOption[]>([
    { id: '1', label: 'Approuver', color: '#22c55e' },
    { id: '2', label: 'Refuser', color: '#ef4444' },
  ])
  const [fields, setFields] = useState<ApproverField[]>([])
  const [approverInputOpen, setApproverInputOpen] = useState(true)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [slackMessageOpen, setSlackMessageOpen] = useState(false)
  const [chooseInputOpen, setChooseInputOpen] = useState(false)
  const [emailSubject, setEmailSubject] = useState('[Action requise] Approuver la soumission')
  const [slackMessage, setSlackMessage] = useState('')
  const [includeSubmission, setIncludeSubmission] = useState(false)
  const [slackConnected, setSlackConnected] = useState(false)

  const showForChoices = useMemo(
    () => ['All', ...options.map((option) => option.label)],
    [options],
  )

  const canDone = useMemo(() => {
    if (options.length === 0) return false
    if (channel === 'email') return approvers.length > 0
    return slackConnected
  }, [approvers.length, channel, options.length, slackConnected])

  function addOption() {
    const customCount = Math.max(0, options.length - 2)
    setOptions((current) => [
      ...current,
      {
        id: String(Date.now()),
        label: customCount === 0 ? 'Nouvelle option' : `Nouvelle option ${customCount}`,
        color: newOptionColors[customCount % newOptionColors.length],
      },
    ])
  }

  function updateOption(id: string, patch: Partial<ApprovalOption>) {
    setOptions((current) =>
      current.map((option) => (option.id === id ? { ...option, ...patch } : option)),
    )
  }

  function removeOption(id: string) {
    setOptions((current) => current.filter((option) => option.id !== id))
  }

  function addApprover() {
    const value = approverDraft.trim()
    if (!value || approvers.includes(value)) return
    setApprovers((current) => [...current, value])
    setApproverDraft('')
  }

  function addField(type: InputTypeId, label: string, choices?: string[]) {
    setFields((current) => [
      ...current,
      {
        id: String(Date.now()),
        type,
        label,
        required: false,
        showFor: 'All',
        choices,
      },
    ])
    setApproverInputOpen(true)
    setChooseInputOpen(false)
  }

  function updateField(id: string, patch: Partial<ApproverField>) {
    setFields((current) =>
      current.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    )
  }

  function removeField(id: string) {
    setFields((current) => current.filter((field) => field.id !== id))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between px-5 pt-5">
          <h2 className="text-base font-semibold text-slate-900">Demander une approbation via</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: 'email', label: 'Email' },
                { id: 'slack_dm', label: 'Slack DM' },
                { id: 'slack_channel', label: 'Canal Slack' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setChannel(item.id)}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  channel === item.id
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {channel === 'email' ? (
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-800">
                Approbateurs <span className="text-rose-500">*</span>
              </label>
              <div className="flex min-h-[42px] flex-wrap items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                {approvers.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                  >
                    {email}
                    <button
                      type="button"
                      onClick={() =>
                        setApprovers((current) => current.filter((item) => item !== email))
                      }
                      className="text-slate-400 hover:text-slate-700"
                      aria-label={`Retirer ${email}`}
                    >
                      ✕
                    </button>
                  </span>
                ))}
                <input
                  value={approverDraft}
                  onChange={(event) => setApproverDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      addApprover()
                    }
                  }}
                  placeholder="Sélectionnez des approbateurs..."
                  className="min-w-[160px] flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSlackConnected(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <IntegrationBrandIcon id="slack" className="h-5 w-5" />
              {slackConnected ? 'Slack connecté' : 'Se connecter à Slack'}
            </button>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800">
              Options <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-2">
              {options.map((option) => (
                <div key={option.id} className="flex items-center gap-2">
                  <input
                    value={option.label}
                    onChange={(event) => updateOption(option.id, { label: event.target.value })}
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                  />
                  <label className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center">
                    <span
                      className="h-5 w-7 rounded border-2 bg-white"
                      style={{ borderColor: option.color }}
                    />
                    <input
                      type="color"
                      value={option.color}
                      onChange={(event) => updateOption(option.id, { color: event.target.value })}
                      className="absolute inset-0 cursor-pointer opacity-0"
                      aria-label={`Couleur de ${option.label}`}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeOption(option.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Supprimer l’option"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addOption}
              className="mt-2 inline-flex items-center gap-1 rounded-lg border border-[#2563eb]/30 px-2.5 py-1.5 text-sm font-medium text-[#2563eb] hover:bg-blue-50"
            >
              + Ajouter une option
            </button>
          </div>

          <Accordion
            title="Saisie de l’approbateur"
            help
            open={approverInputOpen}
            onToggle={() => setApproverInputOpen((open) => !open)}
          >
            {fields.length > 0 ? (
              <div className="mb-3 space-y-2">
                <div className="grid grid-cols-[1fr_70px_100px_28px] gap-2 px-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  <span>Champ</span>
                  <span>Requis</span>
                  <span>Afficher pour</span>
                  <span />
                </div>
                {fields.map((field) => (
                  <div
                    key={field.id}
                    className="grid grid-cols-[1fr_70px_100px_28px] items-center gap-2"
                  >
                    <input
                      value={field.label}
                      onChange={(event) => updateField(field.id, { label: event.target.value })}
                      className="rounded-lg border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
                    />
                    <label className="flex justify-center">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(event) =>
                          updateField(field.id, { required: event.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-300"
                      />
                    </label>
                    <select
                      value={field.showFor}
                      onChange={(event) => updateField(field.id, { showFor: event.target.value })}
                      className="rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none"
                    >
                      {showForChoices.map((choice) => (
                        <option key={choice} value={choice}>
                          {choice === 'All' ? 'Tous' : choice}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeField(field.id)}
                      className="text-slate-400 hover:text-slate-700"
                      aria-label="Supprimer"
                    >
                      ⠿
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setApproverInputOpen(true)
                setChooseInputOpen(true)
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#2563eb]/30 px-2.5 py-1.5 text-sm font-semibold text-[#2563eb] hover:bg-blue-50"
            >
              + Ajouter une saisie
            </button>
          </Accordion>

          {channel === 'email' ? (
            <Accordion
              title="E-mail de notification"
              open={notificationOpen}
              onToggle={() => setNotificationOpen((open) => !open)}
            >
              <label className="mb-2 block text-sm font-medium text-slate-700">Sujet</label>
              <input
                value={emailSubject}
                onChange={(event) => setEmailSubject(event.target.value)}
                className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                >
                  ✉ Modifier l’e-mail
                </button>
                <button
                  type="button"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Aperçu
                </button>
              </div>
            </Accordion>
          ) : (
            <Accordion
              title="Message Slack"
              open={slackMessageOpen}
              onToggle={() => setSlackMessageOpen((open) => !open)}
            >
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Message personnalisé
              </label>
              <div className="relative mb-4">
                <textarea
                  value={slackMessage}
                  onChange={(event) => setSlackMessage(event.target.value)}
                  placeholder="ex. Merci d’approuver cette soumission"
                  rows={4}
                  className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 pr-12 text-sm outline-none focus:border-[#2563eb]"
                />
                <button
                  type="button"
                  className="absolute bottom-3 right-3 flex h-7 w-7 items-center justify-center rounded-md bg-[#2563eb] text-sm font-bold text-white"
                  aria-label="Insérer une variable"
                >
                  +
                </button>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm text-slate-700">
                  Inclure la soumission complète ?
                  <HelpDot />
                </span>
                <Toggle
                  checked={includeSubmission}
                  onChange={setIncludeSubmission}
                  label="Inclure la soumission complète"
                />
              </div>
            </Accordion>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
          <button type="button" className="text-sm text-slate-500 hover:text-slate-700">
            Feedback ?
          </button>
          <button
            type="button"
            disabled={!canDone}
            onClick={onDone}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${
              canDone ? 'bg-slate-800 hover:bg-slate-900' : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Fait
          </button>
        </div>
      </div>

      {chooseInputOpen ? (
        <ChooseInputTypeModal onClose={() => setChooseInputOpen(false)} onAdd={addField} />
      ) : null}
    </div>
  )
}
