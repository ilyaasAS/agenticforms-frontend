import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import {
  formThemes,
  getTheme,
  searchThemeImages,
  type FormThemeId,
  type ThemeAiImage,
} from './formData'
import { useFormEditor } from './FormEditorContext'
import { ComingSoonBadge } from '../create/ComingSoonGate'
import { SHOW_AI_FEATURES } from '../cdaUiFlags'

type ThemeMode = 'preset' | 'ai'

export function FormThemePage() {
  const navigate = useNavigate()
  const { createFormOnApi, isSaving } = useFormEditor()
  const { activeWorkspaceId, canUpdateWorkspace } = useWorkspace()
  const [mode, setMode] = useState<ThemeMode>('preset')
  const [selectedTheme, setSelectedTheme] = useState<FormThemeId>('dark')
  const [imageQuery, setImageQuery] = useState('')
  const [selectedImage, setSelectedImage] = useState<ThemeAiImage | null>(null)
  const [error, setError] = useState<string | null>(null)

  const theme = getTheme(selectedTheme)
  const images = useMemo(() => searchThemeImages(imageQuery), [imageQuery])

  const handleCreate = async () => {
    if (!canUpdateWorkspace) {
      setError('Vous n’avez pas les droits pour créer un formulaire dans cet espace.')
      return
    }
    if (activeWorkspaceId == null) {
      setError('Aucun espace de travail actif.')
      return
    }

    setError(null)
    const backgroundImage = mode === 'ai' ? selectedImage?.url ?? null : null
    const themeId = mode === 'ai' ? 'dark' : selectedTheme

    try {
      const form = await createFormOnApi({
        title: 'Mon formulaire',
        themeId,
        backgroundImage,
      })
      navigate(`/dashboard/forms/${form.id_form}/edit`)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    }
  }

  const canCreate =
    (mode === 'preset' || selectedImage !== null) &&
    !isSaving &&
    activeWorkspaceId != null &&
    canUpdateWorkspace

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 font-sans">
      <div className="flex h-[min(900px,95vh)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              aria-label="Retour"
            >
              ←
            </button>
            <h1 className="text-lg font-semibold text-slate-900">Choisir un thème</h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </header>

        {error && (
          <div className="border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          <aside className="w-64 shrink-0 overflow-y-auto border-r border-slate-100 p-4">
            <button
              type="button"
              disabled={!SHOW_AI_FEATURES}
              title={!SHOW_AI_FEATURES ? 'Bientôt disponible' : undefined}
              aria-label={!SHOW_AI_FEATURES ? 'Créer un thème avec l’IA — bientôt disponible' : undefined}
              onClick={() => {
                if (!SHOW_AI_FEATURES) return
                setMode('ai')
                setSelectedImage(null)
              }}
              className={`mb-4 flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                !SHOW_AI_FEATURES
                  ? 'cursor-not-allowed border-slate-200 text-slate-400'
                  : mode === 'ai'
                    ? 'border-violet-500 bg-violet-50 text-violet-700 ring-2 ring-violet-200'
                    : 'border-violet-300 text-violet-700 hover:bg-violet-50'
              }`}
            >
              {!SHOW_AI_FEATURES ? <ComingSoonBadge /> : null}
              <span>✦ Créer un thème avec l&apos;IA</span>
            </button>

            <div className="space-y-3">
              {formThemes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMode('preset')
                    setSelectedTheme(item.id)
                    setSelectedImage(null)
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    mode === 'preset' && selectedTheme === item.id
                      ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="mb-2 text-sm font-semibold text-slate-900">{item.name}</p>
                  <div
                    className="rounded-lg p-3"
                    style={{ backgroundColor: item.canvasBg, color: item.textColor }}
                  >
                    <div
                      className="mb-2 rounded border px-2 py-1.5 text-[10px]"
                      style={{
                        backgroundColor: item.inputBg,
                        borderColor: item.inputBorder,
                        color: item.mutedColor,
                      }}
                    >
                      Texte
                    </div>
                    <div
                      className="inline-block rounded px-2 py-1 text-[10px] font-medium"
                      style={{ backgroundColor: item.buttonBg, color: item.buttonText }}
                    >
                      Bouton
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          <main className="flex min-w-0 flex-1 flex-col bg-slate-50">
            {mode === 'ai' ? (
              selectedImage ? (
                <div className="flex flex-1 flex-col items-center justify-center p-6">
                  <button
                    type="button"
                    onClick={() => setSelectedImage(null)}
                    className="mb-4 self-start rounded-full bg-white px-3 py-1.5 text-sm text-slate-600 shadow-sm transition hover:bg-slate-100"
                  >
                    ← Retour
                  </button>
                  <div className="flex w-full max-w-md flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                    <span className="mb-3 text-3xl" aria-hidden="true">
                      🖌️
                    </span>
                    <h2 className="text-base font-semibold text-slate-900">
                      Un thème sera généré à partir de cette image
                    </h2>
                    <img
                      src={selectedImage.url}
                      alt={selectedImage.alt}
                      className="mt-5 h-48 w-full rounded-xl object-cover"
                    />
                    <div className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-left">
                      <div className="mb-2 rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-500">
                        Texte
                      </div>
                      <div className="inline-block rounded bg-[#2563eb] px-2 py-1 text-xs font-medium text-white">
                        Bouton
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-slate-500">
                      Créez le formulaire pour continuer
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-0 flex-1 flex-col p-6">
                  <p className="mb-4 text-sm text-slate-600">
                    Un thème sera généré à partir de votre sélection
                  </p>
                  <div className="relative mb-2">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      🔍
                    </span>
                    <input
                      value={imageQuery}
                      onChange={(event) => setImageQuery(event.target.value)}
                      placeholder="Rechercher des images"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                    />
                  </div>
                  <p className="mb-4 text-xs text-slate-400">Images inspirées d&apos;Unsplash</p>

                  <div className="min-h-0 flex-1 overflow-y-auto">
                    {images.length === 0 ? (
                      <p className="py-10 text-center text-sm text-slate-500">
                        Aucune image trouvée pour « {imageQuery} ».
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {images.map((image) => (
                          <button
                            key={image.id}
                            type="button"
                            onClick={() => setSelectedImage(image)}
                            className="group overflow-hidden rounded-xl border border-slate-200 transition hover:border-violet-400 hover:shadow-md"
                          >
                            <img
                              src={image.thumb}
                              alt={image.alt}
                              className="aspect-[4/3] w-full object-cover transition group-hover:scale-[1.02]"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            ) : (
              <div className="flex flex-1 items-center justify-center p-6">
                <div
                  className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 shadow-lg"
                  style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
                >
                  <div
                    className="flex items-center gap-1.5 border-b px-3 py-2"
                    style={{ borderColor: theme.inputBorder }}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="space-y-5 p-6">
                    <div>
                      <h2 className="text-xl font-semibold">Exemple de formulaire</h2>
                      <p className="mt-1 text-sm" style={{ color: theme.mutedColor }}>
                        Créez un formulaire pour commencer.
                      </p>
                    </div>
                    <div>
                      <p className="mb-2 text-sm font-medium">Quel est votre email ? *</p>
                      <div
                        className="rounded-lg border px-3 py-2.5 text-sm"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.inputBorder,
                          color: theme.mutedColor,
                        }}
                      >
                        email@exemple.fr
                      </div>
                    </div>
                    <div>
                      <p className="mb-2 text-sm font-medium">Souhaitez-vous vous abonner ?</p>
                      <div className="flex gap-2">
                        {['A Oui', 'B Non'].map((option) => (
                          <span
                            key={option}
                            className="rounded-lg border px-3 py-2 text-sm"
                            style={{ borderColor: theme.inputBorder }}
                          >
                            {option}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="rounded-lg px-4 py-2.5 text-sm font-semibold"
                      style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
                    >
                      Envoyer le formulaire
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>

        <footer className="flex justify-end border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            disabled={!canCreate}
            onClick={() => void handleCreate()}
            className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isSaving ? 'Création…' : 'Créer le formulaire →'}
          </button>
        </footer>
      </div>
    </div>
  )
}
