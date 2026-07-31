import type {
  CreateFormFieldPayload,
  FieldType,
  FormDetail,
  FormField,
  FormPageApi,
  FormStatus,
  FormSummary,
} from './types'
import type {
  Calculation,
  CalculationType,
  LogicOperator,
  LogicRule,
} from '../components/builder/logic/types'
import type {
  FormEntity,
  FormPage,
  FormPageType,
  FormQuestion,
  FormThemeId,
  QuestionType,
} from '../components/dashboard/forms/formData'

const QUESTION_TO_FIELD: Record<QuestionType, FieldType> = {
  texte: 'TEXT',
  email: 'EMAIL',
  choix_unique: 'SINGLE_CHOICE',
  choix_multiple: 'MULTIPLE_CHOICE',
  note: 'RATING',
  checkbox: 'CHECKBOX',
}

const FIELD_TO_QUESTION: Partial<Record<FieldType, QuestionType>> = {
  TEXT: 'texte',
  EMAIL: 'email',
  NUMBER: 'texte',
  TEXTAREA: 'texte',
  SINGLE_CHOICE: 'choix_unique',
  MULTIPLE_CHOICE: 'choix_multiple',
  CHECKBOX: 'checkbox',
  RATING: 'note',
  DATE: 'texte',
  PHONE: 'texte',
  DROPDOWN: 'choix_unique',
  MULTISELECT: 'choix_multiple',
  SWITCH: 'choix_unique',
  DATE_TIME: 'texte',
  TIME: 'texte',
  DATE_RANGE: 'texte',
  RANKING: 'choix_multiple',
  SLIDER: 'note',
  OPINION_SCALE: 'note',
  RICH_TEXT: 'texte',
  CURRENCY: 'texte',
  URL: 'texte',
  COLOR: 'texte',
  PASSWORD: 'texte',
  FILE: 'texte',
  SIGNATURE: 'texte',
  VOICE: 'texte',
  CAPTCHA: 'texte',
  LOCATION: 'texte',
  TABLE: 'texte',
  ADDRESS: 'texte',
  PICTURE_CHOICE: 'choix_unique',
  CHOICE_MATRIX: 'choix_multiple',
}

export function questionTypeToFieldType(type: QuestionType): FieldType {
  return QUESTION_TO_FIELD[type]
}

export function fieldTypeToQuestionType(type: FieldType): QuestionType {
  return FIELD_TO_QUESTION[type] ?? 'texte'
}

export function questionToCreateFieldPayload(
  question: FormQuestion,
  displayOrder?: number,
): CreateFormFieldPayload {
  return {
    label: question.texte_question,
    fieldType: question.fieldType ?? questionTypeToFieldType(question.type_question),
    required: Boolean(question.required),
    displayOrder: displayOrder ?? question.ordre - 1,
    options: question.options,
    placeholder: question.placeholder ?? null,
    uiComponent: question.uiComponent ?? null,
    settings: question.settings ?? null,
  }
}

export function fieldToQuestion(field: FormField): FormQuestion {
  return {
    id_question: field.id,
    texte_question: field.label,
    type_question: fieldTypeToQuestionType(field.fieldType),
    ordre: field.displayOrder + 1,
    options: field.options?.length ? field.options : undefined,
    required: field.required,
    placeholder: field.placeholder ?? undefined,
    fieldType: field.fieldType,
    uiComponent: field.uiComponent ?? undefined,
    settings: field.settings ?? undefined,
  }
}

export function statusFromPublished(published: boolean): FormStatus {
  return published ? 'PUBLISHED' : 'DRAFT'
}

export function publishedFromStatus(status: FormStatus | string): boolean {
  return status === 'PUBLISHED'
}

type EntityExtras = {
  themeId?: FormThemeId
  backgroundImage?: string | null
  prompt_ia?: string | null
  id_agent?: number | null
}

function normalizeLogicRules(raw: FormDetail['logicRules']): LogicRule[] {
  if (!raw?.length) return []
  return raw.map((rule) => ({
    id: rule.id,
    sourcePageId: rule.sourcePageId,
    targetPageId: rule.targetPageId,
    conditions: (rule.conditions ?? []).map((condition) => ({
      fieldId: condition.fieldId,
      operator: (condition.operator as LogicOperator) || 'equals',
      value: condition.value ?? '',
    })),
  }))
}

function normalizeCalculations(raw: FormDetail['calculations']): Calculation[] {
  if (!raw?.length) return []
  return raw.map((calc) => ({
    id: calc.id,
    name: calc.name,
    type: (['number', 'text', 'duration'].includes(calc.type)
      ? calc.type
      : 'number') as CalculationType,
    initialValue: calc.initialValue ?? '',
    rules: (calc.rules ?? []).map((rule) => ({
      id: rule.id,
      label: rule.label ?? undefined,
      conditions: (rule.conditions ?? []).map((condition) => ({
        fieldId: condition.fieldId,
        operator: (condition.operator as LogicOperator) || 'equals',
        value: condition.value ?? '',
      })),
      resultValue: rule.resultValue ?? '',
    })),
  }))
}

