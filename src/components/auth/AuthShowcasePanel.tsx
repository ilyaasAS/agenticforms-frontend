// Panneau décoratif affiché uniquement sur les écrans larges (lg+)
export function AuthShowcasePanel() {
  return (
    <aside className="relative hidden min-h-screen flex-1 flex-col items-center justify-center bg-black px-10 py-16 text-white lg:flex">
      <div className="flex w-full max-w-lg flex-col items-center gap-10">
        
        {/* Conteneur du mockup d'ordinateur portable */}
        <div className="relative w-full max-w-md">
          {/* Écran de l'ordinateur */}
          <div className="rounded-t-xl bg-[#2a2a2a] px-3 pt-3 pb-2 shadow-2xl">
            <div className="overflow-hidden rounded-lg border border-white/10 bg-[#f4f6fb]">
              {/* Barre supérieure style macOS avec les indicateurs de fenêtre */}
              <div className="flex items-center gap-1.5 border-b border-black/5 bg-white px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
                <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
                <span className="h-2 w-2 rounded-full bg-[#28c840]" />
              </div>
              
              {/* Contenu visuel simulant une interface de formulaire IA */}
              <div className="space-y-2 p-4">
                <div className="h-2.5 w-2/5 rounded-full bg-[#d7deea]" />
                <div className="h-16 rounded-lg border border-[#d7deea] bg-white" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-10 rounded-lg border border-[#d7deea] bg-white" />
                  <div className="h-10 rounded-lg border border-[#d7deea] bg-white" />
                </div>
                <div className="h-8 w-28 rounded-full bg-[#2563eb]" />
              </div>
            </div>
          </div>
          
          {/* Socle et charnière du laptop */}
          <div className="mx-auto h-3 w-[104%] -translate-x-[2%] rounded-b-xl bg-[#1f1f1f]" />
          <div className="mx-auto mt-1 h-1.5 w-24 rounded-full bg-[#3a3a3a]" />
        </div>

        {/* Slogan marketing : utilisation de &apos; pour l'apostrophe en JSX */}
        <p className="max-w-sm text-center text-lg font-medium leading-relaxed text-white/95 md:text-xl">
          Créez des formulaires intelligents en 10 secondes avec l&apos;IA
        </p>
      </div>
    </aside>
  )
}