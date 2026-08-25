import { Lock, Mail } from 'lucide-react'
import type { FormTheme } from '../../dashboard/forms/formData'
import {
  DEFAULT_LOGIN_DESCRIPTION,
  loginButtonLabel,
  loginDescriptionForDisplay,
  loginMethodEnabled,
  type LoginConfig,
} from './loginTypes'

type LoginCanvasProps = {
  config: LoginConfig
  theme: FormTheme
  editorMode?: boolean
  onTitleChange?: (value: string) => void
  onDescriptionChange?: (value: string) => void
  onTitleBlur?: () => void
  onDescriptionBlur?: () => void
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

export function LoginCanvas({
  config,
  theme,
  editorMode = false,
  onTitleChange,
  onDescriptionChange,
  onTitleBlur,
  onDescriptionBlur,
}: LoginCanvasProps) {
  const isEmailMode = config.verificationType === 'email'
  const isPasswordMode = config.verificationType === 'password'
  const showGoogle = isEmailMode && loginMethodEnabled(config, 'google')
  const showEmail = isEmailMode && loginMethodEnabled(config, 'email')

  return (
    <div className="mx-auto w-full max-w-md space-y-6 text-left">
      <div className="space-y-2 text-center">
        {editorMode ? (
          <>
            <input
              value={config.title}
              onChange={(event) => onTitleChange?.(event.target.value)}
              onBlur={() => onTitleBlur?.()}
              className="w-full bg-transparent text-center text-2xl font-semibold outline-none"
              style={{ color: theme.textColor }}
            />
            <input
              value={config.description}
              onChange={(event) => onDescriptionChange?.(event.target.value)}
              onBlur={() => onDescriptionBlur?.()}
              placeholder={DEFAULT_LOGIN_DESCRIPTION}
              className="w-full bg-transparent text-center text-sm outline-none placeholder:opacity-60"
              style={{ color: theme.mutedColor }}
            />
          </>
        ) : (
          <>
            <h2 className="text-2xl font-semibold" style={{ color: theme.textColor }}>
              {config.title}
            </h2>
            {loginDescriptionForDisplay(config.description) ? (
              <p className="text-sm" style={{ color: theme.mutedColor }}>
                {loginDescriptionForDisplay(config.description)}
              </p>
            ) : null}
          </>
        )}
      </div>

      {editorMode && isEmailMode ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-left text-sm text-emerald-900">
          La connexion par e-mail est activée. Testez votre formulaire en mode aperçu. Les utilisateurs
          seront invités à vérifier leur adresse électronique lors de leur première soumission de
          formulaire.
        </div>
      ) : null}

      {editorMode && isPasswordMode ? (
        <div
          className={`rounded-xl border px-4 py-3 text-left text-sm ${
            config.passwordConfigured
              ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
              : 'border-amber-200 bg-amber-50/80 text-amber-900'
          }`}
        >
          {config.passwordConfigured
            ? 'La protection par mot de passe est activée. Testez votre formulaire en mode aperçu. Les utilisateurs devront saisir le mot de passe défini.'
            : 'Définissez un mot de passe dans le panneau latéral avant de publier.'}
        </div>
      ) : null}

      {showGoogle ? (
        <button
          type="button"
          disabled={editorMode}
          className="flex w-full items-center justify-center gap-3 rounded-full border px-5 py-3 text-sm font-medium transition disabled:opacity-70"
          style={{
            borderColor: theme.inputBorder,
            backgroundColor: theme.inputBg,
            color: theme.textColor,
          }}
        >
          <GoogleIcon />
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

      {showEmail && isEmailMode ? (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium" style={{ color: theme.textColor }}>
              E-mail
            </span>
            <div className="relative">
              <input
                readOnly={editorMode}
                type="email"
                placeholder="votre@email.com"
                className="w-full rounded-xl border px-4 py-3 pr-10 text-sm outline-none"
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
          <button
            type="button"
            disabled={editorMode}
            className="w-full rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-70"
            style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
          >
            {loginButtonLabel(config)}
          </button>
        </div>
      ) : null}

      {!isEmailMode && isPasswordMode ? (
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
                readOnly={editorMode}
                type="password"
                placeholder="Entrez le mot de passe"
                className="w-full rounded-xl border py-3 pr-4 pl-10 text-sm outline-none"
                style={{
                  borderColor: theme.inputBorder,
                  backgroundColor: theme.inputBg,
                  color: theme.textColor,
                }}
              />
            </div>
          </label>
          <button
            type="button"
            disabled={editorMode}
            className="w-full rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-70"
            style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
          >
            {loginButtonLabel(config)}
          </button>
        </div>
      ) : null}
    </div>
  )
}
