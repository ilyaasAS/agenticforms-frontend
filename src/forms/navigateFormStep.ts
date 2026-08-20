import type { NavigateFunction } from 'react-router-dom'
import { safeInternalPath } from '../auth/safePath'

export type NavigateFormStepOptions = {
  /**
   * Force le mode externe / interne.
   * Si omis : détection auto (`http://` / `https://` → externe).
   */
  isExternal?: boolean
  /** Ouvre l’URL externe dans un nouvel onglet (sinon `window.location.href`). */
  openInNewTab?: boolean
  /** `navigate(..., { replace })` pour les routes internes. */
  replace?: boolean
  /**
   * Router React (SPA). Requis pour les redirections internes sans reload.
   * Si absent en mode interne → erreur contrôlée.
   */
  navigate?: NavigateFunction
}

export type NavigateFormStepSuccess = {
  ok: true
  mode: 'internal' | 'external'
  destination: string
}

export type NavigateFormStepFailure = {
  ok: false
  error: string
}

export type NavigateFormStepResult = NavigateFormStepSuccess | NavigateFormStepFailure

const EXTERNAL_PROTOCOL = /^https?:\/\//i

/**
 * Hostname-like sans schéma → préfixe `https://` (ex. `forms.google.com/xyz`).
 * Les chemins relatifs (`/t/42`) et IDs numériques ne sont pas touchés.
 */
