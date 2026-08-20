import type {
  Calculation,
  CalculationOperation,
  CalculationRule,
  CalculationType,
  DurationUnit,
} from '../components/builder/logic/types'
import { parseDurationRefKind, parseDurationUnit } from '../components/builder/logic/types'
import { evaluateCondition } from './logicEvaluate'
import {
  evaluateVisibilityNode,
  parseVisibilityLogic,
  resolveValueTokens,
  visibilityLogicHasRules,
  type VisibilityEvalContext,
} from './visibilityLogic'

export function answersToEvalMap(
  answers: Record<number | string, string | null | undefined>,
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(answers)) {
    out[String(key)] = value == null ? '' : String(value)
  }
  return out
}

function ruleMatches(rule: CalculationRule, ctx: VisibilityEvalContext): boolean {
  if (rule.always) return true
  const logic = parseVisibilityLogic(rule.logic)
  if (visibilityLogicHasRules(logic)) {
    return evaluateVisibilityNode(logic!, ctx)
  }
  if (rule.conditions?.length) {
    return rule.conditions.every((condition) => evaluateCondition(condition, ctx.answers))
  }
  return false
}

function toNumber(value: string): number | null {
  const parsed = Number(String(value).trim().replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

function applyOperation(
  type: CalculationType,
  operation: CalculationOperation,
  current: string,
  operand: string,
): string {
  if (type === 'text' || operation === 'assign') {
    if (operation === 'add' && type === 'text') return `${current}${operand}`
    return operand
  }
  const left = toNumber(current) ?? 0
  const right = toNumber(operand) ?? 0
  switch (operation) {
    case 'add':
      return String(left + right)
    case 'subtract':
      return String(left - right)
    case 'multiply':
      return String(left * right)
    case 'divide':
      return right === 0 ? String(left) : String(left / right)
    default:
      return operand
  }
}

type ParsedInstant = {
  y: number
  m: number
  d: number
  hh: number
  mm: number
}

function parseInstant(raw: string | null | undefined): ParsedInstant | null {
  const value = raw?.trim() ?? ''
  if (!value) return null

  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (match) {
    return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]), hh: 0, mm: 0 }
  }

  match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})/.exec(value)
  if (match) {
    return {
      y: Number(match[1]),
      m: Number(match[2]),
      d: Number(match[3]),
      hh: Number(match[4]),
      mm: Number(match[5]),
    }
  }

  match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value)
  if (match) {
    return { y: 1970, m: 1, d: 1, hh: Number(match[1]), mm: Number(match[2]) }
  }

  match = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(value)
  if (match) {
    const first = Number(match[1])
    const second = Number(match[2])
    const year = Number(match[3])
    let month = first
    let day = second
    if (first > 12) {
      day = first
      month = second
    }
    return { y: year, m: month, d: day, hh: 0, mm: 0 }
  }

  return null
}

function toUtcMs(instant: ParsedInstant): number {
  return Date.UTC(instant.y, instant.m - 1, instant.d, instant.hh, instant.mm, 0)
}

/** Mois calendaires complets (comme ChronoUnit.MONTHS). */
function completeCalendarMonths(start: ParsedInstant, end: ParsedInstant): number {
  let months = (end.y - start.y) * 12 + (end.m - start.m)
  if (
    end.d < start.d ||
    (end.d === start.d && (end.hh < start.hh || (end.hh === start.hh && end.mm < start.mm)))
  ) {
    months -= 1
  }
  return months
}

function durationBetween(start: ParsedInstant, end: ParsedInstant, units: DurationUnit): string {
  const ms = toUtcMs(end) - toUtcMs(start)
  let value = 0
  switch (units) {
    case 'minutes':
      value = ms / 60_000
      break
    case 'hours':
      value = ms / 3_600_000
      break
    case 'days':
      value = ms / 86_400_000
      break
    case 'weeks':
      value = ms / (7 * 86_400_000)
      break
    case 'months':
      value = completeCalendarMonths(start, end)
      break
    case 'years':
      value = completeCalendarMonths(start, end) / 12
      break
  }
  if (!Number.isFinite(value)) return ''
  return String(Math.trunc(value))
}

