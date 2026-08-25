import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { changePassword, deleteAccount, updateProfile } from '../../api/authApi'
import { toUserFacingErrorMessage } from '../../api/client'
import { ApiError } from '../../auth/types'
import { setOAuthReturnPath, useAuth } from '../../auth/AuthContext'
import { displayNameFromUser, formatRoleLabel } from '../../auth/userDisplay'
import { ConfirmActionModal } from '../ui/ConfirmActionModal'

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
  onChange,
  autoComplete,
  name,
  required,
  minLength,
}: {
  label: string
  value: string
  type?: 'text' | 'email' | 'password'
  disabled?: boolean
  placeholder?: string
  onChange?: (value: string) => void
  autoComplete?: string
  name?: string
  required?: boolean
  minLength?: number
}) {
  const isControlledEditable = !disabled && onChange !== undefined

  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      <input
        type={type}
        name={name}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        readOnly={disabled}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        onChange={
          isControlledEditable
            ? (event) => onChange(event.target.value)
            : undefined
        }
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

function ProfileInfoSection() {
  const { user, refreshProfile } = useAuth()
  const derived = displayNameFromUser(user)
  const [firstName, setFirstName] = useState(derived.firstName)
  const [lastName, setLastName] = useState(derived.lastName)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const email = user?.email ?? ''
  const role = formatRoleLabel(user?.role)

  useEffect(() => {
    const next = displayNameFromUser(user)
    setFirstName(next.firstName)
    setLastName(next.lastName)
  }, [user?.id, user?.fullName, user?.email])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)

    const trimmedFirst = firstName.trim()
    const trimmedLast = lastName.trim()
    if (!trimmedFirst || !trimmedLast) {
      setError('Le prénom et le nom sont obligatoires.')
      return
    }

    setLoading(true)
    try {
      await updateProfile({ firstName: trimmedFirst, lastName: trimmedLast })
      await refreshProfile()
      setSuccess('Profil mis à jour.')
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <SectionCard
      title="Informations du profil"
      description="Vous pouvez modifier votre prénom et votre nom. L’e-mail et le rôle ne sont pas modifiables."
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
        <ProfileField
          label="Prénom"
          value={firstName}
          onChange={setFirstName}
          disabled={false}
          autoComplete="given-name"
          name="firstName"
          required
        />
        <ProfileField
          label="Nom"
          value={lastName}
          onChange={setLastName}
          disabled={false}
          autoComplete="family-name"
          name="lastName"
          required
        />
        <div className="sm:col-span-2">
          <ProfileField label="Email" type="email" value={email} />
        </div>
        <div className="sm:col-span-2">
          <ProfileField label="Rôle" value={role} />
        </div>

        {success ? (
          <p className="sm:col-span-2 text-sm text-emerald-700" role="status">{success}</p>
        ) : null}
        {error ? (
          <p className="sm:col-span-2 text-sm text-red-700" role="alert">{error}</p>
        ) : null}

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Enregistrement…' : 'Enregistrer le profil'}
          </button>
        </div>
      </form>
    </SectionCard>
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

function PasswordSecuritySection() {
  const { user, refreshProfile } = useAuth()
  const passwordEnabled = Boolean(user?.passwordEnabled)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)

    if (newPassword !== confirmPassword) {
      setError('La confirmation ne correspond pas au nouveau mot de passe.')
      return
    }

    setLoading(true)
    try {
      const response = await changePassword({
        currentPassword: passwordEnabled ? currentPassword : undefined,
        newPassword,
      })
      setSuccess(response.message)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      await refreshProfile()
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <SectionCard
      title="Sécurité"
      description={
        passwordEnabled
          ? 'Modifiez le mot de passe utilisé pour vous connecter avec votre e-mail.'
          : 'Définissez un mot de passe pour pouvoir aussi vous connecter avec votre e-mail.'
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        {passwordEnabled ? (
          <ProfileField
            label="Mot de passe actuel"
            type="password"
            value={currentPassword}
            onChange={setCurrentPassword}
            disabled={false}
            autoComplete="current-password"
            name="currentPassword"
            required
            placeholder="••••••••"
          />
        ) : null}
        <ProfileField
          label="Nouveau mot de passe (min. 16 caractères)"
          type="password"
          value={newPassword}
          onChange={setNewPassword}
          disabled={false}
          autoComplete="new-password"
          name="newPassword"
          required
          minLength={16}
          placeholder="16+ caractères, 1 majuscule, 1 chiffre ou symbole"
        />
        <ProfileField
          label="Confirmer le nouveau mot de passe"
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          disabled={false}
          autoComplete="new-password"
          name="confirmPassword"
          required
          placeholder="••••••••"
        />

        {success ? (
          <p className="text-sm text-emerald-700" role="status">{success}</p>
        ) : null}
        {error ? (
          <p className="text-sm text-red-700" role="alert">{error}</p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-fit rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? 'Enregistrement…'
            : passwordEnabled
              ? 'Changer le mot de passe'
              : 'Définir un mot de passe'}
        </button>
      </form>
    </SectionCard>
  )
}

function DangerZoneSection() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const email = user?.email ?? ''
  const [confirmEmail, setConfirmEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  function requestDelete() {
    setError(null)
    if (confirmEmail.trim().toLowerCase() !== email.trim().toLowerCase()) {
      setError('Saisissez exactement l’e-mail de votre compte pour confirmer.')
      return
    }
    setDeleteConfirmOpen(true)
  }

  async function confirmDeleteAccount() {
    setError(null)
    setLoading(true)
    try {
      await deleteAccount(confirmEmail.trim())
      setDeleteConfirmOpen(false)
      await logout()
      navigate('/', { replace: true })
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
      setLoading(false)
    }
  }

  return (
    <SectionCard
      title="Zone de danger"
      description="La suppression est définitive : compte, intégrations et espaces dont vous êtes propriétaire."
    >
      <div className="space-y-4">
        <ProfileField
          label="Confirmez votre e-mail"
          type="email"
          value={confirmEmail}
          onChange={setConfirmEmail}
          disabled={false}
          autoComplete="email"
          name="confirmEmail"
          placeholder={email || 'vous@exemple.com'}
        />
        {error ? (
          <p className="text-sm text-red-700" role="alert">{error}</p>
        ) : null}
        <button
          type="button"
          disabled={loading || !confirmEmail.trim()}
          onClick={() => requestDelete()}
          className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Suppression…' : 'Supprimer mon compte'}
        </button>
      </div>

      {deleteConfirmOpen ? (
        <ConfirmActionModal
          title="Supprimer mon compte"
          message="Votre compte sera définitivement supprimé. Les espaces dont vous êtes propriétaire le seront aussi. Cette action est irréversible."
          busy={loading}
          busyLabel="Suppression…"
          error={error}
          onCancel={() => {
            setDeleteConfirmOpen(false)
            setError(null)
            setLoading(false)
          }}
          onConfirm={() => void confirmDeleteAccount()}
        />
      ) : null}
    </SectionCard>
  )
}

export function AccountPage() {
  return (
    <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Mon Compte</h1>
          <p className="mt-2 text-sm text-slate-500">
            Informations du compte avec lequel vous êtes connecté.
          </p>

          <div className="mt-8 space-y-6">
            <ProfileInfoSection />
            <LinkedAccountsSection />
            <PasswordSecuritySection />
            <DangerZoneSection />
          </div>
        </div>
    </main>
  )
}
