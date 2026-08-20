import type { LogicCondition, LogicOperator, LogicRule } from '../components/builder/logic/types'
import {
  evaluateVisibilityNode,
  visibilityLogicHasRules,
  type VisibilityEvalContext,
} from './visibilityLogic'

export function evaluateCondition(
  condition: LogicCondition,
  answers: Record<string, string | null | undefined>,
): boolean {
  const raw = answers[condition.fieldId]
  const value = raw == null ? '' : String(raw).trim()
  const expected = (condition.value ?? '').trim()
  const op: LogicOperator = condition.operator

  switch (op) {
    case 'is_empty':
      return value === ''
    case 'is_not_empty':
      return value !== ''
    case 'equals':
      return value.toLowerCase() === expected.toLowerCase()
    case 'not_equals':
      return value.toLowerCase() !== expected.toLowerCase()
    case 'contains':
      return value.toLowerCase().includes(expected.toLowerCase())
    case 'gt': {
      const a = Number(value)
      const b = Number(expected)
      return Number.isFinite(a) && Number.isFinite(b) && a > b
    }
    case 'lt': {
      const a = Number(value)
      const b = Number(expected)
      return Number.isFinite(a) && Number.isFinite(b) && a < b
    }
    default:
      return false
  }
}

function answersFromContext(
  ctx: VisibilityEvalContext | Record<string, string | null | undefined>,
): Record<string, string | null | undefined> {
  if (ctx && typeof ctx === 'object' && 'answers' in ctx) {
    return (ctx as VisibilityEvalContext).answers ?? {}
  }
  return ctx as Record<string, string | null | undefined>
}

function asVisibilityContext(
  ctx: VisibilityEvalContext | Record<string, string | null | undefined>,
): VisibilityEvalContext {
  if (ctx && typeof ctx === 'object' && 'answers' in ctx) {
    return ctx as VisibilityEvalContext
  }
  return { answers: ctx as Record<string, string | null | undefined> }
}

export function evaluateRule(
  rule: LogicRule,
  ctx: VisibilityEvalContext | Record<string, string | null | undefined>,
): boolean {
  if (rule.isDefault) return true
  if (rule.logic && visibilityLogicHasRules(rule.logic)) {
    return evaluateVisibilityNode(rule.logic, asVisibilityContext(ctx))
  }
  if (!rule.conditions?.length) return false
  const answers = answersFromContext(ctx)
  return rule.conditions.every((condition) => evaluateCondition(condition, answers))
}

/**
 * Première branche conditionnelle matchante depuis sourcePageId,
 * sinon branche DEFAULT, sinon page suivante dans l’ordre.
 */
export function resolveNextPageId(
  currentPageId: string,
  pages: Array<{ id: string }>,
  logicRules: LogicRule[],
  ctx: VisibilityEvalContext | Record<string, string | null | undefined>,
): string | null {
  const fromSource = logicRules.filter(
    (rule) =>
      rule.sourcePageId === currentPageId &&
      pages.some((page) => page.id === rule.targetPageId),
  )

  const conditional = fromSource.filter((rule) => !rule.isDefault)
  for (const rule of conditional) {
    if (evaluateRule(rule, ctx)) return rule.targetPageId
  }

  const defaultRule = fromSource.find((rule) => rule.isDefault)
  if (defaultRule) return defaultRule.targetPageId

  const index = pages.findIndex((page) => page.id === currentPageId)
  if (index < 0 || index >= pages.length - 1) return null
  return pages[index + 1]?.id ?? null
}
