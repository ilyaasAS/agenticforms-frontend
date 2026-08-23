import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useFormEditor } from '../forms/FormEditorContext'
import type { FormQuestion } from '../forms/formData'
import {
  GoogleFormsIcon,
  JotformIcon,
  PaperformIcon,
  SurveyMonkeyIcon,
  TallyIcon,
  TypeformIcon,
  UrlLinkIcon,
} from './ImportBrandIcons'
import { ImportProviderFlow } from './ImportProviderFlow'
import type { ImportProviderId } from './ImportThirdPartyModal'
import { ComingSoonGate } from './ComingSoonGate'

/** false = accès bloqué (UI Bientôt). Le code de la page est conservé. */
const THIRD_PARTY_IMPORTS_ENABLED = false

type AiTab = 'describe' | 'questions' | 'form' | 'pdf'
type FormSource = 'googleforms' | 'typeform' | 'jotform' | 'surveymonkey' | 'tally' | 'paperform' | 'url'
type TypeformMode = 'one' | 'bulk' | null
type LayoutMode = 'all' | 'one'

const samplesDescribe = [
  'Candidature',
  'Témoignage',
  'Inscription',
  'Demande',
  'Commande',
  'Contact',
  'Réservation',
  'Support',
  'Enquête',
]

const formSources: { id: FormSource; name: string }[] = [
  { id: 'googleforms', name: 'Google Forms' },
  { id: 'typeform', name: 'Typeform' },
  { id: 'jotform', name: 'Jotform' },
  { id: 'surveymonkey', name: 'SurveyMonkey' },
  { id: 'tally', name: 'Tally' },
  { id: 'paperform', name: 'Paperform' },
  { id: 'url', name: 'URL' },
]

function SourceIcon({ id }: { id: FormSource }) {
  if (id === 'googleforms') return <GoogleFormsIcon className="h-8 w-8" />
  if (id === 'typeform') return <TypeformIcon className="h-8 w-8" />
  if (id === 'jotform') return <JotformIcon className="h-8 w-8" />
  if (id === 'surveymonkey') return <SurveyMonkeyIcon className="h-8 w-8" />
  if (id === 'tally') return <TallyIcon className="h-8 w-8" />
  if (id === 'paperform') return <PaperformIcon className="h-8 w-8" />
  return <UrlLinkIcon className="h-8 w-8" />
}

function parseQuestions(text: string) {
  return text
    .split('\n')
    .map((line) => line.replace(/^[\s*•\-]+/, '').trim())
    .filter(Boolean)
    .slice(0, 12)
}

