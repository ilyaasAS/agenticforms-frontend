import type { FieldType } from '../../../forms/types'

export const QUICK_CHANGE_TYPES: Array<{ value: FieldType; label: string }> = [
  { value: 'TEXT', label: 'Short answer' },
  { value: 'TEXTAREA', label: 'Long answer' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'PHONE', label: 'Phone' },
  { value: 'PASSWORD', label: 'Password' },
  { value: 'URL', label: 'URL' },
  { value: 'COLOR', label: 'Color picker' },
  { value: 'NUMBER', label: 'Number' },
  { value: 'DATE', label: 'Date' },
]

export function fieldTypeDisplayName(type: FieldType | undefined): string {
  if (!type) return 'Field'
  return QUICK_CHANGE_TYPES.find((item) => item.value === type)?.label ?? type.replaceAll('_', ' ')
}
