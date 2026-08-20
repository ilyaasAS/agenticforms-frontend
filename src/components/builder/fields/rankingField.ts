import type { FieldSettings } from '../../../forms/types'
import { parseBulkOptions, shuffleOptions } from './multipleChoiceField'

export const DEFAULT_RANKING_LABEL = 'Classez ces options'
export const DEFAULT_RANKING_OPTIONS = ['Option 1', 'Option 2']
export const DEFAULT_RANKING_ERROR = 'Veuillez classer les options.'

export { parseBulkOptions, shuffleOptions }

export function resolveRankingOptions(
  options: string[] | null | undefined,
): string[] {
  const cleaned = (options ?? []).map((item) => item.trim()).filter(Boolean)
  return cleaned.length > 0 ? cleaned : [...DEFAULT_RANKING_OPTIONS]
}

export function shouldRandomizeRanking(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.randomizeOrder === true
}

export function isDynamicRankingOptions(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.dynamicOptions === true
}

/** Extrait l’id champ depuis `{{field:12}}`. */
export function parseDynamicOptionsFieldId(
  source: string | null | undefined,
): number | null {
  if (!source?.trim()) return null
  const match = /^\{\{\s*field\s*:\s*(\d+)\s*\}\}$/i.exec(source.trim())
  if (!match) return null
  const id = Number(match[1])
  return Number.isFinite(id) && id > 0 ? id : null
}

/** Transforme une réponse (liste, JSON, CSV) en options de classement. */
export function optionsFromDynamicAnswer(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return []
  const trimmed = raw.trim()
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean)
      }
    } catch {
      /* fallback */
    }
  }
  if (trimmed.includes('\n')) {
    return trimmed
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return trimmed
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

/**
 * Options effectives du classement : source dynamique si activée et renseignée,
 * sinon liste statique du champ.
 */
export function resolveEffectiveRankingOptions(
  options: string[] | null | undefined,
  settings: FieldSettings | null | undefined,
  sourceAnswer: string | null | undefined,
): string[] {
  if (isDynamicRankingOptions(settings)) {
    const fromSource = optionsFromDynamicAnswer(sourceAnswer)
    if (fromSource.length > 0) return fromSource
  }
  return resolveRankingOptions(options)
}

export function resolveRankingErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_RANKING_ERROR
}

/** Réponse classement : JSON tableau ordonné (libellés). */
export function parseRankingValue(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return []
  const trimmed = raw.trim()
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean)
      }
    } catch {
      /* fallback virgules */
    }
  }
  return trimmed
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function serializeRankingValue(ordered: string[]): string {
  return JSON.stringify(ordered.map((item) => item.trim()).filter(Boolean))
}

/** Fusionne une valeur existante avec les options actuelles (permute / complète). */
export function mergeRankingOrder(
  options: string[],
  rawValue: string | null | undefined,
): string[] {
  const base = resolveRankingOptions(options)
  const parsed = parseRankingValue(rawValue)
  if (parsed.length === 0) return [...base]
  const remaining = new Set(base)
  const ordered: string[] = []
  for (const item of parsed) {
    if (remaining.has(item)) {
      ordered.push(item)
      remaining.delete(item)
    }
  }
  for (const item of base) {
    if (remaining.has(item)) ordered.push(item)
  }
  return ordered
}

export function isCompleteRanking(
  options: string[],
  rawValue: string | null | undefined,
): boolean {
  const base = resolveRankingOptions(options)
  const ranked = parseRankingValue(rawValue)
  if (ranked.length !== base.length) return false
  const counts = new Map<string, number>()
  for (const item of base) counts.set(item, (counts.get(item) ?? 0) + 1)
  for (const item of ranked) {
    const next = (counts.get(item) ?? 0) - 1
    if (next < 0) return false
    counts.set(item, next)
  }
  return [...counts.values()].every((n) => n === 0)
}
