import { useMemo, useState } from 'react'
import type { FormPage, FormQuestion } from '../forms/formData'

export type FormTemplate = {
  id: string
  title: string
  description: string
  category: 'popular' | 'hr' | 'events' | 'business'
  previewBg: string
  previewAccent: string
  coverTitle: string
  coverSubtitle: string
  cta: string
  pages: { title: string; questions: string[] }[]
}

export const formTemplates: FormTemplate[] = [
  {
    id: 'rsvp',
    title: 'Modèle RSVP',
    description: 'Un formulaire RSVP pour recueillir les confirmations de présence…',
    category: 'popular',
    previewBg: '#0f2744',
    previewAccent: '#f5b942',
    coverTitle: 'Holiday Work Party RSVP',
    coverSubtitle: '12/20/25 (6:00PM - 11:00PM)',
    cta: "I'm ready to RSVP ✔",
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'Infos de base',
        questions: ['Quel est votre nom ?', 'Pourrez-vous assister ?'],
      },
      {
        title: 'Contact',
        questions: ['Adresse e-mail', 'Numéro de téléphone'],
      },
      {
        title: 'Invités',
        questions: ['Combien d’invités amenez-vous ?'],
      },
      {
        title: 'Hébergement',
        questions: ['Avez-vous besoin d’un hébergement ?'],
      },
    ],
  },
  {
    id: 'newsletter',
    title: 'Inscription newsletter',
    description: 'Formulaire d’inscription à une newsletter hebdomadaire…',
    category: 'popular',
    previewBg: '#111827',
    previewAccent: '#14b8a6',
    coverTitle: 'Sign up for the Weekly Newsletter',
    coverSubtitle: 'Recevez nos actus chaque semaine',
    cta: 'Complete sign up ✔',
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'Inscription',
        questions: ['Adresse e-mail', 'Souhaitez-vous des rappels SMS ?'],
      },
    ],
  },
  {
    id: 'quote',
    title: 'Demande de devis',
    description: 'Formulaire de demande de prix pour un projet ou un service…',
    category: 'business',
    previewBg: '#fce7f3',
    previewAccent: '#ef4444',
    coverTitle: 'Price quote request',
    coverSubtitle: 'PRINT STUDIO',
    cta: 'Get your price quote',
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'Projet',
        questions: ['Décrivez votre projet', 'Budget estimé', 'Délai souhaité'],
      },
    ],
  },
  {
    id: 'emergency',
    title: 'Contact d’urgence',
    description: 'Collectez les contacts d’urgence des employés…',
    category: 'hr',
    previewBg: '#f8fafc',
    previewAccent: '#2563eb',
    coverTitle: 'Emergency Contact Information',
    coverSubtitle: 'Vos contacts en cas d’urgence',
    cta: 'Continue',
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'Contacts',
        questions: ['Nom', 'Relation', 'Téléphone', 'E-mail'],
      },
    ],
  },
  {
    id: 'registration',
    title: 'Inscription en ligne',
    description: 'Formulaire d’inscription en ligne pour un événement ou un service…',
    category: 'events',
    previewBg: '#020617',
    previewAccent: '#22c55e',
    coverTitle: 'Register with us online!',
    coverSubtitle: 'Focus Photography',
    cta: 'Start',
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'Inscription',
        questions: ['Nom complet', 'E-mail', 'Téléphone'],
      },
    ],
  },
  {
    id: 'sports',
    title: 'Inscription ligue sportive',
    description: 'Feuille d’inscription pour une ligue ou des essais sportifs…',
    category: 'events',
    previewBg: '#0b1220',
    previewAccent: '#f59e0b',
    coverTitle: 'Sign up for the Rockets sports league',
    coverSubtitle: 'Tryouts start September 20th',
    cta: 'Sign up',
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'Joueur',
        questions: ['Nom', 'Âge', 'Position préférée'],
      },
    ],
  },
  {
    id: 'job',
    title: 'Candidature emploi',
    description: 'Formulaire de candidature multi-champs pour le recrutement…',
    category: 'hr',
    previewBg: '#f1f5f9',
    previewAccent: '#0f172a',
    coverTitle: 'Job Application',
    coverSubtitle: 'AB Technologies',
    cta: 'Apply now',
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'Candidat',
        questions: ['Nom', 'E-mail', 'Poste visé', 'Expérience'],
      },
    ],
  },
  {
    id: 'wedding',
    title: 'RSVP mariage',
    description: 'Ce RSVP mariage capture les infos invités, allergie…',
    category: 'events',
    previewBg: '#fff7ed',
    previewAccent: '#ec4899',
    coverTitle: 'Please join us for our wedding',
    coverSubtitle: 'Catherine & Robert — July 15th, 2025',
    cta: 'RSVP',
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'RSVP',
        questions: ['Nom', 'Présence', 'Nombre d’invités'],
      },
    ],
  },
  {
    id: 'testimonial',
    title: 'Témoignage',
    description: 'Collectez des retours clients et témoignages produit…',
    category: 'business',
    previewBg: '#111827',
    previewAccent: '#a855f7',
    coverTitle: 'Want to provide a testimonial?',
    coverSubtitle: 'Votre avis compte',
    cta: "I'm ready to give feedback!",
    pages: [
      { title: 'Couverture', questions: [] },
      {
        title: 'Avis',
        questions: ['Votre nom', 'Note', 'Votre témoignage'],
      },
    ],
  },
]

