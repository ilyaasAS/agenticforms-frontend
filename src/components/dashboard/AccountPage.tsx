import { useState, type ReactNode } from 'react'
import { ApiError } from '../../auth/types'
import { setOAuthReturnPath, useAuth } from '../../auth/AuthContext'
import { displayNameFromUser, formatRoleLabel } from '../../auth/userDisplay'
import { DashboardLayout } from './DashboardLayout'

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL as string | undefined)?.replace(/\/$/, '')
  || 'http://localhost:8080'

type SocialProvider = {
  key: 'GOOGLE' | 'AZURE'
  label: string
  authorizationPath: string
}

const SOCIAL_PROVIDERS: SocialProvider[] = [
  {
    key: 'GOOGLE',
    label: 'Google',
    authorizationPath: '/oauth2/authorization/google',
  },
  {
    key: 'AZURE',
    label: 'Microsoft',
    authorizationPath: '/oauth2/authorization/azure',
  },
]

function ProfileField({
  label,
  value,
  type = 'text',
  disabled = true,
  placeholder,
}: {
  label: string
  value: string
  type?: 'text' | 'email' | 'password'
  disabled?: boolean
  placeholder?: string
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        readOnly={disabled}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 disabled:bg-slate-50 disabled:text-slate-500"
      />
    </label>
  )
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function LinkedAccountsSection() {
  const { user, unlinkOAuthProvider } = useAuth()
  const linked = new Set((user?.linkedProviders ?? []).map((p) => p.toUpperCase()))
  const passwordEnabled = Boolean(user?.passwordEnabled)
  const linkedCount = linked.size
  const [busyProvider, setBusyProvider] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function canUnlink(providerKey: string): boolean {
    if (!linked.has(providerKey)) {
      return false
    }
    if (passwordEnabled) {
      return true
    }
    return linkedCount > 1
  }

  function startLink(provider: SocialProvider) {
    setOAuthReturnPath('/dashboard/account')
    window.location.href = `${BACKEND_URL}${provider.authorizationPath}?intent=login`
  }

  async function handleUnlink(providerKey: string) {
    setError(null)
    setMessage(null)
    setBusyProvider(providerKey)
    try {
      await unlinkOAuthProvider(providerKey)
      setMessage('Compte dissocié.')
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setError('Impossible de dissocier votre unique moyen de connexion.')
        } else {
          setError(err.message)
        }
      } else {
        setError('La dissociation a échoué. Réessayez.')
      }
    } finally {
      setBusyProvider(null)
    }
  }

  return (
    <SectionCard
      title="Comptes associés"
      description="Liez Google ou Microsoft pour vous connecter plus facilement avec le même e-mail."
    >
      <ul className="space-y-3">
        {SOCIAL_PROVIDERS.map((provider) => {
          const isLinked = linked.has(provider.key)
          const unlinkAllowed = canUnlink(provider.key)
          const busy = busyProvider === provider.key

          return (
            <li
              key={provider.key}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-slate-900">{provider.label}</span>
                {isLinked ? (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                    Connecté
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/10">
                    Non associé
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isLinked ? (
                  <button
                    type="button"
                    disabled={busy || !unlinkAllowed}
                    title={
                      !unlinkAllowed
                        ? 'Ajoutez un mot de passe ou un autre compte social avant de dissocier.'
                        : undefined
                    }
                    onClick={() => void handleUnlink(provider.key)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? 'Dissociation…' : 'Dissocier'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startLink(provider)}
                    className="rounded-xl bg-[#2563eb] px-3 py-2 text-sm font-medium text-white transition hover:bg-[#1d4ed8]"
                  >
                    Lier mon compte {provider.label}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {message ? (
        <p className="mt-4 text-sm text-emerald-700" role="status">{message}</p>
      ) : null}
      {error ? (
        <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>
      ) : null}
    </SectionCard>
  )
}

export function AccountPage() {
  const { user } = useAuth()
  const { firstName, lastName } = displayNameFromUser(user)
  const email = user?.email ?? ''
  const role = formatRoleLabel(user?.role)

  return (
    <DashboardLayout>
      <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Mon Compte</h1>
          <p className="mt-2 text-sm text-slate-500">
            Informations du compte avec lequel vous êtes connecté.
          </p>

          <div className="mt-8 space-y-6">
            <SectionCard
              title="Informations du profil"
              description="Données issues de votre session (inscription ou connexion sociale)."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <ProfileField label="Prénom" value={firstName} />
                <ProfileField label="Nom" value={lastName} />
                <div className="sm:col-span-2">
                  <ProfileField label="Email" type="email" value={email} />
                </div>
                <div className="sm:col-span-2">
                  <ProfileField label="Rôle" value={role} />
                </div>
              </div>
            </SectionCard>

            <LinkedAccountsSection />

            <SectionCard
              title="Sécurité"
              description="La modification du mot de passe sera disponible prochainement."
            >
              <div className="grid gap-4">
                <ProfileField label="Mot de passe actuel" type="password" value="" placeholder="••••••••" />
                <ProfileField label="Nouveau mot de passe" type="password" value="" placeholder="••••••••" />
                <ProfileField
                  label="Confirmer le nouveau mot de passe"
                  type="password"
                  value=""
                  placeholder="••••••••"
                />
              </div>
              <button
                type="button"
                disabled
                className="mt-6 cursor-not-allowed rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-400"
              >
                Changer le mot de passe
              </button>
            </SectionCard>

            <SectionCard
              title="Zone de danger"
              description="La suppression de compte sera disponible prochainement."
            >
              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-xl bg-red-300 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Supprimer mon compte
              </button>
            </SectionCard>
          </div>
        </div>
      </main>
    </DashboardLayout>
  )
}
