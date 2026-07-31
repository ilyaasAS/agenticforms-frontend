import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../../auth/types'
import { useAuth } from '../../auth/AuthContext'
import { AuthDivider } from './AuthDivider'
import { AuthField } from './AuthField'
import { AuthLayout } from './AuthLayout'
import { AuthSocialButtons } from './AuthSocialButtons'

export function SignupPage() {
  const { register, isAuthenticated, isBootstrapping } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const oauthError = searchParams.get('error')
    if (oauthError === 'already_registered') {
      setError('Ce compte est déjà inscrit. Veuillez vous connecter.')
      window.history.replaceState({}, document.title, '/register')
    } else if (oauthError) {
      window.history.replaceState({}, document.title, '/register')
    }
  }, [searchParams])

  if (!isBootstrapping && isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (password.length < 8
        || !/[A-Z]/.test(password)
        || !/[\d\W_]/.test(password)) {
      setError('Le mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre ou caractère spécial.')
      return
    }

    setLoading(true)

    try {
      await register(email.trim(), password)
      navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.body?.fields) {
          setError(Object.values(err.body.fields).join(' '))
        } else {
          setError(err.message)
        }
      } else {
        setError('Impossible de créer le compte. Vérifiez que le serveur est démarré.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="S'inscrire">
      <div className="mt-8 space-y-4">
        <AuthSocialButtons mode="signup" />
        <AuthDivider />

        <form className="space-y-4" onSubmit={handleSubmit}>
          <AuthField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            required
          />
          <AuthField
            id="password"
            label="Mot de passe (min. 8 caractères)"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            required
            minLength={8}
          />

          <div className="text-sm">
            <label htmlFor="remember-me" className="flex items-center gap-2 text-black/70">
              <input
                id="remember-me"
                type="checkbox"
                className="h-4 w-4 rounded border-black/20 accent-[#2563eb]"
              />
              se souvenir de moi
            </label>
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
            {loading ? 'Création…' : 'Continuez'}
          </button>
        </form>

        <p className="text-center text-sm text-black/60">
          Déjà un compte ?{' '}
          <Link to="/login" className="font-medium text-[#2563eb] hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
