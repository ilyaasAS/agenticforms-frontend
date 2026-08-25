import { useState } from 'react'
import { Loader2, Mail } from 'lucide-react'
import { toUserFacingErrorMessage } from '../../../api/client'
import {
  formGoogleLoginErrorMessage,
  startFormGoogleLogin,
} from '../../../api/formGoogleLoginApi'
import {
  sendFormLoginCode,
  verifyFormLoginCode,
} from '../../../api/publicFormApi'
import type { FormTheme } from '../../dashboard/forms/formData'
import {
  emailDomainAllowed,
  loginDescriptionForDisplay,
  loginMethodEnabled,
  type LoginConfig,
} from './loginTypes'

const LOGIN_STORAGE_PREFIX = 'agenticforms.formLogin.'

export function readStoredLoginEmail(formId: number): string | null {
  try {
    const raw = sessionStorage.getItem(`${LOGIN_STORAGE_PREFIX}${formId}`)
    return raw?.trim() || null
  } catch {
    return null
  }
}

export function clearStoredLoginEmail(formId: number) {
  try {
    sessionStorage.removeItem(`${LOGIN_STORAGE_PREFIX}${formId}`)
  } catch {
    // private mode
  }
}

export function storeLoginEmail(formId: number, email: string) {
  try {
    sessionStorage.setItem(`${LOGIN_STORAGE_PREFIX}${formId}`, email.trim().toLowerCase())
  } catch {
    // private mode
  }
}

type LoginPublicViewProps = {
  formId: number
  config: LoginConfig
  theme: FormTheme
  alreadyVerifiedEmail?: string | null
  onVerified: (email: string) => void
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}

export function LoginPublicView({
  formId,
  config,
  theme,
  alreadyVerifiedEmail,
  onVerified,
}: LoginPublicViewProps) {
  const [email, setEmail] = useState(alreadyVerifiedEmail ?? '')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>(alreadyVerifiedEmail ? 'code' : 'email')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const showGoogle = loginMethodEnabled(config, 'google')
  const showEmail = loginMethodEnabled(config, 'email')

  async function handleGoogleLogin() {
    setGoogleBusy(true)
    setError(null)
    setInfo(null)
    try {
      const result = await startFormGoogleLogin(formId)
      if (!result.ok || !result.email) {
        setError(formGoogleLoginErrorMessage(result.error))
        return
      }
      storeLoginEmail(formId, result.email)
      onVerified(result.email)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setGoogleBusy(false)
    }
  }

  async function handleSendCode() {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !trimmed.includes('@')) {
      setError('Indiquez une adresse e-mail valide.')
      return
    }
    if (!emailDomainAllowed(trimmed, config)) {
      setError('Ce domaine e-mail n’est pas autorisé pour ce formulaire.')
      return
    }
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      await sendFormLoginCode(formId, trimmed)
      setStep('code')
      setInfo('Un code de vérification vous a été envoyé par e-mail.')
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleVerify() {
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedCode = code.trim()
    if (!trimmedCode) {
      setError('Indiquez le code reçu par e-mail.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await verifyFormLoginCode(formId, trimmedEmail, trimmedCode)
      storeLoginEmail(formId, trimmedEmail)
      onVerified(trimmedEmail)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (alreadyVerifiedEmail) {
    return (
      <div className="mx-auto w-full max-w-md space-y-4 text-center">
        <p className="text-sm" style={{ color: theme.mutedColor }}>
          Connecté en tant que {alreadyVerifiedEmail}
        </p>
        <button
          type="button"
          onClick={() => onVerified(alreadyVerifiedEmail)}
          className="rounded-xl px-6 py-3 text-sm font-semibold"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          Continuer
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-semibold" style={{ color: theme.textColor }}>
          {config.title}
        </h2>
        {loginDescriptionForDisplay(config.description) ? (
          <p className="text-sm" style={{ color: theme.mutedColor }}>
            {loginDescriptionForDisplay(config.description)}
          </p>
        ) : null}
      </div>

      {showGoogle ? (
        <button
          type="button"
          disabled={googleBusy || busy}
          onClick={() => void handleGoogleLogin()}
          className="flex w-full items-center justify-center gap-3 rounded-full border px-5 py-3 text-sm font-medium transition disabled:opacity-60"
          style={{
            borderColor: theme.inputBorder,
            backgroundColor: theme.inputBg,
            color: theme.textColor,
          }}
        >
          {googleBusy ? <Loader2 size={16} className="animate-spin" /> : <GoogleIcon />}
          Se connecter avec Google
        </button>
      ) : null}

      {showGoogle && showEmail ? (
        <div className="flex items-center gap-3">
          <div className="h-px flex-1" style={{ backgroundColor: theme.inputBorder }} />
          <span className="text-xs font-medium" style={{ color: theme.mutedColor }}>
            Ou
          </span>
          <div className="h-px flex-1" style={{ backgroundColor: theme.inputBorder }} />
        </div>
      ) : null}

      {showEmail ? (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium" style={{ color: theme.textColor }}>
              E-mail
            </span>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={step === 'code' && busy}
                className="w-full rounded-xl border px-4 py-3 pr-10 text-sm outline-none disabled:opacity-70"
                style={{
                  borderColor: theme.inputBorder,
                  backgroundColor: theme.inputBg,
                  color: theme.textColor,
                }}
              />
              <Mail
                size={16}
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 opacity-40"
                style={{ color: theme.mutedColor }}
              />
            </div>
          </label>

          {step === 'code' ? (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium" style={{ color: theme.textColor }}>
                Code de vérification
              </span>
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                placeholder="123456"
                className="w-full rounded-xl border px-4 py-3 text-sm tracking-[0.3em] outline-none"
                style={{
                  borderColor: theme.inputBorder,
                  backgroundColor: theme.inputBg,
                  color: theme.textColor,
                }}
              />
            </label>
          ) : null}

          {info ? <p className="text-sm text-emerald-700">{info}</p> : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <button
            type="button"
            disabled={busy}
            onClick={() => void (step === 'code' ? handleVerify() : handleSendCode())}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-60"
            style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            {step === 'code' ? 'Confirmer' : config.buttonText.trim() || 'Vérifier l’e-mail'}
          </button>

          {step === 'code' ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setStep('email')
                setCode('')
                setError(null)
                setInfo(null)
              }}
              className="w-full text-sm underline"
              style={{ color: theme.mutedColor }}
            >
              Utiliser une autre adresse
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