type ImportTemplateModalProps = {
  onBack: () => void
  onClose: () => void
  onUseTemplate: (template: FormTemplate) => void
}

function TemplatePreviewCard({ template }: { template: FormTemplate }) {
  return (
    <div
      className="flex h-36 flex-col items-center justify-center rounded-t-xl px-4 text-center"
      style={{ background: template.previewBg, color: template.previewBg === '#f8fafc' || template.previewBg === '#fce7f3' || template.previewBg === '#fff7ed' || template.previewBg === '#f1f5f9' ? '#0f172a' : '#fff' }}
    >
      <p className="line-clamp-2 text-sm font-bold leading-snug">{template.coverTitle}</p>
      <p className="mt-1 line-clamp-1 text-[11px] opacity-80">{template.coverSubtitle}</p>
      <span
        className="mt-3 rounded-md px-3 py-1 text-[11px] font-semibold text-slate-900"
        style={{ background: template.previewAccent }}
      >
        {template.cta}
      </span>
    </div>
  )
}

export function buildPagesFromTemplate(template: FormTemplate): FormPage[] {
  const pages: FormPage[] = template.pages.map((page, pageIndex) => {
    const questions: FormQuestion[] = page.questions.map((texte_question, index) => ({
      id_question: Date.now() + pageIndex * 100 + index,
      texte_question,
      type_question: texte_question.toLowerCase().includes('mail')
        ? 'email'
        : texte_question.toLowerCase().includes('pourrez') ||
            texte_question.toLowerCase().includes('présence') ||
            texte_question.toLowerCase().includes('besoin')
          ? 'choix_unique'
          : 'texte',
      ordre: index + 1,
      required: index === 0,
      options:
        texte_question.toLowerCase().includes('pourrez') ||
        texte_question.toLowerCase().includes('présence') ||
        texte_question.toLowerCase().includes('besoin')
          ? ['Oui', 'Non']
          : undefined,
    }))

    if (pageIndex === 0) {
      return {
        id: 'cover',
        type: 'cover' as const,
        title: 'Couverture',
        description: `${template.coverTitle} — ${template.coverSubtitle}`,
        questions: [],
      }
    }

    return {
      id: `form-${pageIndex}`,
      type: 'form' as const,
      title: page.title,
      description: '',
      questions,
    }
  })

  pages.push({
    id: 'ending',
    type: 'ending',
    title: 'Fin',
    description: 'Merci pour votre réponse.',
    questions: [],
  })

  return pages
}