export function AiImportBuilderPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { createFormOnApi } = useFormEditor()

  const initialTab = (searchParams.get('tab') as AiTab | null) ?? 'questions'
  const initialSource = searchParams.get('source') as FormSource | null
  const [tab, setTab] = useState<AiTab>(
    ['describe', 'questions', 'form', 'pdf'].includes(initialTab) ? initialTab : 'questions',
  )
  const [describe, setDescribe] = useState('')
  const [questions, setQuestions] = useState(
    'Votre adresse e-mail\nVotre prénom (réponse courte)\n...',
  )
  const [formSource, setFormSource] = useState<FormSource | null>(
    initialSource && formSources.some((s) => s.id === initialSource) ? initialSource : null,
  )
  const [typeformMode, setTypeformMode] = useState<TypeformMode>(null)
  const [formUrl, setFormUrl] = useState('')
  const [layout, setLayout] = useState<LayoutMode>('one')
  const [pdfName, setPdfName] = useState<string | null>(null)
  const [migrateProvider, setMigrateProvider] = useState<ImportProviderId | null>(null)
  const [busy, setBusy] = useState(false)

  const canGenerate = useMemo(() => {
    if (tab === 'describe') return describe.trim().length > 8
    if (tab === 'questions') return questions.trim().length > 8
    if (tab === 'pdf') return Boolean(pdfName)
    if (tab === 'form') {
      if (!formSource) return false
      if (formSource === 'typeform' || formSource === 'jotform') {
        if (typeformMode === 'bulk') return false
        if (typeformMode === 'one') return formUrl.trim().length > 8
        return false
      }
      if (formSource === 'surveymonkey' || formSource === 'googleforms') return false
      return formUrl.trim().length > 8
    }
    return false
  }, [tab, describe, questions, pdfName, formSource, typeformMode, formUrl])

  async function finishImport(title: string, prompt: string, questionTitles?: string[]) {
    setBusy(true)
    const titles = questionTitles?.length
      ? questionTitles
      : ['Votre nom', 'Votre e-mail', 'Votre message']
    const builtQuestions: FormQuestion[] = titles.map((texte_question, index) => ({
      id_question: Date.now() + index,
      texte_question,
      type_question: texte_question.toLowerCase().includes('mail') ? 'email' : 'texte',
      ordre: index + 1,
      required: index < 2,
    }))

    try {
      const form = await createFormOnApi({
        title,
        themeId: 'light',
        prompt_ia: prompt,
        id_agent: 1,
        questions: builtQuestions,
      })
      navigate(`/dashboard/forms/${form.id_form}/edit?rename=1`)
    } catch (err) {
      window.alert(toUserFacingErrorMessage(err))
      setBusy(false)
    }
  }

  function handleGenerate() {
    if (!canGenerate || busy) return
    if (tab === 'describe') {
      finishImport('Mon formulaire IA', `Généré depuis description: ${describe}`, [
        'Votre nom',
        'Votre e-mail',
        'Détails de votre demande',
      ])
      return
    }
    if (tab === 'questions') {
      const parsed = parseQuestions(questions)
      finishImport(
        'Mon formulaire importé',
        'Import de questions en masse',
        parsed.length ? parsed : undefined,
      )
      return
    }
    if (tab === 'pdf') {
      finishImport(
        pdfName?.replace(/\.pdf$/i, '') || 'Formulaire PDF',
        `Import PDF: ${pdfName}`,
      )
      return
    }
    if (tab === 'form' && formSource) {
      finishImport(
        `Import ${formSources.find((s) => s.id === formSource)?.name ?? ''}`,
        `Import formulaire depuis ${formSource}: ${formUrl}`,
      )
    }
  }

  function resetFormSource() {
    setFormSource(null)
    setTypeformMode(null)
    setFormUrl('')
  }

  const tabs: { id: AiTab; label: string }[] = [
    { id: 'describe', label: 'Décrire le formulaire' },
    { id: 'questions', label: 'Importer des questions' },
    { id: 'form', label: 'Importer un formulaire' },
    { id: 'pdf', label: 'Depuis un PDF' },
  ]

  if (!THIRD_PARTY_IMPORTS_ENABLED) {
    return (
      <ComingSoonGate
        title="Import depuis d’autres sources"
        description="Les imports SurveyMonkey, Google Forms, Typeform, etc. seront disponibles bientôt. Le code existant est conservé."
        onBack={() => navigate('/dashboard')}
      />
    )
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0b1220] text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.12) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div className="pointer-events-none absolute -right-20 top-0 h-80 w-80 rounded-full bg-violet-600/30 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen max-w-4xl flex-col items-center px-4 py-12">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="mb-8 self-start rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-300 hover:bg-white/10"
        >
          ← Retour
        </button>

        <h1 className="text-center text-4xl font-bold tracking-tight sm:text-5xl">
          Créer un formulaire{' '}
          <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
            avec l’IA
          </span>
        </h1>
        <p className="mt-3 max-w-2xl text-center text-sm text-slate-400 sm:text-base">
          Importez un formulaire existant ou générez-en un nouveau avec le premier builder IA.
        </p>

        <div className="mt-8 w-full rounded-2xl bg-white p-5 text-slate-900 shadow-2xl sm:p-6">
          <p className="text-sm font-semibold text-slate-800">
            Comment voulez-vous créer un formulaire ?
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id)
                  if (item.id !== 'form') resetFormSource()
                }}
                className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                  tab === item.id
                    ? 'border-violet-500 text-violet-700'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-5 min-h-[220px]">
            {tab === 'describe' && (
              <div>
                <label className="text-sm font-semibold text-slate-800">Décrivez votre formulaire</label>
                <textarea
                  value={describe}
                  onChange={(event) => setDescribe(event.target.value)}
                  placeholder="Un formulaire pour..."
                  rows={5}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-violet-400"
                />
                <p className="mt-3 text-xs text-slate-500">Ou essayez un exemple :</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {samplesDescribe.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setDescribe(`Un formulaire de ${sample.toLowerCase()}`)}
                      className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'questions' && (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-semibold text-slate-800">
                    Vos questions de formulaire
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('form')
                      setFormSource('url')
                    }}
                    className="text-sm font-medium text-violet-600 hover:text-violet-700"
                  >
                    Importer depuis une URL
                  </button>
                </div>
                <textarea
                  value={questions}
                  onChange={(event) => setQuestions(event.target.value)}
                  rows={6}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-violet-400"
                />
                <p className="mt-2 text-xs text-slate-500">
                  Ou essayez un exemple comme{' '}
                  <button
                    type="button"
                    className="text-violet-600 underline"
                    onClick={() =>
                      setQuestions(
                        'Nom du client\nE-mail\nSociété\nBesoin principal\nBudget estimé',
                      )
                    }
                  >
                    Intake client
                  </button>{' '}
                  ou{' '}
                  <button
                    type="button"
                    className="text-violet-600 underline"
                    onClick={() =>
                      setQuestions(
                        'Titre du problème\nSévérité\nDescription\nÉtapes pour reproduire',
                      )
                    }
                  >
                    Rapport d’incident
                  </button>
                </p>
              </div>
            )}

            {tab === 'form' && !formSource && (
              <div>
                <p className="mb-3 text-sm font-medium text-slate-600">Importer depuis</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {formSources.map((source) => (
                    <button
                      key={source.id}
                      type="button"
                      onClick={() => {
                        setFormSource(source.id)
                        setTypeformMode(null)
                        setFormUrl('')
                        if (source.id === 'tally') setFormUrl('https://tally.so/r/')
                        if (source.id === 'paperform') setFormUrl('https://paperform.co/')
                        if (source.id === 'url') setFormUrl('https://')
                      }}
                      className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 px-3 py-4 text-center transition hover:border-violet-300 hover:bg-violet-50/40"
                    >
                      <SourceIcon id={source.id} />
                      <span className="text-sm font-medium text-slate-800">{source.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'form' && formSource && (
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetFormSource}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50"
                    aria-label="Retour"
                  >
                    ←
                  </button>
                  <SourceIcon id={formSource} />
                  <span className="text-sm font-semibold text-slate-900">
                    {formSources.find((s) => s.id === formSource)?.name}
                  </span>
                </div>

                {(formSource === 'typeform' || formSource === 'jotform') && !typeformMode && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setTypeformMode('one')}
                      className="rounded-xl border border-slate-200 px-4 py-5 text-left hover:border-violet-300"
                    >
                      <span className="mb-3 block h-8 w-10 rounded-md bg-violet-100" />
                      <span className="block text-sm font-semibold text-slate-900">
                        Importer un formulaire
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        Aucune inscription requise
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTypeformMode('bulk')
                        setMigrateProvider(formSource)
                      }}
                      className="relative rounded-xl border border-violet-400 bg-violet-50/30 px-4 py-5 text-left"
                    >
                      <span className="absolute right-3 top-3 rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        Recommandé
                      </span>
                      <span className="mb-3 flex gap-1">
                        <span className="h-8 w-2.5 rounded-sm bg-violet-200" />
                        <span className="h-8 w-2.5 rounded-sm bg-violet-200" />
                        <span className="h-8 w-2.5 rounded-sm bg-violet-200" />
                      </span>
                      <span className="block text-sm font-semibold text-slate-900">
                        Import en masse
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        Incluant les réponses
                      </span>
                    </button>
                  </div>
                )}

                {formSource === 'googleforms' && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <button
                      type="button"
                      onClick={() => setMigrateProvider('googleforms')}
                      className="inline-flex items-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-sm hover:bg-white"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 via-yellow-400 to-blue-500 text-[10px] font-bold text-white">
                        G
                      </span>
                      Se connecter avec Google
                    </button>
                    <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
                      <span>🔒</span>
                      AgenticForms utilise une sécurité de niveau bancaire pour chiffrer vos
                      identifiants.
                    </p>
                  </div>
                )}

                {formSource === 'surveymonkey' && (
                  <div className="rounded-xl border border-slate-200 p-5 text-center">
                    <SurveyMonkeyIcon className="mx-auto h-10 w-10" />
                    <p className="mt-3 text-sm text-slate-600">
                      Connectez SurveyMonkey pour importer vos enquêtes.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMigrateProvider('surveymonkey')}
                      className="mt-4 rounded-lg bg-amber-300 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-amber-400"
                    >
                      Migrer SurveyMonkey
                    </button>
                  </div>
                )}

                {((formSource === 'typeform' || formSource === 'jotform') &&
                  typeformMode === 'one') ||
                formSource === 'tally' ||
                formSource === 'paperform' ||
                formSource === 'url' ? (
                  <div>
                    <label className="text-sm font-semibold text-slate-800">
                      {formSource === 'url'
                        ? 'URL du formulaire'
                        : `URL ${formSources.find((s) => s.id === formSource)?.name}`}
                    </label>
                    <p className="mt-1 text-xs text-slate-500">
                      Assurez-vous que l’URL est publique et accessible sans connexion
                    </p>
                    <div className="relative mt-2">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                        🔗
                      </span>
                      <input
                        value={formUrl}
                        onChange={(event) => setFormUrl(event.target.value)}
                        placeholder="https://..."
                        className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-violet-400"
                      />
                    </div>

                    {(formSource === 'typeform' || formSource === 'jotform') && (
                      <div className="mt-4">
                        <p className="mb-2 text-sm font-medium text-slate-700">
                          Questions par page
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => setLayout('all')}
                            className={`rounded-xl border px-4 py-4 text-left ${
                              layout === 'all'
                                ? 'border-violet-400 text-violet-700'
                                : 'border-slate-200'
                            }`}
                          >
                            <span className="mb-2 block h-8 rounded bg-slate-200" />
                            Toutes sur une page
                          </button>
                          <button
                            type="button"
                            onClick={() => setLayout('one')}
                            className={`rounded-xl border px-4 py-4 text-left ${
                              layout === 'one'
                                ? 'border-violet-400 text-violet-700'
                                : 'border-slate-200'
                            }`}
                          >
                            <span className="mb-2 flex gap-1">
                              <span className="h-8 w-1/3 rounded bg-violet-200" />
                              <span className="h-8 w-1/3 rounded bg-violet-200" />
                              <span className="h-8 w-1/3 rounded bg-violet-200" />
                            </span>
                            Une par page
                          </button>
                        </div>
                      </div>
                    )}

                    <p className="mt-3 text-xs text-slate-500">
                      Besoin d’une migration assistée ?{' '}
                      <span className="underline">Découvrir le service concierge</span>
                    </p>
                  </div>
                ) : null}
              </div>
            )}

            {tab === 'pdf' && (
              <div>
                <label className="text-sm font-medium text-slate-700">Document à importer :</label>
                <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center hover:bg-slate-100">
                  <span className="text-3xl">📁</span>
                  <span className="mt-2 text-sm font-medium text-slate-800">
                    Glissez-déposez un fichier ou{' '}
                    <span className="underline">parcourir</span>
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) setPdfName(file.name)
                    }}
                  />
                </label>
                {pdfName ? (
                  <p className="mt-2 text-sm text-violet-700">Fichier : {pdfName}</p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPdfName('demo-formulaire.pdf')}
                    className="mt-2 text-xs text-slate-500 underline"
                  >
                    Ou essayer un PDF démo
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!canGenerate || busy}
            onClick={handleGenerate}
            className={`mx-auto mt-6 flex w-full max-w-md items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition ${
              canGenerate && !busy
                ? 'bg-violet-600 text-white hover:bg-violet-700'
                : 'cursor-not-allowed bg-slate-200 text-slate-400'
            }`}
          >
            Générer le formulaire →
          </button>
        </div>
      </div>

      {migrateProvider && (
        <ImportProviderFlow
          providerId={migrateProvider}
          onBack={() => setMigrateProvider(null)}
          onClose={() => setMigrateProvider(null)}
          onImported={(id) => {
            setMigrateProvider(null)
            finishImport(
              `Import ${importLabel(id)}`,
              `Import bulk depuis ${id}`,
            )
          }}
        />
      )}
    </div>
  )
}

function importLabel(id: ImportProviderId) {
  if (id === 'typeform') return 'Typeform'
  if (id === 'jotform') return 'Jotform'
  if (id === 'surveymonkey') return 'SurveyMonkey'
  return 'Google Forms'
}
