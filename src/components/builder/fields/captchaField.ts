import type { FieldSettings } from '../../../forms/types'

export type CaptchaVersion = 'invisible' | 'checkbox'

export const DEFAULT_CAPTCHA_LABEL = 'Veuillez vous authentifier via CAPTCHA'

export const DEFAULT_CAPTCHA_SETTINGS: FieldSettings = {
  captchaVersion: 'checkbox',
  halfWidth: false,
}

export function resolveCaptchaVersion(
  settings: FieldSettings | null | undefined,
): CaptchaVersion {
  return settings?.captchaVersion === 'invisible' ? 'invisible' : 'checkbox'
}
