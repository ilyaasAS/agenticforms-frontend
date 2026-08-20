import { apiRequest } from './client'

export type StripeStatus = {
  configured: boolean
  connected: boolean
  connectEnabled: boolean
  email: string | null
  publishableKey: string | null
  connectedAccountId: string | null
}

export type StripePaymentIntent = {
  clientSecret: string
  publishableKey: string
  paymentIntentId: string
  connectedAccountId: string | null
  amount: number
  currency: string
  /** payment = PaymentIntent, setup = SetupIntent (essai gratuit). */
  mode?: 'payment' | 'setup' | string
  subscriptionId?: string | null
  originalAmount?: number | null
  discountLabel?: string | null
}

export function getStripeStatus(): Promise<StripeStatus> {
  return apiRequest<StripeStatus>('/v1/integrations/stripe')
}

export function disconnectStripe(): Promise<void> {
  return apiRequest<void>('/v1/integrations/stripe', { method: 'DELETE' })
}

export function createPublicPaymentIntent(
  formId: number | string,
  body?: {
    pageId?: string
    email?: string
    amount?: number | null
    discountCode?: string | null
  },
): Promise<StripePaymentIntent> {
  return apiRequest<StripePaymentIntent>(`/v1/public/forms/${formId}/payments/intent`, {
    method: 'POST',
    body: body ?? {},
    auth: false,
  })
}

export function confirmPublicPayment(
  formId: number | string,
  body: { paymentIntentId: string; pageId?: string; email?: string },
): Promise<{ confirmed: boolean; paymentIntentId: string }> {
  return apiRequest<{ confirmed: boolean; paymentIntentId: string }>(
    `/v1/public/forms/${formId}/payments/confirm`,
    {
      method: 'POST',
      body,
      auth: false,
    },
  )
}

export const STRIPE_OAUTH_MESSAGE = 'stripe-oauth'

export type StripeOAuthResult = {
  ok: boolean
  error?: string
}

export function stripeOAuthErrorMessage(code?: string | null): string {
  switch (code) {
    case 'not_configured':
      return 'Stripe n’est pas encore configuré. Ajoutez STRIPE_SECRET_KEY et STRIPE_PUBLISHABLE_KEY, puis redémarrez le backend.'
    case 'popup_blocked':
      return 'Autorisez les pop-ups pour connecter Stripe.'
    case 'cancelled':
    case 'access_denied':
      return 'Connexion Stripe annulée.'
    case 'oauth_failed':
      return 'Impossible de connecter Stripe. Réessayez.'
    default:
      return 'Impossible de connecter Stripe. Réessayez.'
  }
}

export function startStripeOAuth(): Promise<StripeOAuthResult> {
  return new Promise((resolve) => {
    const popup = window.open(
      '/api/v1/integrations/stripe/authorize',
      'stripe-oauth',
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
      const data = event.data as { type?: string; ok?: boolean; error?: string } | null
      if (!data || data.type !== STRIPE_OAUTH_MESSAGE) return
      finish({ ok: Boolean(data.ok), error: data.error })
    }

    function finish(result: StripeOAuthResult) {
      if (settled) return
      settled = true
      window.clearInterval(timer)
      window.removeEventListener('message', onMessage)
      resolve(result)
    }

    window.addEventListener('message', onMessage)
  })
}
