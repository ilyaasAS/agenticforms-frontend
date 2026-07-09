import { AuthDivider } from './AuthDivider'
import { AuthField } from './AuthField'
import { AuthLayout } from './AuthLayout'
import { AuthSocialButtons } from './AuthSocialButtons'

export function LoginPage() {
  return (
    <AuthLayout title="Se connecter">
      <div className="mt-8 space-y-4">
        <AuthSocialButtons mode="login" />
        <AuthDivider />

        <form className="space-y-4">
          <AuthField id="email" label="Email" type="email" />
          <AuthField id="password" label="Mot de passe" type="password" />

          <div className="flex items-center justify-between gap-4 text-sm">
            <label htmlFor="remember-me" className="flex items-center gap-2 text-black/70">
              <input
                id="remember-me"
                type="checkbox"
                className="h-4 w-4 rounded border-black/20 accent-[#2563eb]"
              />
              se souvenir de moi
            </label>
            <button type="button" className="text-black/70 transition hover:text-black">
              Mot de passe oublier ?
            </button>
          </div>

          <button
            type="button"
            className="w-full rounded-full bg-[#2563eb] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
          >
            Continuez
          </button>
        </form>
      </div>
    </AuthLayout>
  )
}
