// Type définissant les catégories d'icônes disponibles pour les cartes
type CardIconType = 'ai' | 'analytics' | 'database'

// Données des cartes de fonctionnalités : titre, description, styles et type d'icône
const cards: Array<{
  title: string
  text: string
  color: string
  icon: CardIconType
  iconBg: string
  iconColor: string
}> = [
  {
    title: 'Génération par IA',
    text: 'Texte',
    color: 'bg-[#ff6b6b]',
    icon: 'ai',
    iconBg: 'bg-[#fff1f2]',
    iconColor: 'text-[#be123c]',
  },
  {
    title: 'Analyse détailes',
    text: 'Texte',
    color: 'bg-[#5b8cff]',
    icon: 'analytics',
    iconBg: 'bg-[#eff6ff]',
    iconColor: 'text-[#1d4ed8]',
  },
  {
    title: 'Base de donée',
    text: 'Texte',
    color: 'bg-[#7eff8a]',
    icon: 'database',
    iconBg: 'bg-[#ecfdf5]',
    iconColor: 'text-[#047857]',
  },
]

// Composant pour afficher l'icône SVG correspondante selon le type
function CardIcon({ type }: { type: CardIconType }) {
  if (type === 'ai') {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-900" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
        <circle cx="10" cy="10" r="1" fill="currentColor" stroke="none" />
        <circle cx="14" cy="10" r="1" fill="currentColor" stroke="none" />
        <path d="M9.5 14h5" />
      </svg>
    )
  }

  if (type === 'analytics') {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-900" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 19h16" />
        <rect x="6" y="11" width="2.8" height="6" rx="1" />
        <rect x="10.6" y="8" width="2.8" height="9" rx="1" />
        <rect x="15.2" y="5" width="2.8" height="12" rx="1" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-900" fill="none" stroke="currentColor" strokeWidth="1.8">
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
      <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
    </svg>
  )
}

// Section affichant les fonctionnalités clés du service
export function FeaturesSection() {
  return (
    <section className="w-full bg-white py-16">
      <div className="mx-auto w-full max-w-6xl px-6 md:px-8">
        <h2 className="text-3xl font-bold text-slate-900 md:text-4xl text-left tracking-tight">
          Nos Fonctionnalité
        </h2>

        {/* Grille Desktop (Affichée uniquement sur md et plus) */}
        <div className="mt-10 hidden grid-cols-3 gap-8 md:grid">
          {cards.map((card) => (
            <article
              key={card.title}
              className={`${card.color} min-h-[340px] rounded-2xl p-8 text-slate-900 shadow-sm`}
            >
              {/* Conteneur d'icône stylisé */}
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-xl border border-white/70 shadow-md ${card.iconBg}`}
              >
                <span className={card.iconColor}>
                  <CardIcon type={card.icon} />
                </span>
              </div>
              <div className="mt-10">
                <h3 className="text-2xl font-bold tracking-tight">{card.title}</h3>
                <p className="mt-2 text-sm text-slate-800/80 font-medium">{card.text}</p>
              </div>
            </article>
          ))}
        </div>

        {/* Liste Mobile (Masquée sur Desktop) */}
        <div className="mt-8 space-y-4 md:hidden">
          {cards.map((card) => (
            <article
              key={`${card.title}-mobile`}
              className={`${card.color} flex items-center gap-5 rounded-xl p-5 text-slate-900 shadow-xs`}
            >
              {/* Version compacte de l'icône pour mobile */}
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-white/70 shadow-sm ${card.iconBg}`}
              >
                <span className={card.iconColor}>
                  <CardIcon type={card.icon} />
                </span>
              </div>
              <div className="text-left">
                <h3 className="text-lg font-bold leading-tight">{card.title}</h3>
                <p className="text-xs text-slate-800/70 font-medium mt-0.5">{card.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}