export function pagesToApi(pages: FormPage[]): FormPageApi[] {
  return pages.map((page) => ({
    id: page.id,
    type: page.type,
    title: page.title,
    description: page.description ?? '',
    fieldIds: page.questions
      .map((q) => q.id_question)
      .filter((id) => Number.isFinite(id) && id > 0),
    buttonText: page.buttonText ?? null,
    imageAboveTitle: page.imageAboveTitle ?? null,
    coverMediaUrl: page.coverMediaUrl ?? null,
    customCoverLayout: page.customCoverLayout ?? null,
  }))
}

function defaultPagesFromFields(title: string, description: string | null, questions: FormQuestion[]): FormPage[] {
  return [
    {
      id: 'cover',
      type: 'cover',
      title,
      description: description ?? 'Description (optionnel)',
      questions: [],
      buttonText: 'Start',
      customCoverLayout: 'centered',
      imageAboveTitle: null,
      coverMediaUrl: null,
    },
    {
      id: 'page-1',
      type: 'form',
      title: 'Questions',
      description: '',
      questions,
    },
    {
      id: 'ending',
      type: 'ending',
      title: 'Merci',
      description:
        'Créé avec AgenticForms, la façon simple de faire des formulaires puissants.',
      questions: [],
    },
  ]
}

function rebuildPagesFromApi(
  detail: FormDetail,
  questionsById: Map<number, FormQuestion>,
): FormPage[] {
  if (!detail.pages?.length) {
    return defaultPagesFromFields(
      detail.title,
      detail.description,
      [...questionsById.values()].sort((a, b) => a.ordre - b.ordre),
    )
  }

  return detail.pages.map((page) => {
    const type = (page.type as FormPageType) || 'form'
    const questions = (page.fieldIds ?? [])
      .map((id) => questionsById.get(id))
      .filter((q): q is FormQuestion => q != null)
    const layout = page.customCoverLayout
    return {
      id: page.id,
      type,
      title: page.title || type,
      description: page.description ?? '',
      questions,
      buttonText: page.buttonText ?? (type === 'cover' ? 'Start' : undefined),
      imageAboveTitle: page.imageAboveTitle ?? null,
      coverMediaUrl: page.coverMediaUrl ?? null,
      customCoverLayout:
        layout === 'centered' ||
        layout === 'split-left' ||
        layout === 'split-right' ||
        layout === 'card'
          ? layout
          : type === 'cover'
            ? 'centered'
            : undefined,
    }
  })
}

/** Construit l'entité éditeur à partir du détail API (pages UI locales). */
export function apiDetailToEntity(detail: FormDetail, extras: EntityExtras = {}): FormEntity {
  const questions = [...detail.fields]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map(fieldToQuestion)
  const questionsById = new Map(questions.map((q) => [q.id_question, q]))

  return {
    id_form: detail.id,
    title: detail.title,
    prompt_ia: extras.prompt_ia ?? null,
    create_date: detail.createdAt,
    share_link: `http://localhost:5173/t/${detail.id}`,
    themeId: extras.themeId ?? 'dark',
    backgroundImage: extras.backgroundImage ?? null,
    published: publishedFromStatus(detail.status),
    status: detail.status,
    id_agent: extras.id_agent ?? null,
    logicRules: normalizeLogicRules(detail.logicRules),
    calculations: normalizeCalculations(detail.calculations),
    pages: rebuildPagesFromApi(detail, questionsById),
  }
}

export function apiSummaryToEntityStub(summary: FormSummary, extras: EntityExtras = {}): FormEntity {
  return apiDetailToEntity(
    {
      id: summary.id,
      workspaceId: summary.workspaceId,
      title: summary.title,
      description: summary.description,
      status: summary.status,
      createdById: summary.createdById,
      fields: [],
      createdAt: summary.createdAt,
      updatedAt: summary.updatedAt,
    },
    extras,
  )
}

/** Applique Form.title comme source de vérité sur la page couverture. */
export function syncCoverTitleWithFormTitle(entity: FormEntity, title: string): FormEntity {
  return {
    ...entity,
    title,
    pages: entity.pages.map((page) =>
      page.type === 'cover' ? { ...page, title } : page,
    ),
  }
}

/** Collecte les questions de toutes les pages de type formulaire. */
export function collectFormQuestions(entity: FormEntity): FormQuestion[] {
  return entity.pages
    .filter((page) => page.type === 'form')
    .flatMap((page) => page.questions)
    .map((question, index) => ({ ...question, ordre: index + 1 }))
}

export function applyQuestionsToEntity(
  entity: FormEntity,
  questions: FormQuestion[],
): FormEntity {
  let applied = false
  const pages = entity.pages.map((page) => {
    if (page.type !== 'form' || applied) {
      return page
    }
    applied = true
    return { ...page, questions }
  })
  return { ...entity, pages }
}

/** Place les questions sur la page active (form) en préservant les autres pages. */
export function assignQuestionToPage(
  entity: FormEntity,
  pageId: string,
  question: FormQuestion,
): FormEntity {
  return {
    ...entity,
    pages: entity.pages.map((page) => {
      if (page.id !== pageId) {
        return {
          ...page,
          questions: page.questions.filter((q) => q.id_question !== question.id_question),
        }
      }
      const without = page.questions.filter((q) => q.id_question !== question.id_question)
      return { ...page, questions: [...without, question] }
    }),
  }
}
