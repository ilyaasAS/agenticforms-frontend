/** Types du moteur de logique & calculs (Style Fillout). */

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
  conditions: LogicCondition[]
}

export type CalculationType = 'number' | 'text' | 'duration'

export type CalculationRule = {
  id: string
  label?: string
  conditions: LogicCondition[]
  resultValue: string
}

export type Calculation = {
  id: string
  name: string
  type: CalculationType
  initialValue: string
  rules: CalculationRule[]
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
  { value: 'number', label: 'Number' },
  { value: 'text', label: 'Text' },
  { value: 'duration', label: 'Duration' },
]

export function createLogicId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function createEmptyCalculation(): Calculation {
  return {
    id: createLogicId('calc'),
    name: 'New calculation',
    type: 'number',
    initialValue: '0',
    rules: [],
  }
}

export function createEmptyCalculationRule(): CalculationRule {
  return {
    id: createLogicId('rule'),
    label: 'Rule',
    conditions: [],
    resultValue: '',
  }
}

export function createEmptyLogicRule(sourcePageId: string, targetPageId: string): LogicRule {
  return {
    id: createLogicId('logic'),
    sourcePageId,
    targetPageId,
    conditions: [{ fieldId: '', operator: 'equals', value: '' }],
  }
}
