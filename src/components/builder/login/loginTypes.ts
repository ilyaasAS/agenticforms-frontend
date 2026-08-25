export type LoginVerificationType = 'email' | 'password'

export type LoginMethod = 'email' | 'google'

export type LoginConfig = {
  verificationType: LoginVerificationType
  methods: LoginMethod[]
  allowEditResponses: boolean
  buttonText: string
  restrictDomains: boolean
  allowedDomains: string[]
  singleSubmissionLimit: boolean
  limitTitle: string
  limitSubtitle: string
  emailSubject: string
  title: string
  description: string
  /** Indicatif renvoyé par l’API (hash jamais exposé). */
  passwordConfigured?: boolean
}

export const DEFAULT_EMAIL_LOGIN_BUTTON_TEXT = 'Vérifier l’e-mail'
export const DEFAULT_PASSWORD_LOGIN_BUTTON_TEXT = 'Continuer'
export const DEFAULT_EMAIL_LOGIN_TITLE = 'Connectez-vous pour continuer'
export const DEFAULT_PASSWORD_LOGIN_TITLE = 'Entrez le mot de passe pour continuer'
export const DEFAULT_LOGIN_DESCRIPTION = 'Description (facultatif)'

/** Placeholders d’édition — ne doivent jamais s’afficher comme vraie description. */
export const PLACEHOLDER_LOGIN_DESCRIPTIONS = new Set([
  '',
  DEFAULT_LOGIN_DESCRIPTION,
  'Description (optional)',
  'Description (optionnel)',
])

export function isPlaceholderLoginDescription(value: string | undefined | null): boolean {
  return PLACEHOLDER_LOGIN_DESCRIPTIONS.has((value ?? '').trim())
}

/** Description visible pour le répondant (vide si placeholder / non renseignée). */
export function loginDescriptionForDisplay(value: string | undefined | null): string {
  const trimmed = (value ?? '').trim()
  return isPlaceholderLoginDescription(trimmed) ? '' : trimmed
}

/** Titres “par défaut” (FR + anciens EN) : on peut les remplacer au switch E-mail ↔ Mot de passe. */
export const GENERIC_LOGIN_TITLES = new Set([
  '',
  'Login',
  'Login to continue',
  DEFAULT_EMAIL_LOGIN_TITLE,
  DEFAULT_PASSWORD_LOGIN_TITLE,
])

export function isGenericLoginTitle(title: string | undefined | null): boolean {
  return GENERIC_LOGIN_TITLES.has((title ?? '').trim())
}

export const DEFAULT_LOGIN_CONFIG: LoginConfig = {
  verificationType: 'email',
  methods: ['email'],
  allowEditResponses: false,
  buttonText: DEFAULT_EMAIL_LOGIN_BUTTON_TEXT,
  restrictDomains: false,
  allowedDomains: [],
  singleSubmissionLimit: false,
  limitTitle: 'Vous avez déjà soumis ce formulaire',
  limitSubtitle: 'Contactez le propriétaire du formulaire.',
  emailSubject: 'Votre code de sécurité',
  title: DEFAULT_EMAIL_LOGIN_TITLE,
  description: '',
}

function parseMethods(raw: unknown): LoginMethod[] {
  if (!Array.isArray(raw)) return [...DEFAULT_LOGIN_CONFIG.methods]
  const methods = raw.filter(
    (item): item is LoginMethod => item === 'email' || item === 'google',
  )
  return methods.length > 0 ? methods : ['email']
}

function parseDomains(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item) => (typeof item === 'string' ? item.trim().toLowerCase() : ''))
    .filter(Boolean)
}

