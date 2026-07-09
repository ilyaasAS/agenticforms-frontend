import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AgenticFormsLogo } from './AgenticFormsLogo'

type HomeNavbarProps = {
  loginTo: string
  signupTo: string
}

export function HomeNavbar({ loginTo, signupTo }: HomeNavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const closeMenu = () => setIsMenuOpen(false)

  return (
    <header
      className="w-full bg-black"
      style={{ backgroundColor: '#000000', color: '#ffffff' }}
    >
      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 md:px-8">
        <Link to="/" className="flex items-center gap-3.5 hover:opacity-90">
          <AgenticFormsLogo />
          <span className="text-xl font-semibold tracking-tight md:text-[30px]">
            AgenticForms
          </span>
        </Link>

        {/* Boutons Desktop */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to={loginTo}
            className="rounded bg-[#2563eb] px-5 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Se connecter
          </Link>
          <Link
            to={signupTo}
            className="rounded bg-[#10b981] px-5 py-2 text-sm font-medium text-white transition hover:bg-emerald-600"
          >
            S'inscrire
          </Link>
        </div>

        {/* Burger Mobile */}
        <button
          className="flex flex-col gap-1.5 p-1 md:hidden"
          aria-label="Menu"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((value) => !value)}
          type="button"
        >
          <span className="h-0.5 w-6 bg-white" />
          <span className="h-0.5 w-6 bg-white" />
          <span className="h-0.5 w-6 bg-white" />
        </button>
      </nav>

      {isMenuOpen && (
        <div className="border-t border-white/10 bg-black md:hidden">
          <div className="mx-auto flex w-full max-w-6xl flex-col px-6 py-3">
            <Link
              to="/"
              onClick={closeMenu}
              className="rounded px-2 py-2 text-base text-white/90 transition hover:bg-white/10 hover:text-white"
            >
              Accueil
            </Link>
            <Link
              to={loginTo}
              onClick={closeMenu}
              className="rounded px-2 py-2 text-base text-white/90 transition hover:bg-white/10 hover:text-white"
            >
              Connexion
            </Link>
            <Link
              to={signupTo}
              onClick={closeMenu}
              className="rounded px-2 py-2 text-base text-white/90 transition hover:bg-white/10 hover:text-white"
            >
              Inscription
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}