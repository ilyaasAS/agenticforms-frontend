import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthField } from '../auth/AuthField'
import { HomeFooter } from '../home/HomeFooter'
import { HomeNavbar } from '../home/HomeNavbar'

// Page de contact : permet aux utilisateurs d'envoyer une demande via un formulaire
export function ContactPage() {
  // Gère la soumission du formulaire (pour l'instant, prévient le comportement par défaut)
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
  }

  return (
    <main className="flex min-h-screen flex-col bg-white text-black antialiased font-sans">
      <HomeNavbar loginTo="/login" signupTo="/register" />

      <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-10 md:px-16 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          {/* Lien pour revenir à la page d'accueil */}
          <Link
            to="/"
            className="group mb-10 inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-900"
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

          <h1 className="text-center text-2xl font-semibold tracking-tight md:text-3xl">
            Contact
          </h1>

          <div className="mt-8 space-y-4">
            <p className="text-center text-sm text-black/70">
              Une question ? Envoyez-nous un message, nous vous répondrons rapidement.
            </p>

            {/* Formulaire de contact */}
            <form className="space-y-4" onSubmit={handleSubmit}>
              <AuthField id="name" label="Nom" />
              <AuthField id="email" label="Email" type="email" />
              <AuthField id="subject" label="Objet" />
              {/* Zone de texte multiligne pour le corps du message */}
              <textarea
                id="message"
                name="message"
                rows={5}
                placeholder="Message"
                className="w-full resize-y rounded-2xl border border-black/15 bg-white px-5 py-3.5 text-sm text-black outline-none transition placeholder:text-black/45 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              />

              {/* Bouton de soumission */}
              <button
                type="submit"
                className="w-full rounded-full bg-[#2563eb] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
              >
                Envoyer
              </button>
            </form>
          </div>
        </div>
      </div>

      <HomeFooter />
    </main>
  )
}