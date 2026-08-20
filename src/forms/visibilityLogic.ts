import { createLogicId } from '../components/builder/logic/types'

export type VisibilityRefKind = 'field' | 'url' | 'datetime' | 'calculation' | 'contact'

export type VisibilityOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'is_empty'
  | 'is_not_empty'

export type VisibilityJoin = 'and' | 'or'

export type VisibilityCondition = {
  id: string
  type: 'condition'
  refKind: VisibilityRefKind
  refId: string
  operator: VisibilityOperator | ''
  value: string
}

export type VisibilityGroup = {
  id: string
  type: 'group'
  join: VisibilityJoin
  children: VisibilityNode[]
}

export type VisibilityNode = VisibilityCondition | VisibilityGroup

export type HideMode = 'show_when' | 'hide_when'

export const VISIBILITY_OPERATOR_OPTIONS: Array<{
  value: VisibilityOperator
  label: string
}> = [
  { value: 'equals', label: 'égale' },
  { value: 'not_equals', label: "n'est pas égal" },
  { value: 'contains', label: 'contient' },
  { value: 'not_contains', label: 'ne contient pas' },
  { value: 'is_empty', label: 'est vide' },
  { value: 'is_not_empty', label: "n'est pas vide" },
]

export function createVisibilityCondition(): VisibilityCondition {
  return {
    id: createLogicId('cond'),
    type: 'condition',
    refKind: 'field',
    refId: '',
    operator: '',
    value: '',
  }
}

export function createVisibilityGroup(
  children: VisibilityNode[] = [],
): VisibilityGroup {
  return {
    id: createLogicId('grp'),
    type: 'group',
    join: 'and',
    children,
  }
}

export function isVisibilityGroup(node: VisibilityNode | null | undefined): node is VisibilityGroup {
  return node != null && node.type === 'group'
}

export function isVisibilityCondition(
  node: VisibilityNode | null | undefined,
): node is VisibilityCondition {
  return node != null && node.type === 'condition'
}

export function visibilityLogicHasRules(logic: VisibilityGroup | null | undefined): boolean {
  if (!logic) return false
  return countVisibilityNodes(logic) > 0
}

export function countVisibilityNodes(node: VisibilityNode | null | undefined): number {
  if (!node) return 0
  if (node.type === 'condition') return 1
  return node.children.reduce((sum, child) => sum + countVisibilityNodes(child), 0)
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function parseOperator(raw: unknown): VisibilityOperator | '' {
  if (
    raw === 'equals' ||
    raw === 'not_equals' ||
    raw === 'contains' ||
    raw === 'not_contains' ||
    raw === 'is_empty' ||
    raw === 'is_not_empty'
  ) {
    return raw
  }
  return ''
}

function parseRefKind(raw: unknown): VisibilityRefKind {
  if (
    raw === 'field' ||
    raw === 'url' ||
    raw === 'datetime' ||
    raw === 'calculation' ||
    raw === 'contact'
  ) {
    return raw
  }
  return 'field'
}

function parseJoin(raw: unknown): VisibilityJoin {
  return raw === 'or' ? 'or' : 'and'
}

export function parseVisibilityNode(raw: unknown): VisibilityNode | null {
  const record = asRecord(raw)
  if (!record) return null
  const type = record.type === 'group' ? 'group' : record.type === 'condition' ? 'condition' : null
  if (type === 'group' || (type == null && Array.isArray(record.children))) {
    const children = Array.isArray(record.children)
      ? record.children
          .map((item) => parseVisibilityNode(item))
          .filter((item): item is VisibilityNode => item != null)
      : []
    return {
      id: typeof record.id === 'string' && record.id ? record.id : createLogicId('grp'),
      type: 'group',
      join: parseJoin(record.join),
      children,
    }
  }
  if (type === 'condition' || typeof record.refId === 'string' || typeof record.operator === 'string') {
    return {
      id: typeof record.id === 'string' && record.id ? record.id : createLogicId('cond'),
      type: 'condition',
      refKind: parseRefKind(record.refKind),
      refId: typeof record.refId === 'string' ? record.refId : '',
      operator: parseOperator(record.operator),
      value: typeof record.value === 'string' ? record.value : '',
    }
  }
  return null
}

export function parseVisibilityLogic(raw: unknown): VisibilityGroup | null {
  const node = parseVisibilityNode(raw)
  if (!node) return null
  if (node.type === 'group') return node
  return createVisibilityGroup([node])
}

export type VisibilityEvalContext = {
  answers: Record<string, string | null | undefined>
  urlParams?: Record<string, string | null | undefined>
  calcValues?: Record<string, string | null | undefined>
  contact?: Record<string, string | null | undefined>
  now?: Date
  locale?: string
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base)
  next.setDate(next.getDate() + days)
  return next
}

