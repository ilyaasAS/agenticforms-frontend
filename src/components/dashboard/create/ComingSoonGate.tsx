export function ComingSoonBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-slate-200/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3 w-3"
        aria-hidden="true"
      >
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
      Bientôt
    </span>
  )
}

type ComingSoonGateProps = {
  title: string
  description?: string
  onBack: () => void
  backLabel?: string
}

/** Écran de blocage — le code métier reste en place pour une réactivation ultérieure. */
export function ComingSoonGate({
  title,
  description = 'Cette fonctionnalité sera disponible bientôt. Le code existant est conservé.',
  onBack,
  backLabel = 'Retour au dashboard',
}: ComingSoonGateProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
      <ComingSoonBadge className="px-3 py-1 text-[11px]" />
      <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
      <p className="max-w-sm text-sm text-slate-500">{description}</p>
      <button
        type="button"
        onClick={onBack}
        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
      >
        {backLabel}
      </button>
    </div>
  )
}
