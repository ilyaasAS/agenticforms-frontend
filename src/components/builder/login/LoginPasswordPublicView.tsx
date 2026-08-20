import { useState } from 'react'
import { Eye, EyeOff, Loader2, Lock } from 'lucide-react'
import { toUserFacingErrorMessage } from '../../../api/client'
import { verifyFormLoginPassword } from '../../../api/publicFormApi'
import type { FormTheme } from '../../dashboard/forms/formData'
import type { LoginConfig } from './loginTypes'
import { loginButtonLabel } from './loginTypes'

const PASSWORD_LOGIN_STORAGE_PREFIX = 'agenticforms.formLoginPassword.'

export function readStoredPasswordLogin(formId: number): boolean {
  try {
    return sessionStorage.getItem(`${PASSWORD_LOGIN_STORAGE_PREFIX}${formId}`) === '1'
  } catch {
    return false
  }
}

export function clearStoredPasswordLogin(formId: number) {
  try {
    sessionStorage.removeItem(`${PASSWORD_LOGIN_STORAGE_PREFIX}${formId}`)
  } catch {
    // private mode
  }
}

export function storePasswordLogin(formId: number) {
  try {
    sessionStorage.setItem(`${PASSWORD_LOGIN_STORAGE_PREFIX}${formId}`, '1')
  } catch {
    // private mode
  }
}

type LoginPasswordPublicViewProps = {
  formId: number
  config: LoginConfig
  theme: FormTheme
  alreadyVerified?: boolean
  onVerified: () => void
}

export function LoginPasswordPublicView({
  formId,
  config,
  theme,
  alreadyVerified = false,
  onVerified,
}: LoginPasswordPublicViewProps) {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleVerify() {
    const trimmed = password.trim()
    if (!trimmed) {
      setError('Indiquez le mot de passe.')
      return
    }
    if (!config.passwordConfigured) {
      setError('Mot de passe non configuré pour ce formulaire.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await verifyFormLoginPassword(formId, trimmed)
      storePasswordLogin(formId)
      onVerified()
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (alreadyVerified) {
    return (
      <div className="mx-auto w-full max-w-md space-y-4 text-center">
        <p className="text-sm" style={{ color: theme.mutedColor }}>
          Mot de passe validé
        </p>
        <button
          type="button"
          onClick={onVerified}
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
        {config.description.trim() ? (
          <p className="text-sm" style={{ color: theme.mutedColor }}>
            {config.description}
          </p>
        ) : (
          <p className="text-sm" style={{ color: theme.mutedColor }}>
            Entrez le mot de passe pour continuer
          </p>
        )}
      </div>

      <div className="space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium" style={{ color: theme.textColor }}>
            Mot de passe
          </span>
          <div className="relative">
            <Lock
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 opacity-40"
              style={{ color: theme.mutedColor }}
            />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void handleVerify()
                }
              }}
              disabled={busy}
              placeholder="Entrez le mot de passe"
              className="w-full rounded-xl border py-3 pr-11 pl-10 text-sm outline-none disabled:opacity-70"
              style={{
                borderColor: theme.inputBorder,
                backgroundColor: theme.inputBg,
                color: theme.textColor,
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute top-1/2 right-3 -translate-y-1/2 opacity-50 hover:opacity-80"
              style={{ color: theme.mutedColor }}
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleVerify()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {loginButtonLabel(config)}
        </button>
      </div>
    </div>
  )
}
