import { clearStoredToken } from '../auth/tokenStorage'
import { ApiError, type ApiErrorBody } from '../auth/types'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '')
  || '/api'

const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

const NETWORK_ERROR_FR =
  'Impossible de contacter le serveur. Vérifiez votre connexion internet.'
const UNEXPECTED_ERROR_FR =
  'Une erreur inattendue est survenue. Veuillez réessayer.'
const AUTH_ERROR_FR = 'E-mail ou mot de passe invalide.'
const SERVER_ERROR_FR = 'Une erreur serveur est survenue. Réessayez plus tard.'

/** Traductions des messages HTTP / API anglais courants. */
const ENGLISH_TO_FRENCH: Record<string, string> = {
  unauthorized: AUTH_ERROR_FR,
  'invalid credentials': AUTH_ERROR_FR,
  'bad credentials': AUTH_ERROR_FR,
  'access denied': 'Accès refusé. Rechargez la page et réessayez.',
  forbidden: 'Accès refusé. Rechargez la page et réessayez.',
  'not found': 'Ressource introuvable.',
  'bad request': 'Les données saisies sont invalides.',
  'internal server error': SERVER_ERROR_FR,
  'service unavailable': SERVER_ERROR_FR,
  'payload too large': 'Fichier ou données trop volumineux. Utilisez une image plus légère (max 5 Mo).',
  'request entity too large': 'Fichier ou données trop volumineux. Utilisez une image plus légère (max 5 Mo).',
  'data truncation': 'Données trop volumineuses pour être enregistrées. Réimportez l’image via Importations.',
  'data too long': 'Données trop volumineuses pour être enregistrées. Réimportez l’image via Importations.',
  error: UNEXPECTED_ERROR_FR,
  'failed to fetch': NETWORK_ERROR_FR,
  'networkerror when attempting to fetch resource.': NETWORK_ERROR_FR,
  'network request failed': NETWORK_ERROR_FR,
  'load failed': NETWORK_ERROR_FR,
  'network error': NETWORK_ERROR_FR,
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  body?: unknown
  auth?: boolean
}

function redirectToLogin() {
  const path = window.location.pathname
  if (
    path === '/login'
    || path === '/register'
    || path === '/forgot-password'
    || path === '/reset-password'
    || path === '/verify-email'
    || path.startsWith('/oauth2/redirect')
    || path.startsWith('/integrations/calendly/callback')
    || path.startsWith('/integrations/calendly/switch')
    || path.startsWith('/integrations/google-calendar/callback')
    || path.startsWith('/integrations/stripe/callback')
    || path.startsWith('/t/')
  ) {
    return
  }
  window.location.assign('/login')
}

function readCookie(name: string): string | null {
  const parts = document.cookie.split(';')
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith(`${name}=`)) {
      return decodeURIComponent(trimmed.slice(name.length + 1))
    }
  }
  return null
}

let csrfBootstrap: Promise<void> | null = null

async function ensureCsrfCookie(): Promise<string | null> {
  const existing = readCookie(CSRF_COOKIE)
  if (existing) {
    return existing
  }

  if (!csrfBootstrap) {
    csrfBootstrap = fetch(`${API_BASE_URL}/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`CSRF bootstrap failed (${response.status})`)
        }
      })
      .finally(() => {
        csrfBootstrap = null
      })
  }

  try {
    await csrfBootstrap
  } catch {
    return null
  }

  return readCookie(CSRF_COOKIE)
}

/** Force un cookie CSRF frais (utile avant login/register). */
async function refreshCsrfCookie(): Promise<string | null> {
  document.cookie = `${CSRF_COOKIE}=; Path=/; Max-Age=0`
  csrfBootstrap = null
  await fetch(`${API_BASE_URL}/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  }).catch(() => undefined)
  return readCookie(CSRF_COOKIE)
}

function isMutating(method: string): boolean {
  return method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS'
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined
  }
  const text = await response.text()
  if (!text) {
    return null
  }
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function normalizeMessageKey(message: string): string {
  return message.trim().toLowerCase().replace(/\s+/g, ' ')
}

function translateEnglishMessage(message: string | undefined | null): string | null {
  if (!message) {
    return null
  }
  const key = normalizeMessageKey(message)
  const exact = ENGLISH_TO_FRENCH[key]
  if (exact) return exact
  if (key.includes('data truncation') || key.includes('data too long') || key.includes('packet for query is too large')) {
    return 'Données trop volumineuses pour être enregistrées. Réimportez l’image via Importations.'
  }
  if (key.includes('payload too large') || key.includes('request entity too large') || key.includes('maximum upload size')) {
    return 'Fichier ou données trop volumineux. Utilisez une image plus légère (max 5 Mo).'
  }
  return null
}

function isLikelyFrenchMessage(message: string): boolean {
  return /[àâäéèêëïîôùûüçœæ«»]/i.test(message)
    || /\b(e-mail|mot de passe|erreur|serveur|invalide|réessayez|veuillez|compte|lien|données|accès|refus|jeton|tentative|obligatoire|champ|créneau|réserv)\b/i.test(message)
}

function isNetworkErrorMessage(message: string): boolean {
  const key = normalizeMessageKey(message)
  return key.includes('failed to fetch')
    || key.includes('networkerror')
    || key.includes('network request failed')
    || key.includes('load failed')
    || key.includes('network error')
}

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 0:
      return NETWORK_ERROR_FR
    case 400:
      return 'Les données saisies sont invalides.'
    case 401:
      return AUTH_ERROR_FR
    case 403:
      return 'Accès refusé. Rechargez la page et réessayez.'
    case 404:
      return 'Ressource introuvable.'
    case 409:
      return 'Conflit avec l’état actuel du compte.'
    case 413:
      return 'Fichier ou données trop volumineux. Utilisez une image plus légère (max 5 Mo).'
    case 429:
      return 'Trop de tentatives. Veuillez réessayer dans une minute.'
    default:
      if (status >= 500) {
        return SERVER_ERROR_FR
      }
      return UNEXPECTED_ERROR_FR
  }
}

