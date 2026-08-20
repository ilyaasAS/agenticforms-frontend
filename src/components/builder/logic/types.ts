/** Types du moteur de logique & calculs (Style Fillout). */

import type { VisibilityGroup, VisibilityRefKind } from '../../../forms/visibilityLogic'

export type LogicOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'gt'
  | 'lt'
  | 'is_empty'
  | 'is_not_empty'

export type LogicCondition = {
  fieldId: string
  operator: LogicOperator
  value: string
}

export type LogicRule = {
  id: string
  sourcePageId: string
  targetPageId: string
  /** Ancien format plat (AND). Conservé pour rétrocompatibilité. */
  conditions: LogicCondition[]
  /** Conditions Fillout (simple + groupes AND/OR, URL/contact/champs). */
  logic?: VisibilityGroup | null
  /** Branche DEFAULT (fallback) depuis la page source. */
  isDefault?: boolean
}

export type CalculationType = 'number' | 'text' | 'duration'

export type DurationUnit = 'years' | 'months' | 'weeks' | 'days' | 'hours' | 'minutes'

export type CalculationOperation = 'assign' | 'add' | 'subtract' | 'multiply' | 'divide'

export type CalculationRule = {
  id: string
  label?: string
  /** Ancien format (AND plat). Conservé pour rétrocompatibilité. */
  conditions: LogicCondition[]
  /** Conditions Fillout (simple + groupes AND/OR). */
  logic?: VisibilityGroup | null
  operation?: CalculationOperation
  always?: boolean
  resultValue: string
}

export type Calculation = {
  id: string
  name: string
  type: CalculationType
  initialValue: string
  rules: CalculationRule[]
  /** Durée Fillout : champ date/heure de début. */
  startFieldId?: string
  startRefKind?: VisibilityRefKind
  /** Durée Fillout : champ date/heure de fin. */
  endFieldId?: string
  endRefKind?: VisibilityRefKind
  /** Durée Fillout : années, mois, semaines, jours, heures, minutes. */
  units?: DurationUnit
}

export const LOGIC_OPERATOR_OPTIONS: Array<{ value: LogicOperator; label: string }> = [
  { value: 'equals', label: 'égal à' },
  { value: 'not_equals', label: 'différent de' },
  { value: 'contains', label: 'contient' },
  { value: 'gt', label: 'supérieur à' },
  { value: 'lt', label: 'inférieur à' },
  { value: 'is_empty', label: 'est vide' },
  { value: 'is_not_empty', label: 'n’est pas vide' },
]

export const CALCULATION_TYPE_OPTIONS: Array<{ value: CalculationType; label: string }> = [
  { value: 'number', label: 'Nombre' },
  { value: 'text', label: 'Texte' },
  { value: 'duration', label: 'Durée' },
]

export const DURATION_UNIT_OPTIONS: Array<{ value: DurationUnit; label: string }> = [
  { value: 'years', label: 'Années' },
  { value: 'months', label: 'Mois' },
  { value: 'weeks', label: 'Semaines' },
  { value: 'days', label: 'Jours' },
  { value: 'hours', label: 'Heures' },
  { value: 'minutes', label: 'Minutes' },
]

export const DURATION_DATE_FIELD_TYPES = ['DATE', 'DATE_TIME', 'TIME', 'DATE_RANGE'] as const

export function parseDurationUnit(raw: unknown): DurationUnit {
  if (
    raw === 'years' ||
    raw === 'months' ||
    raw === 'weeks' ||
    raw === 'hours' ||
    raw === 'minutes' ||
    raw === 'days'
  ) {
    return raw
  }
  return 'days'
}

export function parseDurationRefKind(raw: unknown): VisibilityRefKind {
  if (raw === 'url' || raw === 'datetime' || raw === 'calculation' || raw === 'contact') {
    return raw
  }
  return 'field'
}

export const CALCULATION_OPERATION_OPTIONS: Array<{
  value: CalculationOperation
  label: string
  types?: CalculationType[]
}> = [
  { value: 'assign', label: 'Attribuer' },
  { value: 'add', label: 'Ajouter', types: ['number'] },
  { value: 'subtract', label: 'Soustraire', types: ['number'] },
  { value: 'multiply', label: 'Multiplier', types: ['number'] },
  { value: 'divide', label: 'Diviser', types: ['number'] },
]

export function createLogicId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function createEmptyCalculation(type: CalculationType = 'text'): Calculation {
  return {
    id: createLogicId('calc'),
    name: '',
    type,
    initialValue: type === 'number' ? '0' : '',
    rules: [],
    startFieldId: '',
    startRefKind: 'field',
    endFieldId: '',
    endRefKind: 'field',
    units: 'days',
  }
}

export function createEmptyCalculationRule(): CalculationRule {
  return {
    id: createLogicId('rule'),
    label: 'Règle',
    conditions: [],
    logic: null,
    operation: 'assign',
    always: false,
    resultValue: '',
  }
}

export function createEmptyLogicRule(
  sourcePageId: string,
  targetPageId: string,
  options?: { isDefault?: boolean },
): LogicRule {
  return {
    id: createLogicId('logic'),
    sourcePageId,
    targetPageId,
    conditions: [],
    logic: null,
    isDefault: options?.isDefault === true,
  }
}
