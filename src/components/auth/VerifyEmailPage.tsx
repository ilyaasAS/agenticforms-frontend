import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { resendVerification, verifyEmail } from '../../api/authApi'
import { ApiError } from '../../auth/types'
import { AuthField } from './AuthField'
import { AuthLayout } from './AuthLayout'

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''
  const presetEmail = searchParams.get('email')?.trim() ?? ''

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    token ? 'loading' : 'idle',
  )
  const [message, setMessage] = useState<string | null>(null)
  const [email, setEmail] = useState(presetEmail)
  const [resendLoading, setResendLoading] = useState(false)
  const [resendDone, setResendDone] = useState(false)

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false

    async function run() {
      try {
        // Le token arrive via le lien e-mail (SPA), puis est envoyé en POST (jamais en query API).
        const result = await verifyEmail(token)
        if (!cancelled) {
          setStatus('success')
          setMessage(result.message)
          window.history.replaceState({}, document.title, '/verify-email')
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error')
          setMessage(
            err instanceof ApiError
              ? err.message
              : 'Lien de vérification invalide ou expiré.',
          )
          window.history.replaceState({}, document.title, '/verify-email')
        }
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [token])

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(null)
    setResendDone(false)
    setResendLoading(true)
    try {
      await resendVerification(email.trim())
      setResendDone(true)
    } catch (err) {
      setMessage(
        err instanceof ApiError
          ? err.message
          : 'Impossible de renvoyer le lien. Réessayez plus tard.',
      )
    } finally {
      setResendLoading(false)
    }
  }

  const showResendForm = status === 'idle' || status === 'error'

  return (
    <AuthLayout title="Vérification e-mail">
      <div className="mt-8 space-y-4">
        {status === 'loading' ? (
          <p className="text-center text-sm text-black/60">Confirmation en cours…</p>
        ) : null}

        {status === 'success' ? (
          <>
            <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
              {message ?? 'Adresse e-mail confirmée.'}
            </p>
            <p className="text-center text-sm text-black/60">
              <Link to="/login" className="font-medium text-[#2563eb] hover:underline">
                Se connecter
              </Link>
            </p>
          </>
        ) : null}

        {showResendForm ? (
          <>
            {status === 'error' && message ? (
              <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {message}
              </p>
            ) : null}

            <p className="text-center text-sm text-black/60">
              {status === 'error'
                ? 'Vous pouvez demander un nouveau lien de confirmation ci-dessous.'
                : presetEmail
                  ? 'Un e-mail de confirmation vous a été envoyé. Cliquez sur le lien reçu, ou renvoyez-en un ci-dessous.'
                  : 'Saisissez votre e-mail pour recevoir un nouveau lien de confirmation.'}
            </p>

            <form className="space-y-4" onSubmit={handleResend}>
              <AuthField
                id="email"
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={setEmail}
                required
              />

              {resendDone ? (
                <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
                  Si un compte non vérifié existe avec cet e-mail, un nouveau lien a été envoyé.
                </p>
              ) : null}

              {status === 'idle' && message ? (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  {message}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={resendLoading}
                className="w-full rounded-full bg-[#2563eb] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resendLoading ? 'Envoi…' : 'Renvoyer le lien'}
              </button>
            </form>

            <p className="text-center text-sm text-black/60">
              <Link to="/login" className="font-medium text-[#2563eb] hover:underline">
                Retour à la connexion
              </Link>
            </p>
          </>
        ) : null}
      </div>
    </AuthLayout>
  )
}
