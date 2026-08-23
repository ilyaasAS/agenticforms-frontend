import { SHOW_DASHBOARD_HERO } from './cdaUiFlags'
import { creationTypes, promptPlaceholders } from './dashboardData'
import { DatabaseHeroToolbar, DefaultHeroToolbar } from './DashboardHeroToolbar'
import { useHeroPrompt } from './HeroPromptContext'
import { useCreateFlow } from './create/CreateFlowContext'

export function DashboardHero() {
  const { selectedType, prompt, setPrompt, selectHeroType, promptRef } = useHeroPrompt()
  const { openFormModal } = useCreateFlow()
  if (!SHOW_DASHBOARD_HERO) {
    return null
  }

  const handleTypeChange = (type: (typeof creationTypes)[number]) => {
    selectHeroType(type)
    if (type === 'Formulaire') {
      openFormModal()
    }
  }

  const isDatabaseMode = selectedType === 'Base de donnée'

  return (
    <section
      id="dashboard-hero"
      className="hidden scroll-mt-6 bg-[#2563eb] px-6 py-10 lg:block lg:px-10 lg:py-12"
    >
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-2xl font-semibold text-white md:text-3xl">
          Que souhaitez-vous créer ?
        </h1>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {creationTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => handleTypeChange(type)}
              className={`relative rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                selectedType === type
                  ? 'border-white bg-white text-[#2563eb]'
                  : 'border-white/70 text-white hover:border-white hover:bg-white/10'
              }`}
            >
              {type}
              {type === 'Formulaire' ? (
                <span className="absolute -right-2 -top-2 rounded-full bg-violet-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  New
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {selectedType !== 'Formulaire' ? (
          <div className="mt-6 overflow-hidden rounded-xl bg-white text-left shadow-lg">
            <textarea
              id="dashboard-hero-prompt"
              key={selectedType}
              ref={promptRef}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={4}
              className="w-full resize-none border-0 px-5 py-4 text-sm text-slate-700 outline-none placeholder:text-slate-400"
              placeholder={promptPlaceholders[selectedType]}
            />

            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              {isDatabaseMode ? <DatabaseHeroToolbar /> : <DefaultHeroToolbar />}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