export function ImportTemplateModal({
  onBack,
  onClose,
  onUseTemplate,
}: ImportTemplateModalProps) {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [previewStep, setPreviewStep] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return formTemplates
    return formTemplates.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q),
    )
  }, [query])

  const selected = formTemplates.find((item) => item.id === selectedId) ?? null

  if (selected) {
    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
        onClick={onClose}
      >
        <div
          className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <button
              type="button"
              onClick={() => {
                setSelectedId(null)
                setPreviewStep(0)
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Retour"
            >
              ←
            </button>
            <h2 className="text-base font-semibold text-slate-900">{selected.title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              aria-label="Fermer"
            >
              ✕
            </button>
          </div>

          <div className="grid min-h-0 flex-1 gap-4 overflow-hidden p-5 md:grid-cols-[140px_1fr]">
            <div className="space-y-2 overflow-y-auto">
              {selected.pages.slice(0, 3).map((page, index) => (
                <button
                  key={page.title}
                  type="button"
                  onClick={() => setPreviewStep(index)}
                  className={`w-full overflow-hidden rounded-lg border text-left ${
                    previewStep === index ? 'border-sky-500' : 'border-slate-200'
                  }`}
                >
                  <div
                    className="h-20 px-2 py-3 text-[10px]"
                    style={{
                      background: selected.previewBg,
                      color:
                        selected.previewBg === '#f8fafc' ||
                        selected.previewBg === '#fce7f3' ||
                        selected.previewBg === '#fff7ed' ||
                        selected.previewBg === '#f1f5f9'
                          ? '#0f172a'
                          : '#fff',
                    }}
                  >
                    {index === 0 ? (
                      <>
                        <p className="font-semibold leading-tight">{selected.coverTitle}</p>
                        <p className="mt-1 opacity-80">{selected.coverSubtitle}</p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold">{page.questions[0]}</p>
                        <p className="mt-1 opacity-70">{page.questions[1] ?? page.title}</p>
                      </>
                    )}
                  </div>
                </button>
              ))}
            </div>

            <div
              className="flex min-h-[360px] flex-col items-center justify-center rounded-xl px-8 text-center"
              style={{
                background: selected.previewBg,
                color:
                  selected.previewBg === '#f8fafc' ||
                  selected.previewBg === '#fce7f3' ||
                  selected.previewBg === '#fff7ed' ||
                  selected.previewBg === '#f1f5f9'
                    ? '#0f172a'
                    : '#fff',
              }}
            >
              {previewStep === 0 ? (
                <>
                  <p className="text-xs font-semibold tracking-wide opacity-80">AVERY Investments</p>
                  <h3 className="mt-6 max-w-md text-3xl font-bold leading-tight">
                    {selected.coverTitle}
                  </h3>
                  <p className="mt-3 text-sm opacity-80">{selected.coverSubtitle}</p>
                  <span
                    className="mt-8 rounded-lg px-5 py-2.5 text-sm font-semibold text-slate-900"
                    style={{ background: selected.previewAccent }}
                  >
                    {selected.cta}
                  </span>
                </>
              ) : (
                <>
                  <h3 className="text-2xl font-bold">
                    {selected.pages[previewStep]?.questions[0] ?? selected.pages[previewStep]?.title}
                  </h3>
                  <div className="mt-6 w-full max-w-sm space-y-2 text-left">
                    {(selected.pages[previewStep]?.questions.slice(1) ?? []).map((q) => (
                      <div key={q} className="rounded-lg bg-white/10 px-3 py-2 text-sm">
                        {q}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              onClick={() => onUseTemplate(selected)}
              className="rounded-lg bg-amber-300 px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-amber-400"
            >
              Utiliser ce modèle →
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Retour"
          >
            ←
          </button>
          <h2 className="text-base font-semibold text-slate-900">Choisir un modèle</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <button
            type="button"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700"
          >
            Les plus populaires ({formTemplates.length}) ▾
          </button>
          <div className="relative w-full max-w-xs">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher des modèles"
              className="w-full rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-sm outline-none focus:border-sky-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => setSelectedId(template.id)}
              className="overflow-hidden rounded-xl border border-slate-200 text-left transition hover:border-slate-300 hover:shadow-md"
            >
              <TemplatePreviewCard template={template} />
              <div className="px-3 py-3">
                <p className="text-sm font-semibold text-slate-900">{template.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{template.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
