import { LogOut } from 'lucide-react'
import type { FormTheme } from '../../dashboard/forms/formData'

type LoginLimitViewProps = {
  email: string
  title: string
  subtitle: string
  theme: FormTheme
  onSignOut: () => void
}

export function LoginLimitView({
  email,
  title,
  subtitle,
  theme,
  onSignOut,
}: LoginLimitViewProps) {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 text-center">
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold" style={{ color: theme.textColor }}>
          {title}
        </h2>
        <p className="text-sm" style={{ color: theme.mutedColor }}>
          {subtitle}
        </p>
      </div>

      <div
        className="rounded-xl border px-4 py-3 text-sm"
        style={{ borderColor: theme.inputBorder, backgroundColor: theme.inputBg, color: theme.textColor }}
      >
        {email}
      </div>

      <button
        type="button"
        onClick={onSignOut}
        className="inline-flex items-center justify-center gap-2 text-sm underline"
        style={{ color: theme.mutedColor }}
      >
        <LogOut size={14} aria-hidden />
        Se déconnecter
      </button>
    </div>
  )
}
