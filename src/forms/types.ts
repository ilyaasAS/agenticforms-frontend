export type FormStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export type FieldType =
  | 'TEXT'
  | 'EMAIL'
  | 'NUMBER'
  | 'TEXTAREA'
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'
  | 'CHECKBOX'
  | 'RATING'
  | 'DATE'
  | 'PHONE'
  | 'DROPDOWN'
  | 'MULTISELECT'
  | 'SWITCH'
  | 'DATE_TIME'
  | 'TIME'
  | 'DATE_RANGE'
  | 'RANKING'
  | 'SLIDER'
  | 'OPINION_SCALE'
  | 'RICH_TEXT'
  | 'CURRENCY'
  | 'URL'
  | 'COLOR'
  | 'PASSWORD'
  | 'FILE'
  | 'SIGNATURE'
  | 'VOICE'
  | 'CAPTCHA'
  | 'LOCATION'
  | 'TABLE'
  | 'ADDRESS'
  | 'PICTURE_CHOICE'
  | 'CHOICE_MATRIX'
  | 'DISPLAY_H1'
  | 'DISPLAY_HEADING'
  | 'DISPLAY_PARAGRAPH'
  | 'DISPLAY_BANNER'
  | 'DISPLAY_IMAGE'
  | 'DISPLAY_VIDEO'
  | 'DISPLAY_PDF'
  | 'DISPLAY_HTML'
  | 'DISPLAY_DIVIDER'
  | 'DISPLAY_SOCIAL'
  | 'SECTION_COLLAPSE'
  | 'PROGRESS_BAR'
  | 'SUBMISSION_PICKER'
  | 'SUBFORM'

export type FormSummary = {
  id: number
  workspaceId: number
  title: string
  description: string | null
  status: FormStatus
  fieldCount: number
  createdById: number | null
  createdAt: string
  updatedAt: string
}

export type FieldSettings = {
  caption?: string
  defaultValue?: string
  halfWidth?: boolean
  hideAlways?: boolean
  /** show_when | hide_when */
  hideMode?: 'show_when' | 'hide_when' | null
  minLength?: number | null
  maxLength?: number | null
  validationPattern?: 'none' | 'email' | 'phone' | 'regex' | string
  validationRegex?: string
  errorMessage?: string
}

export type FormField = {
  id: number
  formId: number
  label: string
  fieldType: FieldType
  required: boolean
  displayOrder: number
  options: string[]
  placeholder: string | null
  uiComponent?: string | null
  settings?: FieldSettings | null
  createdAt: string
  updatedAt: string
}

export type FormPageApi = {
  id: string
  type: string
  title: string
  description?: string | null
  fieldIds: number[]
  buttonText?: string | null
  imageAboveTitle?: string | null
  coverMediaUrl?: string | null
  customCoverLayout?: string | null
}

export type FormDetail = {
  id: number
  workspaceId: number
  title: string
  description: string | null
  status: FormStatus
  createdById: number | null
  fields: FormField[]
  logicRules?: LogicRuleApi[]
  calculations?: CalculationApi[]
  pages?: FormPageApi[]
  createdAt: string
  updatedAt: string
}

export type LogicConditionApi = {
  fieldId: string
  operator: string
  value: string | null
}

export type LogicRuleApi = {
  id: string
  sourcePageId: string
  targetPageId: string
  conditions: LogicConditionApi[]
}

export type CalculationRuleApi = {
  id: string
  label?: string | null
  conditions: LogicConditionApi[]
  resultValue?: string | null
}

export type CalculationApi = {
  id: string
  name: string
  type: string
  initialValue?: string | null
  rules: CalculationRuleApi[]
}

export type CreateFormPayload = {
  title: string
  description?: string | null
  status?: FormStatus
  fields?: CreateFormFieldPayload[]
  logicRules?: LogicRuleApi[]
  calculations?: CalculationApi[]
  pages?: FormPageApi[]
}

export type UpdateFormPayload = {
  title?: string
  description?: string | null
  status?: FormStatus
  logicRules?: LogicRuleApi[]
  calculations?: CalculationApi[]
  pages?: FormPageApi[]
}

export type CreateFormFieldPayload = {
  label: string
  fieldType: FieldType
  required?: boolean
  displayOrder?: number
  options?: string[]
  placeholder?: string | null
  uiComponent?: string | null
  settings?: FieldSettings | null
}

export type UpdateFormFieldPayload = {
  label?: string
  fieldType?: FieldType
  required?: boolean
  displayOrder?: number
  options?: string[]
  placeholder?: string | null
  uiComponent?: string | null
  settings?: FieldSettings | null
}

export type ReorderFormFieldsPayload = {
  fieldIds: number[]
}

export type FormResultsField = {
  id: number
  label: string
  fieldType?: FieldType | string
  displayOrder: number
  options?: string[]
}

export type FormSubmissionRow = {
  id: number
  submittedAt: string
  /** Jackson sérialise les clés Long en string. */
  answers: Record<string, string | null>
}

export type FormResults = {
  formId: number
  title: string
  submissionCount: number
  viewCount: number
  completionRate: number | null
  fields: FormResultsField[]
  submissions: FormSubmissionRow[]
}

export type InProgressSession = {
  sessionId: string
  formId: number
  lastFieldId: number | null
  lastFieldLabel: string | null
  currentStep: number
  totalSteps: number
  progressPercent: number
  answers: Record<string, string | null>
  updatedAt: string
  createdAt: string
}

export function formStatusLabel(status: FormStatus): 'Actif' | 'Brouillon' | 'Archivé' {
  switch (status) {
    case 'PUBLISHED':
      return 'Actif'
    case 'ARCHIVED':
      return 'Archivé'
    case 'DRAFT':
    default:
      return 'Brouillon'
  }
}

/** Relatif FR à partir d'un ISO datetime (ex: "5 min", "2 h", "1 j"). */
export function parseApiDate(isoDate: string): Date {
  const trimmed = isoDate.trim()
  if (!trimmed) {
    return new Date(Number.NaN)
  }
  // Sans offset → traiter comme UTC (évite le biais LocalDateTime / Docker UTC vs navigateur local).
  const hasZone = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(trimmed)
  if (!hasZone && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
    return new Date(`${trimmed}Z`)
  }
  return new Date(trimmed)
}

export function formatModifiedAgo(isoDate: string): string {
  const date = parseApiDate(isoDate)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  const diffMs = Math.max(0, Date.now() - date.getTime())
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) {
    return 'à l’instant'
  }
  if (minutes < 60) {
    return `${minutes} min`
  }

  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return `${hours} h`
  }

  const days = Math.floor(hours / 24)
  if (days < 30) {
    return `${days} j`
  }

  const months = Math.floor(days / 30)
  if (months < 12) {
    return `${months} mois`
  }

  const years = Math.floor(days / 365)
  return `${years} an${years > 1 ? 's' : ''}`
}
