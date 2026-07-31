import type { LogicCondition, LogicOperator, LogicRule } from '../components/builder/logic/types'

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

export function evaluateRule(
  rule: LogicRule,
  answers: Record<string, string | null | undefined>,
): boolean {
  if (!rule.conditions?.length) return false
  return rule.conditions.every((condition) => evaluateCondition(condition, answers))
}

/** Première règle matchant depuis sourcePageId → targetPageId, sinon next séquentiel. */
export function resolveNextPageId(
  currentPageId: string,
  pages: Array<{ id: string }>,
  logicRules: LogicRule[],
  answers: Record<string, string | null | undefined>,
): string | null {
  const matching = logicRules.find(
    (rule) =>
      rule.sourcePageId === currentPageId &&
      evaluateRule(rule, answers) &&
      pages.some((page) => page.id === rule.targetPageId),
  )
  if (matching) return matching.targetPageId

  const index = pages.findIndex((page) => page.id === currentPageId)
  if (index < 0 || index >= pages.length - 1) return null
  return pages[index + 1]?.id ?? null
}
