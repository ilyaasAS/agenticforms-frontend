import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useFormEditor } from '../forms/FormEditorContext'
import type { FormQuestion } from '../forms/formData'
import { ComingSoonGate } from './ComingSoonGate'

/** false = accès bloqué (UI Bientôt). Le code de la page est conservé. */
const PDF_IMPORT_ENABLED = false

export function PdfToFormPage() {
  const navigate = useNavigate()
  const { createFormOnApi } = useFormEditor()
  const [fileName, setFileName] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate() {
    if (!fileName || busy) return
    setBusy(true)
    setError(null)
    const title = fileName.replace(/\.pdf$/i, '') || 'Formulaire PDF'
    const questions: FormQuestion[] = [
      {
        id_question: Date.now(),
        texte_question: 'Nom complet',
        type_question: 'texte',
        ordre: 1,
        required: true,
      },
      {
        id_question: Date.now() + 1,
        texte_question: 'Adresse e-mail',
        type_question: 'email',
        ordre: 2,
        required: true,
      },
      {
        id_question: Date.now() + 2,
        texte_question: 'Informations complémentaires',
        type_question: 'texte',
        ordre: 3,
        required: false,
      },
    ]
    try {
      const form = await createFormOnApi({
        title,
        themeId: 'light',
        prompt_ia: `Créé via import PDF: ${fileName}`,
        id_agent: 1,
        description: `Importé depuis ${fileName}`,
        questions,
      })
      navigate(`/dashboard/forms/${form.id_form}/edit?rename=1`)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
      setBusy(false)
    }
  }

  if (!PDF_IMPORT_ENABLED) {
    return (
      <ComingSoonGate
        title="PDF → Formulaire"
        description="L’import PDF sera disponible bientôt. Le code existant est conservé."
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

      <div className="relative mx-auto max-w-5xl px-4 py-10">
        <p className="text-sm text-slate-400">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="hover:text-white"
          >
            🏠 Builder IA
          </button>{' '}
          &gt; PDF vers formulaire
        </p>

        <h1 className="mt-6 text-3xl font-bold sm:text-4xl">
          <span className="mr-2">📄</span>
          <span className="text-violet-300">PDF</span> vers formulaire en ligne
        </h1>
        <p className="mt-2 text-slate-400">
          Transformez votre PDF ou document en formulaire en ligne facile à utiliser
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <p className="text-sm text-slate-300">Document à importer :</p>
            <label className="mt-3 flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-black/20 px-4 py-8 text-center hover:bg-black/30">
              <span className="text-4xl">📁</span>
              <span className="mt-3 text-sm font-medium">
                Glissez-déposez un fichier ou{' '}
                <span className="underline">parcourir</span>
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) setFileName(file.name)
                }}
              />
            </label>
            {fileName ? (
              <p className="mt-3 text-sm text-violet-300">Fichier sélectionné : {fileName}</p>
            ) : (
              <button
                type="button"
                onClick={() => setFileName('demo-formulaire.pdf')}
                className="mt-3 text-sm text-slate-400 underline"
              >
                Ou essayer un PDF démo
              </button>
            )}

            <button
              type="button"
              disabled={!fileName || busy}
              onClick={() => void handleGenerate()}
              className={`mt-6 w-full rounded-xl px-4 py-3 text-sm font-semibold ${
                fileName && !busy
                  ? 'bg-violet-600 text-white hover:bg-violet-700'
                  : 'cursor-not-allowed bg-white/10 text-slate-500'
              }`}
            >
              {busy ? 'Création…' : 'Générer le formulaire →'}
            </button>
            {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
          </div>

          <div className="space-y-3">
            {[
              {
                n: '1',
                title: 'Importez votre PDF ou document',
                desc: 'Glissez-déposez ou parcourez pour sélectionner un fichier',
              },
              {
                n: '2',
                title: 'Personnalisez le formulaire généré',
                desc: 'Ajoutez des pages, validez les réponses et appliquez votre marque',
              },
              {
                n: '3',
                title: 'Publiez et partagez votre formulaire',
                desc: 'Chaque soumission génère un PDF rempli',
              },
            ].map((step) => (
              <div
                key={step.n}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 text-sm font-semibold">
                    {step.n}
                  </span>
                  <div>
                    <p className="font-semibold text-white">{step.title}</p>
                    <p className="mt-1 text-sm text-slate-400">{step.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
