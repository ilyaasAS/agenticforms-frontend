const CALENDLY_LOGIN_URL = 'https://calendly.com/app/login'

export function CalendlySwitchAccountPage() {
  function openCalendlyLogin() {
    window.open(CALENDLY_LOGIN_URL, '_blank', 'noopener,noreferrer')
  }

  function connectOtherAccount() {
    window.location.replace('/api/v1/integrations/calendly/authorize?switch=1')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-10 text-center">
      <p className="text-base font-semibold text-slate-900">Connecter un autre compte Calendly</p>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
        Calendly n’a pas de bouton « changer de compte » pour les applis. Tant que tu restes
        connecté dans ce navigateur, l’OAuth reprend automatiquement le premier compte.
      </p>
      <ol className="mt-4 max-w-sm list-decimal space-y-1 pl-5 text-left text-sm leading-relaxed text-slate-600">
        <li>Ouvre le login Calendly.</li>
        <li>Si tu es déjà connecté : photo en haut à droite → <strong>Log out</strong>.</li>
        <li>
          Après déconnexion, Calendly affiche souvent sa page d’accueil : clique{' '}
          <strong>Log In</strong> avec l’autre compte. Si Google s’affiche, choisis « Utiliser un
          autre compte ».
        </li>
        <li>Reviens ici, puis Relier AgenticForms. Ne ferme pas cette fenêtre.</li>
      </ol>
      <button
        type="button"
        onClick={openCalendlyLogin}
        className="mt-6 w-full max-w-xs rounded-lg bg-[#006BFF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0056d6]"
      >
        1. Ouvrir le login Calendly
      </button>
      <button
        type="button"
        onClick={connectOtherAccount}
        className="mt-3 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
      >
        2. Relier AgenticForms
      </button>
    </div>
  )
}
