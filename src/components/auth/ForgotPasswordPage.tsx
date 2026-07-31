import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../../api/authApi'
import { ApiError } from '../../auth/types'
import { AuthField } from './AuthField'
import { AuthLayout } from './AuthLayout'

const NEUTRAL_SUCCESS =
  'Si un compte existe avec cet e-mail, un lien de réinitialisation a été envoyé. Vérifiez votre boîte de réception.'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await forgotPassword(email.trim())
      setSuccess(true)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Impossible d’envoyer la demande. Vérifiez que le serveur est démarré.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Mot de passe oublié">
      <div className="mt-8 space-y-4">
        {success ? (
          <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
            {NEUTRAL_SUCCESS}
          </p>
        ) : (
          <>
            <p className="text-center text-sm text-black/60">
              Saisissez votre adresse e-mail. Nous vous enverrons un lien pour choisir un nouveau mot de passe.
            </p>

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
                {loading ? 'Envoi…' : 'Envoyer le lien'}
              </button>
            </form>
          </>
        )}

        <p className="text-center text-sm text-black/60">
          <Link to="/login" className="font-medium text-[#2563eb] hover:underline">
            Retour à la connexion
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
