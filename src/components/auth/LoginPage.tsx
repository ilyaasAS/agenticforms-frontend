import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { safeInternalPath } from '../../auth/safePath'
import { AuthDivider } from './AuthDivider'
import { AuthField } from './AuthField'
import { AuthLayout } from './AuthLayout'
import { AuthSocialButtons } from './AuthSocialButtons'

export function LoginPage() {
  const { login, isAuthenticated, isBootstrapping } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const from = safeInternalPath((location.state as { from?: string } | null)?.from)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const oauthError = searchParams.get('error')
    if (oauthError === 'oauth_failed') {
      setError('La connexion sociale a échoué. Réessayez ou utilisez email / mot de passe.')
      window.history.replaceState({}, document.title, '/login')
    } else if (oauthError === 'email_not_verified') {
      setError('Votre adresse e-mail n’est pas vérifiée auprès du fournisseur. Vérifiez-la puis réessayez.')
      window.history.replaceState({}, document.title, '/login')
    } else if (oauthError === 'verify_email_required') {
      setError('Vérifiez d’abord votre e-mail (lien reçu à l’inscription) avant de lier un compte social.')
      window.history.replaceState({}, document.title, '/login')
    } else if (oauthError === 'oauth_conflict') {
      setError('Ce compte e-mail est déjà lié à une autre identité sociale.')
      window.history.replaceState({}, document.title, '/login')
    } else if (oauthError) {
      window.history.replaceState({}, document.title, '/login')
    }
  }, [searchParams])

  if (!isBootstrapping && isAuthenticated) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await login(email.trim(), password, rememberMe)
      navigate(from, { replace: true })
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Se connecter">
      <div className="mt-8 space-y-4">
        <AuthSocialButtons mode="login" />
        <AuthDivider />

        <form className="space-y-4" onSubmit={handleSubmit}>
          <AuthField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={setEmail}
            required
          />
          <AuthField
            id="password"
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            placeholder="Mot de passe"
            value={password}
            onChange={setPassword}
            required
          />

          <div className="flex items-center justify-between gap-3 text-sm">
            <label htmlFor="remember-me" className="flex items-center gap-2 text-black/70">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-4 w-4 rounded border-black/20 accent-[#2563eb]"
              />
              Se souvenir de moi
            </label>
            <Link to="/forgot-password" className="text-black/70 transition hover:text-black">
              Mot de passe oublié ?
            </Link>
          </div>

          {error ? (
            <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#2563eb] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Connexion…' : 'Continuez'}
          </button>
        </form>

        <p className="text-center text-sm text-black/60">
          Pas encore de compte ?{' '}
          <Link to="/register" className="font-medium text-[#2563eb] hover:underline">
            S&apos;inscrire
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
