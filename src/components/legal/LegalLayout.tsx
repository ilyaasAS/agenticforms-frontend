import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { HomeFooter } from '../home/HomeFooter'
import { HomeNavbar } from '../home/HomeNavbar'

// Définit les propriétés pour la mise en page des pages légales
type LegalLayoutProps = {
  title: string
  children: ReactNode
}

// Layout spécifique pour les pages documentaires (CGV, CGU, Mentions Légales...)
export function LegalLayout({ title, children }: LegalLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col bg-white text-slate-900 antialiased font-sans">
      {/* Barre de navigation commune */}
      <HomeNavbar loginTo="/login" signupTo="/register" />

      <div className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-6 py-12 md:px-8 md:py-16">
          {/* Lien de retour vers la page d'accueil */}
          <Link
            to="/"
            className="group mb-8 inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-900"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-4 w-4 transition group-hover:-translate-x-0.5"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            Retour à l&apos;accueil
          </Link>

          {/* Titre dynamique de la page légale */}
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">
            {title}
          </h1>

          {/* Conteneur pour le texte riche du contenu légal */}
          <div className="prose-legal mt-8 space-y-6 text-base leading-relaxed text-slate-700">
            {children}
          </div>
        </div>
      </div>

      {/* Pied de page commun */}
      <HomeFooter />
    </main>
  )
}