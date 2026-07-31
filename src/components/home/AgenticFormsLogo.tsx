type AgenticFormsLogoProps = {
  className?: string
}

export function AgenticFormsLogo({ className = 'h-12 w-12' }: AgenticFormsLogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-label="Logo AgenticForms"
      role="img"
      className={className}
    >
      {/* Définition des gradients pour donner du relief et de la profondeur */}
      <defs>
        <linearGradient id="afg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#111827" />
          <stop offset="1" stopColor="#0b1220" />
        </linearGradient>
        <linearGradient id="afb" x1="10" y1="8" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3b82f6" />
          <stop offset="1" stopColor="#0052cc" />
        </linearGradient>
      </defs>

      {/* Fond sombre arrondi avec une bordure subtile */}
      <rect x="4" y="4" width="40" height="40" rx="12" fill="url(#afg)" />
      <rect x="4.75" y="4.75" width="38.5" height="38.5" rx="11.25" fill="none" stroke="rgba(255,255,255,0.2)" />

      {/* Structure interne : représentation stylisée d'un document formulaire */}
      <rect x="10" y="10" width="28" height="28" rx="7" fill="#f8fafc" />
      <path d="M14.5 16h19" stroke="#111827" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M14.5 21h14.5" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M14.5 26h11.5" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="14.5" y="30" width="9.5" height="4" rx="2" fill="url(#afb)" />

      {/* Badge IA : élément visuel signifiant l'intelligence artificielle */}
      <rect x="24.8" y="24.8" width="14.6" height="14.6" rx="3.8" fill="url(#afb)" />
      <rect x="25.4" y="25.4" width="13.4" height="13.4" rx="3.2" fill="none" stroke="rgba(255,255,255,0.5)" />
      <text
        x="32.55"
        y="32.35"
        fill="#ffffff"
        fontSize="4.4"
        fontWeight="800"
        letterSpacing="0"
        fontFamily="Inter, Arial, sans-serif"
        textAnchor="middle"
        dominantBaseline="middle"
      >
        IA
      </text>

      {/* Éléments décoratifs : points de connexion pour symboliser le réseau IA */}
      <path
        d="M26.2 24.8v-1.4M29.6 24.8v-1.4M33 24.8v-1.4M36.4 24.8v-1.4M26.2 39.4v1.4M29.6 39.4v1.4M33 39.4v1.4M36.4 39.4v1.4M24.8 26.2h-1.4M24.8 29.6h-1.4M24.8 33h-1.4M24.8 36.4h-1.4M39.4 26.2h1.4M39.4 29.6h1.4M39.4 33h1.4M39.4 36.4h1.4"
        stroke="#bfdbfe"
        strokeWidth="0.85"
        strokeLinecap="round"
      />
    </svg>
  )
}