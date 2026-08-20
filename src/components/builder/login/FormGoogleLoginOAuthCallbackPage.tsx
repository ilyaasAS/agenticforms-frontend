import { useEffect } from 'react'
import { FORM_GOOGLE_LOGIN_OAUTH_MESSAGE } from '../../../api/formGoogleLoginApi'

export function FormGoogleLoginOAuthCallbackPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const ok = params.get('ok') === '1'
    const error = params.get('error') || undefined
    const code = params.get('code') || undefined
    const formIdRaw = params.get('formId')
    const formId = formIdRaw ? Number(formIdRaw) : undefined
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage(
        {
          type: FORM_GOOGLE_LOGIN_OAUTH_MESSAGE,
          ok,
          error,
          code,
          formId: Number.isFinite(formId) ? formId : undefined,
        },
        window.location.origin,
      )
    }
    window.close()
  }, [])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-6 text-center text-sm text-slate-600">
      <p>Connexion Google en cours…</p>
      <p className="text-slate-400">Vous pouvez fermer cette fenêtre.</p>
    </div>
  )
}
