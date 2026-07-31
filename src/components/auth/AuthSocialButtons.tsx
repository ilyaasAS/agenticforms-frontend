type AuthSocialButtonsProps = {
  mode: 'login' | 'signup'
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path fill="#F25022" d="M3 3h8.5v8.5H3z" />
      <path fill="#7FBA00" d="M12.5 3H21v8.5h-8.5z" />
      <path fill="#00A4EF" d="M3 12.5h8.5V21H3z" />
      <path fill="#FFB900" d="M12.5 12.5H21V21h-8.5z" />
    </svg>
  )
}

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL as string | undefined)?.replace(/\/$/, '')
  || 'http://localhost:8080'

const providers = [
  {
    id: 'google',
    name: 'Google',
    icon: <GoogleIcon />,
    authorizationPath: '/oauth2/authorization/google',
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    icon: <MicrosoftIcon />,
    authorizationPath: '/oauth2/authorization/azure',
  },
] as const

export function AuthSocialButtons({ mode }: AuthSocialButtonsProps) {
  const action = mode === 'login' ? 'Se connecter' : "S'inscrire"

  function startOAuth(authorizationPath: string) {
    const intent = mode === 'signup' ? 'signup' : 'login'
    window.location.href = `${BACKEND_URL}${authorizationPath}?intent=${intent}`
  }

  return (
    <div className="space-y-3">
      {providers.map((provider) => (
        <button
          key={provider.id}
          type="button"
          onClick={() => startOAuth(provider.authorizationPath)}
          className="flex w-full items-center justify-center gap-3 rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-black/[0.02]"
        >
          {provider.icon}
          {action} avec {provider.name}
        </button>
      ))}
    </div>
  )
}
