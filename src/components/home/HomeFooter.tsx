import { Link } from 'react-router-dom'

// Liste des liens affichés dans le footer pour la navigation légale et de contact
const footerLinks = [
  { to: '/cgv', label: 'CGV' },
  { to: '/cgu', label: 'CGU' },
  { to: '/mentions-legales', label: 'Mentions Légales' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Politique de confidentialité' },
] as const

// Composant pied de page (footer) commun à l'ensemble du site
export function HomeFooter() {
  return (
    <footer
      className="w-full bg-black py-8"
      style={{ backgroundColor: '#07090d', color: '#ffffff' }}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between md:px-8">
        {/* Navigation : génération dynamique des liens à partir de la liste footerLinks */}
        <nav className="flex flex-wrap items-center gap-8">
          {footerLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm font-medium text-white/70 transition hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Texte de copyright */}
        <p className="shrink-0 text-sm text-white/70 md:text-right">
          © 2026 AgenticForms. Tous droits réservés.
        </p>
      </div>
    </footer>
  )
}