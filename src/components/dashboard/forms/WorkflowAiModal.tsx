import { useMemo, useState, type ReactNode } from 'react'

type WorkflowAiModalProps = {
  onClose: () => void
  onDone: () => void
}

type AiActionId = 'summarize' | 'classify' | 'generate' | 'extract'
type TextSource = 'full' | 'custom'
type SummaryLength = 'short' | 'medium' | 'long'

type ListItem = { id: string; value: string }

const aiActions: {
  id: AiActionId
  label: string
  description: string
  icon: ReactNode
}[] = [
  {
    id: 'summarize',
    label: 'Résumer le texte',
    description: 'Générer un résumé de la soumission du formulaire (ou de réponses spécifiques)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
        <rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" />
        <path stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" d="M8 9h8M8 12h8M8 15h5" />
      </svg>
    ),
  },
  {
    id: 'classify',
    label: 'Classifier le texte',
    description:
      'Choisit intelligemment laquelle de plusieurs catégories correspond le mieux à la réponse',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.7" />
        <rect x="14" y="4" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.7" />
        <rect x="4" y="14" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.7" />
        <rect x="14" y="14" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    ),
  },
  {
    id: 'generate',
    label: 'Générer du texte',
    description:
      'À partir de consignes, génère n’importe quel texte (ex. brouillon d’e-mail)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
        <path
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          d="M12 5v2M12 17v2M5 12H3M21 12h-2M7 7l-1.2-1.2M18.2 18.2 17 17M7 17l-1.2 1.2M18.2 5.8 17 7"
        />
        <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    ),
  },
  {
    id: 'extract',
    label: 'Extraire des informations',
    description:
      'À partir d’un bloc de texte de la soumission, extrait intelligemment les sorties demandées',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
        <path
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          d="M8 7h10M8 12h10M8 17h6"
        />
        <path
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          d="M5 7h.01M5 12h.01M5 17h.01"
        />
      </svg>
    ),
  },
]

const summaryLengths: { id: SummaryLength; label: string }[] = [
  { id: 'short', label: 'Court' },
  { id: 'medium', label: 'Moyen' },
  { id: 'long', label: 'Long' },
]

function createItem(): ListItem {
  return { id: String(Date.now() + Math.random()), value: '' }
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

function Segmented({
  value,
  onChange,
  left,
  right,
}: {
  value: TextSource
  onChange: (value: TextSource) => void
  left: string
  right: string
}) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-1">
      <button
        type="button"
        onClick={() => onChange('full')}
        className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
          value === 'full' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        {left}
      </button>
      <button
        type="button"
        onClick={() => onChange('custom')}
        className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
          value === 'custom'
            ? 'bg-white text-slate-900 shadow-sm'
            : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        {right}
      </button>
    </div>
  )
}

function ListEditor({
  items,
  onChange,
  placeholder,
}: {
  items: ListItem[]
  onChange: (items: ListItem[]) => void
  placeholder: string
}) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-2">
          <input
            value={item.value}
            onChange={(event) =>
              onChange(
                items.map((row) =>
                  row.id === item.id ? { ...row, value: event.target.value } : row,
                ),
              )
            }
            placeholder={placeholder}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((row) => row.id !== item.id))}
            disabled={items.length <= 1}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Supprimer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
              <path
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 7h14M10 7V5h4v2M8 7l.8 12h6.4L16 7"
              />
            </svg>
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, createItem()])}
        className="text-sm font-semibold text-[#2563eb] hover:underline"
      >
        + Ajouter
      </button>
    </div>
  )
}