export function coerceExternalCandidate(destination: string): string {
  const trimmed = destination.trim()
  if (!trimmed || EXTERNAL_PROTOCOL.test(trimmed)) return trimmed
  if (trimmed.startsWith('/') || trimmed.includes('://')) return trimmed
  if (/^\d+$/.test(trimmed) || /^form[/:_-]?\d+$/i.test(trimmed)) return trimmed
  // ex. forms.google.com/xyz ou www.example.com
  if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}([/:?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`
  }
  return trimmed
}

/** True si la destination est (ou devient) une URL http(s) absolue. */
export function isExternalFormUrl(destination: string): boolean {
  const trimmed = coerceExternalCandidate(destination)
  if (!trimmed) return false
  if (EXTERNAL_PROTOCOL.test(trimmed)) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Valide une URL externe http(s).
 * Refuse javascript:, data:, file:, etc.
 */
export function validateExternalUrl(
  destination: string,
): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = coerceExternalCandidate(destination)
  if (!trimmed) {
    return { ok: false, error: 'URL de destination manquante.' }
  }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return { ok: false, error: 'URL externe invalide.' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Seules les URL http(s) sont autorisées.' }
  }

  if (!parsed.hostname) {
    return { ok: false, error: 'Hôte manquant dans l’URL externe.' }
  }

  return { ok: true, url: parsed.toString() }
}

/**
 * Normalise une destination interne :
 * - `42` / `form:42` → `/t/42`
 * - `/t/42`, `/merci`, `/formulaire/etape-2` → chemin relatif sûr
 * - URL same-origin → pathname + search + hash
 */
export function resolveInternalFormPath(
  destination: string,
): { ok: true; path: string } | { ok: false; error: string } {
  const trimmed = destination.trim()
  if (!trimmed) {
    return { ok: false, error: 'Destination interne manquante.' }
  }

  if (/^\d+$/.test(trimmed)) {
    return { ok: true, path: `/t/${trimmed}` }
  }

  const formAlias = trimmed.match(/^form[/:_-]?(\d+)$/i)
  if (formAlias?.[1]) {
    return { ok: true, path: `/t/${formAlias[1]}` }
  }

  if (EXTERNAL_PROTOCOL.test(trimmed) || trimmed.includes('://')) {
    try {
      const parsed = new URL(trimmed)
      if (typeof window !== 'undefined' && window.location?.origin === parsed.origin) {
        const path = `${parsed.pathname}${parsed.search}${parsed.hash}` || '/'
        const safe = safeInternalPath(path, '')
        if (!safe) {
          return { ok: false, error: 'Chemin interne non autorisé.' }
        }
        return { ok: true, path: safe }
      }
      return {
        ok: false,
        error: 'URL d’un autre domaine : utilisez une redirection externe.',
      }
    } catch {
      return { ok: false, error: 'Destination interne invalide.' }
    }
  }

  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  const safe = safeInternalPath(withSlash, '')
  if (!safe) {
    return { ok: false, error: 'Chemin interne non autorisé (open redirect bloqué).' }
  }
  return { ok: true, path: safe }
}

function resolveMode(destination: string, isExternal?: boolean): 'internal' | 'external' {
  if (typeof isExternal === 'boolean') {
    return isExternal ? 'external' : 'internal'
  }
  return isExternalFormUrl(destination) ? 'external' : 'internal'
}

/**
 * Redirection fluide pour flux de formulaires.
 *
 * - Interne → `navigate()` (SPA, sans reload)
 * - Externe → `window.location.href` ou nouvel onglet
 */
export function navigateFormStep(
  destination: string,
  options: NavigateFormStepOptions = {},
): NavigateFormStepResult {
  const raw = destination?.trim() ?? ''
  if (!raw) {
    return { ok: false, error: 'Destination de redirection vide.' }
  }

  const coerced = coerceExternalCandidate(raw)
  const mode = resolveMode(coerced, options.isExternal)

  if (import.meta.env.DEV) {
    console.info('[NavigateFormStep]', {
      raw,
      coerced,
      mode,
      isExternalOption: options.isExternal,
      openInNewTab: options.openInNewTab ?? false,
    })
  }

  if (mode === 'external') {
    const validated = validateExternalUrl(coerced)
    if (!validated.ok) {
      if (import.meta.env.DEV) {
        console.info('[NavigateFormStep] result', validated)
      }
      return validated
    }

    if (typeof window === 'undefined') {
      return { ok: false, error: 'Redirection externe indisponible (hors navigateur).' }
    }

    try {
      if (options.openInNewTab) {
        const opened = window.open(validated.url, '_blank', 'noopener,noreferrer')
        if (!opened) {
          window.location.href = validated.url
        }
      } else {
        window.location.href = validated.url
      }
      const result: NavigateFormStepResult = {
        ok: true,
        mode: 'external',
        destination: validated.url,
      }
      if (import.meta.env.DEV) {
        console.info('[NavigateFormStep] result', result)
      }
      return result
    } catch {
      const result: NavigateFormStepResult = {
        ok: false,
        error: 'Impossible d’ouvrir l’URL externe.',
      }
      if (import.meta.env.DEV) {
        console.info('[NavigateFormStep] result', result)
      }
      return result
    }
  }

  const resolved = resolveInternalFormPath(coerced)
  if (!resolved.ok) {
    if (import.meta.env.DEV) {
      console.info('[NavigateFormStep] result', resolved)
    }
    return resolved
  }

  if (!options.navigate) {
    if (typeof window !== 'undefined') {
      window.location.assign(resolved.path)
      const result: NavigateFormStepResult = {
        ok: true,
        mode: 'internal',
        destination: resolved.path,
      }
      if (import.meta.env.DEV) {
        console.info('[NavigateFormStep] result', result)
      }
      return result
    }
    return {
      ok: false,
      error: 'navigate() requis pour une redirection interne SPA.',
    }
  }

  try {
    options.navigate(resolved.path, { replace: options.replace ?? false })
    const result: NavigateFormStepResult = {
      ok: true,
      mode: 'internal',
      destination: resolved.path,
    }
    if (import.meta.env.DEV) {
      console.info('[NavigateFormStep] result', result)
    }
    return result
  } catch {
    const result: NavigateFormStepResult = {
      ok: false,
      error: 'Échec de la navigation interne.',
    }
    if (import.meta.env.DEV) {
      console.info('[NavigateFormStep] result', result)
    }
    return result
  }
}

/** Normalise une URL de redirection éditeur (ajoute https:// si besoin). */
export function ensureHttpsRedirectUrl(raw: string): string {
  return coerceExternalCandidate(raw.trim())
}

/** Destination dérivée de la config page de fin (Merci). */
export function destinationFromEndingConfig(config: {
  type?: string | null
  redirectUrl?: string | null
  targetFormId?: string | null
} | null | undefined): { destination: string; isExternal?: boolean } | null {
  if (!config) return null
  if (config.type === 'redirect') {
    const url = config.redirectUrl?.trim()
    if (!url) return null
    const coerced = coerceExternalCandidate(url)
    return {
      destination: coerced,
      isExternal: isExternalFormUrl(coerced) ? true : undefined,
    }
  }
  if (config.type === 'new_form') {
    const target = config.targetFormId?.trim()
    if (!target) return null
    const coerced = coerceExternalCandidate(target)
    return {
      destination: coerced,
      isExternal: isExternalFormUrl(coerced) ? true : false,
    }
  }
  return null
}
