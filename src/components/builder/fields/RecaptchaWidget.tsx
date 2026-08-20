import { useEffect, useId, useRef } from 'react'
import { getRecaptchaSiteKey, loadRecaptcha } from './recaptcha'
import type { CaptchaVersion } from './captchaField'

type RecaptchaWidgetProps = {
  version: CaptchaVersion
  /** Appelé avec le token Google (ou '' si expiré / reset). */
  onToken: (token: string) => void
  className?: string
}

/**
 * Vrai widget Google reCAPTCHA v2 (comme Fillout).
 * Mode checkbox : rendu classique. Mode invisible : widget caché + execute au montage.
 */
export function RecaptchaWidget({ version, onToken, className }: RecaptchaWidgetProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const widgetIdRef = useRef<number | null>(null)
  const onTokenRef = useRef(onToken)
  const reactId = useId().replace(/:/g, '')

  useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  useEffect(() => {
    let cancelled = false
    const host = hostRef.current
    if (!host) return

    host.innerHTML = ''
    widgetIdRef.current = null

    void loadRecaptcha()
      .then((grecaptcha) => {
        if (cancelled || !hostRef.current) return
        const sitekey = getRecaptchaSiteKey()
        const id = grecaptcha.render(hostRef.current, {
          sitekey,
          size: version === 'invisible' ? 'invisible' : 'normal',
          theme: 'light',
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(''),
          'error-callback': () => onTokenRef.current(''),
        })
        widgetIdRef.current = id
        if (version === 'invisible') {
          // Déclenche la vérif en arrière-plan (aperçu / page publique).
          try {
            grecaptcha.execute(id)
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        if (!cancelled) onTokenRef.current('')
      })

    return () => {
      cancelled = true
      widgetIdRef.current = null
      if (hostRef.current) hostRef.current.innerHTML = ''
    }
  }, [version, reactId])

  return (
    <div className={className}>
      <div ref={hostRef} className={version === 'invisible' ? 'hidden' : undefined} />
      {version === 'invisible' ? (
        <p className="text-sm text-slate-500">
          Vérification reCAPTCHA invisible — exécution automatique en arrière-plan.
        </p>
      ) : null}
    </div>
  )
}