function formatDateFr(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatTimeFr(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function resolveDatetimeValue(refId: string, now: Date, locale: string): string {
  if (refId === 'today' || refId === 'date.today') return formatDateFr(now, locale)
  if (refId === 'yesterday' || refId === 'date.yesterday') return formatDateFr(addDays(now, -1), locale)
  if (refId === 'tomorrow' || refId === 'date.tomorrow') return formatDateFr(addDays(now, 1), locale)
  if (refId === 'now' || refId === 'date.now') return formatTimeFr(now, locale)
  const plus = /^(?:date\.plus_days:)?(-?\d+)$/.exec(refId)
  if (plus && refId.includes('plus_days')) {
    return formatDateFr(addDays(now, Number(plus[1])), locale)
  }
  const plusToken = /^date\.plus_days:(-?\d+)$/.exec(refId)
  if (plusToken) return formatDateFr(addDays(now, Number(plusToken[1])), locale)
  if (refId === 'n7') return formatDateFr(addDays(now, 7), locale)
  if (refId === 'n30') return formatDateFr(addDays(now, 30), locale)
  return ''
}

function lookup(map: Record<string, string | null | undefined> | undefined, key: string): string {
  if (!map || !key) return ''
  const value = map[key]
  return value == null ? '' : String(value)
}

export function resolveVisibilityRefValue(
  kind: VisibilityRefKind,
  refId: string,
  ctx: VisibilityEvalContext,
): string {
  const now = ctx.now ?? new Date()
  const locale = ctx.locale ?? 'fr-FR'
  switch (kind) {
    case 'field':
      return lookup(ctx.answers, refId).trim()
    case 'url':
      return lookup(ctx.urlParams, refId).trim()
    case 'datetime':
      return resolveDatetimeValue(refId, now, locale).trim()
    case 'calculation':
      return lookup(ctx.calcValues, refId).trim()
    case 'contact':
      return lookup(ctx.contact, refId).trim()
    default:
      return ''
  }
}

export function resolveValueTokens(raw: string, ctx: VisibilityEvalContext): string {
  if (!raw.includes('{{')) return raw
  return raw.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_full, inner: string) => {
    const token = inner.trim()
    if (token.startsWith('url.')) return resolveVisibilityRefValue('url', token.slice(4), ctx)
    if (token.startsWith('date.')) return resolveVisibilityRefValue('datetime', token, ctx)
    if (token.startsWith('contact.')) return resolveVisibilityRefValue('contact', token.slice(8), ctx)
    const field = /^field:(\d+)$/.exec(token)
    if (field) return resolveVisibilityRefValue('field', field[1], ctx)
    const calc = /^calc:(.+)$/.exec(token)
    if (calc) return resolveVisibilityRefValue('calculation', calc[1], ctx)
    return ''
  })
}

export function evaluateVisibilityCondition(
  condition: VisibilityCondition,
  ctx: VisibilityEvalContext,
): boolean {
  const left = resolveVisibilityRefValue(condition.refKind, condition.refId, ctx)
  const right = resolveValueTokens(condition.value ?? '', ctx).trim()
  const leftCmp = left.toLowerCase()
  const rightCmp = right.toLowerCase()

  switch (condition.operator) {
    case 'is_empty':
      return left === ''
    case 'is_not_empty':
      return left !== ''
    case 'equals':
      return leftCmp === rightCmp
    case 'not_equals':
      return leftCmp !== rightCmp
    case 'contains':
      return rightCmp !== '' && leftCmp.includes(rightCmp)
    case 'not_contains':
      return rightCmp === '' || !leftCmp.includes(rightCmp)
    default:
      return false
  }
}

export function evaluateVisibilityNode(
  node: VisibilityNode,
  ctx: VisibilityEvalContext,
): boolean {
  if (node.type === 'condition') {
    if (!node.refId || !node.operator) return false
    return evaluateVisibilityCondition(node, ctx)
  }
  const children = node.children
  if (children.length === 0) return true
  if (node.join === 'or') {
    return children.some((child) => evaluateVisibilityNode(child, ctx))
  }
  return children.every((child) => evaluateVisibilityNode(child, ctx))
}

export function isElementVisible(options: {
  hideAlways?: boolean | null
  hideMode?: HideMode | null
  visibilityLogic?: VisibilityGroup | null
  ctx: VisibilityEvalContext
}): boolean {
  if (options.hideAlways) return false
  const logic = options.visibilityLogic
  if (!logic || !visibilityLogicHasRules(logic)) return true
  const matched = evaluateVisibilityNode(logic, options.ctx)
  const mode: HideMode = options.hideMode === 'hide_when' ? 'hide_when' : 'show_when'
  return mode === 'show_when' ? matched : !matched
}

export function operatorNeedsValue(operator: VisibilityOperator | ''): boolean {
  if (!operator) return false
  return operator !== 'is_empty' && operator !== 'is_not_empty'
}

/** @internal used by datetime formatting tests / labels */
export function formatVisibilityNow(now = new Date(), locale = 'fr-FR'): string {
  return `${formatDateFr(now, locale)} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`
}