function dateToInstant(date: Date, withTime: boolean): ParsedInstant {
  return {
    y: date.getFullYear(),
    m: date.getMonth() + 1,
    d: date.getDate(),
    hh: withTime ? date.getHours() : 0,
    mm: withTime ? date.getMinutes() : 0,
  }
}

function parseDatetimeRef(refId: string, now: Date): ParsedInstant | null {
  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
  if (refId === 'today' || refId === 'date.today') return dateToInstant(startOfDay(now), false)
  if (refId === 'yesterday' || refId === 'date.yesterday') {
    const next = startOfDay(now)
    next.setDate(next.getDate() - 1)
    return dateToInstant(next, false)
  }
  if (refId === 'tomorrow' || refId === 'date.tomorrow') {
    const next = startOfDay(now)
    next.setDate(next.getDate() + 1)
    return dateToInstant(next, false)
  }
  if (refId === 'n7') {
    const next = startOfDay(now)
    next.setDate(next.getDate() + 7)
    return dateToInstant(next, false)
  }
  if (refId === 'n30') {
    const next = startOfDay(now)
    next.setDate(next.getDate() + 30)
    return dateToInstant(next, false)
  }
  if (refId === 'now' || refId === 'date.now') return dateToInstant(now, true)
  const plus = /^date\.plus_days:(-?\d+)$/.exec(refId)
  if (plus) {
    const next = startOfDay(now)
    next.setDate(next.getDate() + Number(plus[1]))
    return dateToInstant(next, false)
  }
  return null
}

function lookupRaw(
  map: Record<string, string | null | undefined> | undefined,
  key: string,
): string {
  if (!map || !key) return ''
  const value = map[key]
  return value == null ? '' : String(value)
}

function resolveDurationInstant(
  kind: ReturnType<typeof parseDurationRefKind>,
  refId: string,
  ctx: VisibilityEvalContext,
): ParsedInstant | null {
  if (!refId) return null
  if (kind === 'datetime') return parseDatetimeRef(refId, ctx.now ?? new Date())
  const raw =
    kind === 'url'
      ? lookupRaw(ctx.urlParams, refId)
      : kind === 'calculation'
        ? lookupRaw(ctx.calcValues, refId)
        : kind === 'contact'
          ? lookupRaw(ctx.contact, refId)
          : lookupRaw(ctx.answers, refId)
  return parseInstant(raw)
}

function evaluateDuration(calculation: Calculation, ctx: VisibilityEvalContext): string {
  const startId = calculation.startFieldId?.trim() ?? ''
  const endId = calculation.endFieldId?.trim() ?? ''
  if (!startId || !endId) return ''
  const start = resolveDurationInstant(parseDurationRefKind(calculation.startRefKind), startId, ctx)
  const end = resolveDurationInstant(parseDurationRefKind(calculation.endRefKind), endId, ctx)
  if (!start || !end) return ''
  return durationBetween(start, end, parseDurationUnit(calculation.units))
}

function evaluateOne(calculation: Calculation, ctx: VisibilityEvalContext): string {
  if (calculation.type === 'duration') {
    return evaluateDuration(calculation, ctx)
  }
  let current = resolveValueTokens(calculation.initialValue ?? '', ctx)
  for (const rule of calculation.rules) {
    if (!ruleMatches(rule, ctx)) continue
    const operand = resolveValueTokens(rule.resultValue ?? '', ctx)
    current = applyOperation(
      calculation.type,
      rule.operation ?? 'assign',
      current,
      operand,
    )
  }
  return current
}

/** Évalue toutes les variables dans l’ordre (Fillout : chaque règle matchante s’applique). */
export function evaluateCalculations(
  calculations: Calculation[],
  baseCtx: VisibilityEvalContext,
): Record<string, string> {
  const calcValues: Record<string, string> = {}
  for (const [key, value] of Object.entries(baseCtx.calcValues ?? {})) {
    calcValues[key] = value == null ? '' : String(value)
  }
  for (const calculation of calculations) {
    calcValues[calculation.id] = evaluateOne(calculation, { ...baseCtx, calcValues })
  }
  return calcValues
}
