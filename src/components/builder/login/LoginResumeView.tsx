import { LogOut } from 'lucide-react'
import type { FormTheme } from '../../dashboard/forms/formData'
import type { FormLoginResumeStatus } from '../../../api/publicFormApi'

type LoginResumeViewProps = {
  email: string
  status: FormLoginResumeStatus
  theme: FormTheme
  allowNewSubmission: boolean
  onResume: () => void
  onNewSubmission: () => void
  onSignOut: () => void
}

export function LoginResumeView({
  email,
  status,
  theme,
  allowNewSubmission,
  onResume,
  onNewSubmission,
  onSignOut,
}: LoginResumeViewProps) {
  const inProgress = status.hasInProgressSession

  const title = inProgress
    ? 'Vous avez une soumission en cours'
    : 'Vous avez déjà répondu à ce formulaire'

  const subtitle = inProgress
    ? allowNewSubmission
      ? 'Reprenez là où vous vous étiez arrêté ou démarrez une nouvelle soumission.'
      : 'Reprenez là où vous vous étiez arrêté pour terminer votre soumission.'
    : allowNewSubmission
      ? 'Reprenez vos réponses précédentes pour les modifier ou démarrez une nouvelle soumission.'
      : 'Modifiez vos réponses précédentes puis renvoyez le formulaire.'

  const resumeLabel = inProgress ? 'Reprendre la soumission' : 'Modifier mes réponses'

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

      <div className="space-y-3">
        <button
          type="button"
          onClick={onResume}
          className="inline-flex w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          {resumeLabel}
        </button>
        {allowNewSubmission ? (
          <button
            type="button"
            onClick={onNewSubmission}
            className="inline-flex w-full items-center justify-center rounded-xl border px-5 py-3 text-sm font-semibold"
            style={{
              borderColor: theme.inputBorder,
              backgroundColor: theme.inputBg,
              color: theme.textColor,
            }}
          >
            Nouvelle soumission
          </button>
        ) : null}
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