/**
 * Ne remonte jamais un message anglais brut au UI.
 * Conserve les messages métier FR issus de notre API.
 */
function messageForStatus(status: number, body: ApiErrorBody | null): string {
  if (status === 400 && body?.fields?.password) {
    return body.fields.password
  }
  if (status === 400 && body?.fields?.newPassword) {
    return body.fields.newPassword
  }
  if (status === 400 && body?.fields) {
    const firstFieldMessage = Object.values(body.fields).find((value) => Boolean(value?.trim()))
    if (firstFieldMessage?.trim()) {
      return firstFieldMessage.trim()
    }
  }

  const candidates = [body?.message, body?.error]
  for (const candidate of candidates) {
    if (!candidate?.trim()) {
      continue
    }
    const translated = translateEnglishMessage(candidate)
    if (translated) {
      return translated
    }
    if (isLikelyFrenchMessage(candidate)) {
      return candidate.trim()
    }
  }

  return defaultMessageForStatus(status)
}

/**
 * Convertit toute erreur (ApiError, réseau, inconnue) en message utilisateur FR.
 */
export function toUserFacingErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const translated = translateEnglishMessage(err.message)
    if (translated) {
      return translated
    }
    if (isLikelyFrenchMessage(err.message)) {
      return err.message
    }
    return messageForStatus(err.status, err.body)
  }

  if (err instanceof Error) {
    if (err.name === 'NetworkError' || isNetworkErrorMessage(err.message)) {
      return NETWORK_ERROR_FR
    }
    const translated = translateEnglishMessage(err.message)
    if (translated) {
      return translated
    }
    if (err instanceof TypeError) {
      return NETWORK_ERROR_FR
    }
  }

  return UNEXPECTED_ERROR_FR
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const withAuth = options.auth !== false

  async function send(retried: boolean): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    }

    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }

    if (isMutating(method)) {
      let csrf = await ensureCsrfCookie()
      if (!csrf) {
        csrf = await refreshCsrfCookie()
      }
      if (!csrf) {
        throw new ApiError(403, 'Jeton CSRF indisponible. Rechargez la page et réessayez.', null)
      }
      headers[CSRF_HEADER] = csrf
    }

    let response: Response
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        credentials: 'include',
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      })
    } catch (err) {
      throw new ApiError(0, toUserFacingErrorMessage(err), null)
    }

    if (response.status === 204) {
      return undefined as T
    }

    const data = await parseBody(response)

    if (!response.ok) {
      if (response.status === 403 && isMutating(method) && !retried) {
        document.cookie = `${CSRF_COOKIE}=; Path=/; Max-Age=0`
        await fetch(`${API_BASE_URL}/auth/csrf`, {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        }).catch(() => undefined)
        return send(true)
      }

      if (response.status === 401 && withAuth) {
        if (
          !window.location.pathname.startsWith('/oauth2/redirect')
          && !window.location.pathname.startsWith('/integrations/calendly/callback')
          && !window.location.pathname.startsWith('/integrations/calendly/switch')
          && !window.location.pathname.startsWith('/integrations/google-calendar/callback')
        ) {
          clearStoredToken()
          redirectToLogin()
        }
      }

      const body = (data ?? null) as ApiErrorBody | null
      throw new ApiError(response.status, messageForStatus(response.status, body), body)
    }

    return data as T
  }

  return send(false)
}

/**
 * Upload multipart (champ `file`) avec CSRF. Ne pas forcer Content-Type JSON
 * (le navigateur pose le boundary multipart automatiquement).
 */
export async function uploadMultipart<T>(path: string, file: File, fieldName = 'file'): Promise<T> {
  async function send(retried: boolean): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    }

    let csrf = await ensureCsrfCookie()
    if (!csrf) {
      csrf = await refreshCsrfCookie()
    }
    if (!csrf) {
      throw new ApiError(403, 'Jeton CSRF indisponible. Rechargez la page et réessayez.', null)
    }
    headers[CSRF_HEADER] = csrf

    const form = new FormData()
    // Nom de fichier explicite — requis pour que Spring mappe correctement MultipartFile.
    form.append(fieldName, file, file.name || 'image.bin')

    let response: Response
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: form,
      })
    } catch (err) {
      throw new ApiError(0, toUserFacingErrorMessage(err), null)
    }

    const data = await parseBody(response)
    if (!response.ok) {
      if (response.status === 403 && !retried) {
        document.cookie = `${CSRF_COOKIE}=; Path=/; Max-Age=0`
        await fetch(`${API_BASE_URL}/auth/csrf`, {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        }).catch(() => undefined)
        return send(true)
      }
      if (response.status === 401) {
        if (
          !window.location.pathname.startsWith('/oauth2/redirect')
          && !window.location.pathname.startsWith('/integrations/calendly/callback')
          && !window.location.pathname.startsWith('/integrations/calendly/switch')
          && !window.location.pathname.startsWith('/integrations/google-calendar/callback')
        ) {
          clearStoredToken()
          redirectToLogin()
        }
      }
      const body = (data ?? null) as ApiErrorBody | null
      throw new ApiError(response.status, messageForStatus(response.status, body), body)
    }
    if (data == null || typeof data !== 'object') {
      throw new ApiError(502, 'Réponse d’upload invalide. Veuillez réessayer.', null)
    }
    return data as T
  }

  return send(false)
}

/** Expose CSRF bootstrap for app startup. */
export function warmCsrf(): Promise<string | null> {
  return ensureCsrfCookie()
}
