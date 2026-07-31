import { Link } from 'react-router-dom'

// Définit les propriétés attendues par le bouton : 
// l'URL de destination, le texte à afficher et les classes additionnelles optionnelles.
type PrimaryCtaButtonProps = {
  to: string
  label: string
  className?: string
}

// Composant de bouton d'action principal (Call-to-Action) 
// qui utilise le système de navigation interne de React Router.
export function PrimaryCtaButton({
  to,
  label,
  className = '',
}: PrimaryCtaButtonProps) {
  return (
    <Link
      to={to}
      // Fusion dynamique des classes de base (style par défaut) et des classes personnalisées
      className={[
        'inline-flex items-center justify-center rounded-xl px-7 py-4 text-base font-semibold',
        'bg-[#1e5eff] text-white shadow-sm transition-all duration-200 hover:bg-[#124be3]',
        // Styles pour garantir une bonne accessibilité lors de la navigation au clavier
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5eff] focus-visible:ring-offset-2',
        className,
      ].join(' ')}
    >
      {label}
    </Link>
  )
}