import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { resetPassword } from '../../api/authApi'
import { ApiError } from '../../auth/types'
import { AuthField } from './AuthField'
import { AuthLayout } from './AuthLayout'

function isStrongPassword(password: string): boolean {
  return password.length >= 16
    && /[A-Z]/.test(password)
    && /[\d\W_]/.test(password)
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!token) {
      setError('Lien de réinitialisation invalide. Demandez un nouveau lien.')
      return
    }

    if (!isStrongPassword(password)) {
      setError('Le mot de passe doit contenir au moins 16 caractères, une majuscule et un chiffre ou caractère spécial.')
      return
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }

    setLoading(true)

    try {
      await resetPassword(token, password)
      setSuccess(true)
      window.history.replaceState({}, document.title, '/reset-password')
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Impossible de mettre à jour le mot de passe. Vérifiez que le serveur est démarré.')
      }
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout title="Nouveau mot de passe">
        <div className="mt-8 space-y-4">
          <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            Lien de réinitialisation invalide ou manquant.
          </p>
          <p className="text-center text-sm text-black/60">
            <Link to="/forgot-password" className="font-medium text-[#2563eb] hover:underline">
              Demander un nouveau lien
            </Link>
          </p>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Nouveau mot de passe">
      <div className="mt-8 space-y-4">
        {success ? (
          <>
            <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
              Mot de passe mis à jour. Vous pouvez vous connecter.
            </p>
            <p className="text-center text-sm text-black/60">
              <Link to="/login" className="font-medium text-[#2563eb] hover:underline">
                Se connecter
              </Link>
            </p>
          </>
        ) : (
          <>
            <p className="text-center text-sm text-black/60">
              Choisissez un nouveau mot de passe pour votre compte.
            </p>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <AuthField
                id="password"
                label="Nouveau mot de passe (min. 16 caractères)"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={setPassword}
                required
                minLength={16}
              />
              <AuthField
                id="confirm-password"
                label="Confirmer le mot de passe"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                required
                minLength={16}
              />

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
                {loading ? 'Mise à jour…' : 'Enregistrer le mot de passe'}
              </button>
            </form>

            <p className="text-center text-sm text-black/60">
              <Link to="/login" className="font-medium text-[#2563eb] hover:underline">
                Retour à la connexion
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthLayout>
  )
}
