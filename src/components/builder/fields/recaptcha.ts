/** Clés / helpers Google reCAPTCHA v2 (checkbox + invisible). */
export const RECAPTCHA_SCRIPT_SRC = 'https://www.google.com/recaptcha/api.js?render=explicit&hl=fr'

/** Clé site publique (Vite). Fallback = clé de test Google (toujours valide en local). */
export function getRecaptchaSiteKey(): string {
  const fromEnv = (import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined)?.trim()
  // Clé de test officielle Google — https://developers.google.com/recaptcha/docs/faq
  return fromEnv || '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI'
}

type GrecaptchaApi = {
  ready: (cb: () => void) => void
  render: (
    container: HTMLElement | string,
    parameters: {
      sitekey: string
      size?: 'normal' | 'compact' | 'invisible'
      theme?: 'light' | 'dark'
      callback?: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
    },
  ) => number
  reset: (widgetId?: number) => void
  execute: (widgetId?: number) => void
  getResponse: (widgetId?: number) => string
}

declare global {
  interface Window {
    grecaptcha?: GrecaptchaApi
  }
}

let scriptPromise: Promise<GrecaptchaApi> | null = null

export function loadRecaptcha(): Promise<GrecaptchaApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('reCAPTCHA indisponible hors navigateur.'))
  }
  if (window.grecaptcha?.render) {
    return Promise.resolve(window.grecaptcha)
  }
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-af-recaptcha]')
    if (existing) {
      existing.addEventListener('load', () => {
        window.grecaptcha?.ready(() => {
          if (window.grecaptcha) resolve(window.grecaptcha)
          else reject(new Error('reCAPTCHA non chargé.'))
        })
      })
      return
    }
    const script = document.createElement('script')
    script.src = RECAPTCHA_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.dataset.afRecaptcha = '1'
    script.onload = () => {
      window.grecaptcha?.ready(() => {
        if (window.grecaptcha) resolve(window.grecaptcha)
        else reject(new Error('reCAPTCHA non chargé.'))
      })
    }
    script.onerror = () => reject(new Error('Impossible de charger reCAPTCHA.'))
    document.head.appendChild(script)
  })

  return scriptPromise
}
