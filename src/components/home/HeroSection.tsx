import { PrimaryCtaButton } from './PrimaryCtaButton'

// Définit les propriétés pour la section Héro : lien de destination pour l'inscription
type HeroSectionProps = {
  authTo: string
}

// Section principale de la page d'accueil (Hero Section) : accroche marketing et CTA
export function HeroSection({ authTo }: HeroSectionProps) {
  return (
    <section className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 py-12 md:grid-cols-2 md:px-8 md:py-16 bg-white">
      {/* Colonne Gauche : Titre accrocheur et bouton d'appel à l'action */}
      <div className="space-y-6 text-center md:text-left">
        <h1 className="text-4xl font-bold leading-tight text-slate-900 md:text-5xl lg:text-6xl tracking-tight">
          Créez des formulaires intelligents en 10 secondes avec l'IA
        </h1>

        {/* Sous-titre adapté selon la taille d'écran */}
        <p className="hidden text-lg text-slate-600 md:block font-medium">
          Créer un formulaire de satisfaction
        </p>
        <p className="text-base text-slate-600 md:hidden font-medium">
          Créer un formulaire de satisfaction
        </p>

        {/* Bouton d'action principal */}
        <div className="pt-2 md:text-left text-center">
          <PrimaryCtaButton
            to={authTo}
            label="Créer un formulaire gratuitement"
            className="rounded bg-[#2563eb] hover:bg-blue-700 font-semibold px-6 py-3.5"
          />
        </div>
      </div>

      {/* Colonne Droite : Représentation visuelle (mockup) d'un ordinateur portable */}
      <div className="flex w-full justify-center">
        <div className="relative w-full max-w-md aspect-[16/10] bg-slate-800 rounded-t-xl border-4 border-slate-700 p-2 shadow-2xl flex items-center justify-center text-white text-xs font-mono">
          {/* Écran de simulation de l'interface */}
          <div className="w-full h-full bg-slate-900 rounded p-2 flex flex-col gap-2">
            <div className="border-b border-slate-700 pb-1 flex justify-between items-center text-[10px]">
              <span>✉ AgenticForms</span>
              <span className="bg-[#2563eb] px-1.5 py-0.5 rounded text-[8px]">Construire</span>
            </div>
            <div className="flex-1 flex items-center justify-center border border-dashed border-slate-700 rounded bg-slate-950 text-slate-500 text-center p-2 text-[10px]">
              Que souhaitez-vous créer ?
            </div>
          </div>
          {/* Socle inférieur de l'ordinateur */}
          <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-[112%] h-2.5 bg-slate-500 rounded-b-lg shadow-md"></div>
        </div>
      </div>
    </section>
  )
}