export function normalizeLoginConfig(raw: unknown): LoginConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LOGIN_CONFIG }
  const obj = raw as Record<string, unknown>
  const verificationType =
    obj.verificationType === 'password' ? 'password' : 'email'
  const rawButtonText =
    typeof obj.buttonText === 'string' && obj.buttonText.trim() ? obj.buttonText.trim() : ''
  const buttonText = resolveLoginButtonText(verificationType, rawButtonText)
  const rawTitle = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : ''
  // Migre les anciens titres EN + aligne titre générique sur le mode actif (E-mail ↔ Mot de passe)
  let title = rawTitle
  if (!title || title === 'Login to continue' || title === 'Login') {
    title =
      verificationType === 'password' ? DEFAULT_PASSWORD_LOGIN_TITLE : DEFAULT_EMAIL_LOGIN_TITLE
  } else if (
    verificationType === 'email' &&
    title === DEFAULT_PASSWORD_LOGIN_TITLE
  ) {
    title = DEFAULT_EMAIL_LOGIN_TITLE
  } else if (
    verificationType === 'password' &&
    title === DEFAULT_EMAIL_LOGIN_TITLE
  ) {
    title = DEFAULT_PASSWORD_LOGIN_TITLE
  }
  const rawDescription = typeof obj.description === 'string' ? obj.description : ''
  // Placeholders EN/FR → chaîne vide (affichage public masqué ; éditeur via placeholder HTML).
  const description = isPlaceholderLoginDescription(rawDescription) ? '' : rawDescription.trim()
  return {
    verificationType,
    methods: parseMethods(obj.methods),
    allowEditResponses: obj.allowEditResponses === true,
    buttonText,
    restrictDomains: obj.restrictDomains === true,
    allowedDomains: parseDomains(obj.allowedDomains),
    singleSubmissionLimit: obj.singleSubmissionLimit === true,
    limitTitle:
      typeof obj.limitTitle === 'string' && obj.limitTitle.trim()
        ? obj.limitTitle.trim()
        : DEFAULT_LOGIN_CONFIG.limitTitle,
    limitSubtitle:
      typeof obj.limitSubtitle === 'string' && obj.limitSubtitle.trim()
        ? obj.limitSubtitle.trim()
        : DEFAULT_LOGIN_CONFIG.limitSubtitle,
    emailSubject:
      typeof obj.emailSubject === 'string' && obj.emailSubject.trim()
        ? obj.emailSubject.trim()
        : DEFAULT_LOGIN_CONFIG.emailSubject,
    title,
    description,
    passwordConfigured: obj.passwordConfigured === true,
  }
}

export function loginMethodEnabled(config: LoginConfig, method: LoginMethod): boolean {
  if (config.verificationType === 'password') return false
  return config.methods.includes(method)
}

/** Libellé bouton adapté au mode (corrige l’ancien « Vérifier l’e-mail » en mode mot de passe). */
export function resolveLoginButtonText(
  verificationType: LoginVerificationType,
  buttonText: string,
): string {
  const trimmed = buttonText.trim()
  if (verificationType === 'password') {
    if (
      !trimmed ||
      trimmed === DEFAULT_EMAIL_LOGIN_BUTTON_TEXT ||
      /vérifier.*e-?mail|verify.*email/i.test(trimmed)
    ) {
      return DEFAULT_PASSWORD_LOGIN_BUTTON_TEXT
    }
    return trimmed
  }
  // Mode e-mail : remplace le libellé générique « Continuer » du mode mot de passe
  if (!trimmed || trimmed === DEFAULT_PASSWORD_LOGIN_BUTTON_TEXT) {
    return DEFAULT_EMAIL_LOGIN_BUTTON_TEXT
  }
  return trimmed
}

export function loginButtonLabel(config: LoginConfig): string {
  return resolveLoginButtonText(config.verificationType, config.buttonText)
}

type LoginConfigSource = {
  type?: string | null
  loginConfig?: unknown
}

export function getLoginConfigForPage(page: LoginConfigSource | null | undefined): LoginConfig {
  if (!page || page.type !== 'login') return { ...DEFAULT_LOGIN_CONFIG }
  return normalizeLoginConfig(page.loginConfig)
}

export function emailDomainAllowed(email: string, config: LoginConfig): boolean {
  if (!config.restrictDomains || config.allowedDomains.length === 0) return true
  const domain = email.split('@')[1]?.trim().toLowerCase()
  if (!domain) return false
  return config.allowedDomains.some((allowed) => {
    const normalized = allowed.trim().toLowerCase().replace(/^@/, '')
    return domain === normalized || domain.endsWith(`.${normalized}`)
  })
}
