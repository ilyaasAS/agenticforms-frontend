import { apiRequest } from './client'

export const FORM_GOOGLE_LOGIN_OAUTH_MESSAGE = 'form-google-login-oauth'

export type FormGoogleLoginOAuthResult = {
  ok: boolean
  email?: string
  error?: string
}

export function exchangeFormGoogleLogin(
  formId: number,
  code: string,
): Promise<{ verified: boolean; email: string }> {
  return apiRequest<{ verified: boolean; email: string }>(
    `/v1/public/forms/${formId}/login/google/exchange`,
    {
      method: 'POST',
      body: { code },
      auth: false,
    },
  )
}

export function formGoogleLoginErrorMessage(code?: string | null): string {
  switch (code) {
    case 'not_configured':
      return 'La connexion Google n’est pas configurée sur ce serveur.'
    case 'popup_blocked':
      return 'Autorisez les pop-ups pour vous connecter avec Google.'
    case 'cancelled':
    case 'access_denied':
      return 'Connexion Google annulée.'
    case 'domain_not_allowed':
      return 'Ce domaine e-mail n’est pas autorisé pour ce formulaire.'
    case 'email_not_verified':
      return 'Votre compte Google doit avoir une adresse e-mail vérifiée.'
    case 'form_unavailable':
      return 'Ce formulaire n’est pas disponible.'
    case 'oauth_failed':
    default:
      return 'Impossible de se connecter avec Google. Réessayez.'
  }
}

export function startFormGoogleLogin(formId: number): Promise<FormGoogleLoginOAuthResult> {
  return new Promise((resolve) => {
    const popup = window.open(
      `/api/v1/public/forms/${formId}/login/google/authorize`,
      'form-google-login-oauth',
      'popup=yes,width=520,height=740,menubar=no,toolbar=no,status=no',
    )
    if (!popup) {
      resolve({ ok: false, error: 'popup_blocked' })
      return
    }

    let settled = false
    const timer = window.setInterval(() => {
      if (popup.closed) {
        finish({ ok: false, error: 'cancelled' })
      }
    }, 400)

    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return
      const data = event.data as {
        type?: string
        ok?: boolean
        error?: string
        code?: string
        formId?: number
      } | null
      if (!data || data.type !== FORM_GOOGLE_LOGIN_OAUTH_MESSAGE) return
      if (!data.ok || !data.code || data.formId !== formId) {
        finish({ ok: false, error: data.error || 'oauth_failed' })
        return
      }
      void exchangeFormGoogleLogin(formId, data.code)
        .then((result) => {
          finish({ ok: true, email: result.email })
        })
        .catch(() => {
          finish({ ok: false, error: 'oauth_failed' })
        })
    }

    function finish(result: FormGoogleLoginOAuthResult) {
      if (settled) return
      settled = true
      window.clearInterval(timer)
      window.removeEventListener('message', onMessage)
      resolve(result)
    }

    window.addEventListener('message', onMessage)
  })
}