export function WorkflowAiModal({ onClose, onDone }: WorkflowAiModalProps) {
  const [actionOpen, setActionOpen] = useState(false)
  const [lengthOpen, setLengthOpen] = useState(false)
  const [actionId, setActionId] = useState<AiActionId>('summarize')
  const [textSource, setTextSource] = useState<TextSource>('full')
  const [customText, setCustomText] = useState('')
  const [summaryLength, setSummaryLength] = useState<SummaryLength>('short')
  const [classifications, setClassifications] = useState<ListItem[]>([createItem()])
  const [generatePrompt, setGeneratePrompt] = useState('')
  const [provideContext, setProvideContext] = useState(true)
  const [contextSource, setContextSource] = useState<TextSource>('full')
  const [customContext, setCustomContext] = useState('')
  const [extractText, setExtractText] = useState('')
  const [outputs, setOutputs] = useState<ListItem[]>([createItem()])

  const selected = aiActions.find((item) => item.id === actionId)!

  const canDone = useMemo(() => {
    if (actionId === 'summarize') {
      return textSource === 'full' || customText.trim().length > 0
    }
    if (actionId === 'classify') {
      const hasClass = classifications.some((item) => item.value.trim())
      const hasText = textSource === 'full' || customText.trim().length > 0
      return hasClass && hasText
    }
    if (actionId === 'generate') {
      if (!generatePrompt.trim()) return false
      if (!provideContext) return true
      return contextSource === 'full' || customContext.trim().length > 0
    }
    return (
      extractText.trim().length > 0 && outputs.some((item) => item.value.trim())
    )
  }, [
    actionId,
    textSource,
    customText,
    classifications,
    generatePrompt,
    provideContext,
    contextSource,
    customContext,
    extractText,
    outputs,
  ])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="text-base font-semibold text-slate-900">Action IA</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              Action <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setActionOpen((open) => !open)
                  setLengthOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-900 hover:border-slate-300"
              >
                <span className="text-slate-500">{selected.icon}</span>
                <span className="flex-1">{selected.label}</span>
                <span className="text-slate-400">▾</span>
              </button>
              {actionOpen ? (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  {aiActions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActionId(item.id)
                        setActionOpen(false)
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-slate-50"
                    >
                      <span className="text-slate-500">{item.icon}</span>
                      <span className="flex-1 font-medium text-slate-800">{item.label}</span>
                      {actionId === item.id ? (
                        <span className="text-[#2563eb]">✓</span>
                      ) : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="mt-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-sm text-violet-700">
              {selected.description}
            </div>
          </div>

          {actionId === 'summarize' || actionId === 'classify' ? (
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                {actionId === 'summarize' ? 'Texte à résumer' : 'Texte à classifier'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <Segmented
                value={textSource}
                onChange={setTextSource}
                left="Soumission complète"
                right="Personnalisé"
              />
              {textSource === 'custom' ? (
                <textarea
                  value={customText}
                  onChange={(event) => setCustomText(event.target.value)}
                  rows={4}
                  placeholder="Saisissez ici, utilisez @ pour référencer des entrées"
                  className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                />
              ) : null}
            </div>
          ) : null}

          {actionId === 'summarize' ? (
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Longueur du résumé
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setLengthOpen((open) => !open)
                    setActionOpen(false)
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-900 hover:border-slate-300"
                >
                  {summaryLengths.find((item) => item.id === summaryLength)?.label}
                  <span className="text-slate-400">▾</span>
                </button>
                {lengthOpen ? (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    {summaryLengths.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSummaryLength(item.id)
                          setLengthOpen(false)
                        }}
                        className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-slate-50"
                      >
                        <span className="font-medium text-slate-800">{item.label}</span>
                        {summaryLength === item.id ? (
                          <span className="text-[#2563eb]">✓</span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {actionId === 'classify' ? (
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Classifications <span className="text-rose-500">*</span>
              </label>
              <ListEditor
                items={classifications}
                onChange={setClassifications}
                placeholder="ex. bon candidat, lead prometteur"
              />
            </div>
          ) : null}

          {actionId === 'generate' ? (
            <>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  Texte à générer
                  <HelpDot />
                  <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={generatePrompt}
                  onChange={(event) => setGeneratePrompt(event.target.value)}
                  rows={4}
                  placeholder="Saisissez ici, utilisez @ pour référencer des entrées"
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    Fournir le contexte
                    <HelpDot />
                  </label>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={provideContext}
                    onClick={() => setProvideContext((value) => !value)}
                    className={`relative h-6 w-11 rounded-full transition ${
                      provideContext ? 'bg-slate-900' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                        provideContext ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
                {provideContext ? (
                  <>
                    <Segmented
                      value={contextSource}
                      onChange={setContextSource}
                      left="Soumission complète"
                      right="Personnalisé"
                    />
                    {contextSource === 'custom' ? (
                      <textarea
                        value={customContext}
                        onChange={(event) => setCustomContext(event.target.value)}
                        rows={4}
                        placeholder="Saisissez ici, utilisez @ pour référencer des entrées"
                        className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                      />
                    ) : null}
                  </>
                ) : null}
              </div>
            </>
          ) : null}

          {actionId === 'extract' ? (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Texte dont extraire les infos <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={extractText}
                  onChange={(event) => setExtractText(event.target.value)}
                  rows={4}
                  placeholder="Saisissez ici, utilisez @ pour référencer des entrées"
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  Sorties
                  <HelpDot />
                  <span className="text-rose-500">*</span>
                </label>
                <ListEditor
                  items={outputs}
                  onChange={setOutputs}
                  placeholder="ex. motif d’annulation, adresse, rôle"
                />
              </div>
            </>
          ) : null}

          <p className="text-xs leading-relaxed text-slate-500">
            Les données de ce flux seront envoyées à OpenAI via API. Conformément à la{' '}
            <a
              href="https://openai.com/policies/usage-policies"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-slate-700"
            >
              politique d’utilisation des données
            </a>{' '}
            d’OpenAI, OpenAI n’utilisera pas les données soumises pour entraîner ou améliorer ses
            modèles sauf si vous y consentez explicitement. Plus de détails{' '}
            <a
              href="https://openai.com/policies/privacy-policy"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-slate-700"
            >
              ici
            </a>
            .
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            disabled={!canDone}
            onClick={onDone}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white ${
              canDone ? 'bg-slate-900 hover:bg-slate-800' : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Fait
          </button>
        </div>
      </div>
    </div>
  )
}
