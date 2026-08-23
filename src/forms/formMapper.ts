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
  CalculationOperation,
  CalculationType,
  LogicOperator,
  LogicRule,
} from '../components/builder/logic/types'
import { parseDurationRefKind, parseDurationUnit } from '../components/builder/logic/types'
import { parseVisibilityLogic } from './visibilityLogic'
import type {
  FormEntity,
  FormPage,
  FormPageType,
  FormQuestion,
  FormThemeId,
  QuestionType,
} from '../components/dashboard/forms/formData'
import { normalizeEndingBlocks } from '../components/builder/ending/endingTypes'
import { normalizeProgressBar } from '../components/builder/progress/FormProgressBarView'
import { normalizeCanvasOrder } from '../components/builder/fields/formEndingBridge'
import { normalizeReviewConfig } from '../components/builder/review/reviewTypes'
import { normalizeLoginConfig } from '../components/builder/login/loginTypes'
import { normalizePaymentConfig } from '../components/builder/payment/paymentTypes'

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
    logic: parseVisibilityLogic(rule.logic) ?? null,
    isDefault: rule.isDefault === true,
  }))
}

function parseCalculationOperation(raw: unknown): CalculationOperation {
  if (
    raw === 'assign' ||
    raw === 'add' ||
    raw === 'subtract' ||
    raw === 'multiply' ||
    raw === 'divide'
  ) {
    return raw
  }
  return 'assign'
}

export function normalizeCalculations(raw: FormDetail['calculations'] | undefined): Calculation[] {
  if (!raw?.length) return []
  return raw.map((calc) => ({
    id: calc.id,
    name: calc.name,
    type: (['number', 'text', 'duration'].includes(calc.type)
      ? calc.type
      : 'number') as CalculationType,
    initialValue: calc.initialValue ?? '',
    startFieldId: calc.startFieldId ?? '',
    startRefKind: parseDurationRefKind(calc.startRefKind),
    endFieldId: calc.endFieldId ?? '',
    endRefKind: parseDurationRefKind(calc.endRefKind),
    units: parseDurationUnit(calc.units),
    rules: (calc.rules ?? []).map((rule) => ({
      id: rule.id,
      label: rule.label ?? undefined,
      conditions: (rule.conditions ?? []).map((condition) => ({
        fieldId: condition.fieldId,
        operator: (condition.operator as LogicOperator) || 'equals',
        value: condition.value ?? '',
      })),
      logic: parseVisibilityLogic(rule.logic) ?? null,
      operation: parseCalculationOperation(rule.operation),
      always: rule.always === true,
      resultValue: rule.resultValue ?? '',
    })),
  }))
}

export function pagesToApi(pages: FormPage[]): FormPageApi[] {
  return pages.map((page) => ({
    id: page.id,
    type: page.type,
    title: page.title,
    navLabel: page.navLabel ?? null,
    description: page.description ?? '',
    fieldIds: page.questions
      .map((q) => q.id_question)
      .filter((id) => Number.isFinite(id) && id > 0),
    buttonText: page.buttonText ?? null,
    headerImage: page.headerImage ?? null,
    coverLayoutMedia: page.coverLayoutMedia ?? null,
    coverImagePosition: page.coverImagePosition ?? null,
    customCoverLayout: page.customCoverLayout ?? null,
    endingConfig:
      page.type === 'ending'
        ? {
            type: page.endingConfig?.type ?? 'page',
            confetti: page.endingConfig?.confetti !== false,
            redirectUrl: page.endingConfig?.redirectUrl ?? null,
            targetFormId: page.endingConfig?.targetFormId ?? null,
            hideIcon: page.endingConfig?.hideIcon === true,
            hideBranding: page.endingConfig?.hideBranding === true,
            hideMainBlock: page.endingConfig?.hideMainBlock === true,
            showSchedulingDetails: page.endingConfig?.showSchedulingDetails === true,
            showPaymentDetails: page.endingConfig?.showPaymentDetails === true,
            blocks: page.endingConfig?.blocks ?? [],
          }
        : page.endingConfig
          ? {
              type: page.endingConfig.type ?? 'page',
              confetti: page.endingConfig.confetti !== false,
              redirectUrl: page.endingConfig.redirectUrl ?? null,
              targetFormId: page.endingConfig.targetFormId ?? null,
              hideIcon: page.endingConfig.hideIcon === true,
              hideBranding: page.endingConfig.hideBranding === true,
              hideMainBlock: page.endingConfig.hideMainBlock === true,
              showSchedulingDetails: page.endingConfig.showSchedulingDetails === true,
              showPaymentDetails: page.endingConfig.showPaymentDetails === true,
              blocks: page.endingConfig.blocks ?? [],
            }
          : null,
    reviewConfig: page.reviewConfig
      ? {
          showEditButtons: page.reviewConfig.showEditButtons !== false,
          showHiddenFields: page.reviewConfig.showHiddenFields === true,
          visibleFieldIds: page.reviewConfig.visibleFieldIds,
          submitButtonText: page.reviewConfig.submitButtonText ?? 'Soumettre',
          submitButtonAlign: page.reviewConfig.submitButtonAlign ?? 'right',
          submitButtonBg: page.reviewConfig.submitButtonBg ?? null,
          showSkipButton: page.reviewConfig.showSkipButton === true,
          skipButtonText: page.reviewConfig.skipButtonText ?? 'Passer',
          summaryHideAlways: page.reviewConfig.summaryHideAlways === true,
          summaryHideMode: page.reviewConfig.summaryHideMode ?? 'show_when',
          summaryVisibilityLogic: page.reviewConfig.summaryVisibilityLogic ?? null,
          buttonDisableLogic: page.reviewConfig.buttonDisableLogic ?? null,
          buttonHideMode: page.reviewConfig.buttonHideMode ?? 'show_when',
          buttonVisibilityLogic: page.reviewConfig.buttonVisibilityLogic ?? null,
        }
      : page.type === 'review'
        ? {
            showEditButtons: true,
            showHiddenFields: false,
            visibleFieldIds: null,
            submitButtonText: 'Soumettre',
            submitButtonAlign: 'right',
            submitButtonBg: null,
            showSkipButton: false,
            skipButtonText: 'Passer',
            summaryHideAlways: false,
            summaryHideMode: 'show_when',
            summaryVisibilityLogic: null,
            buttonDisableLogic: null,
            buttonHideMode: 'show_when',
            buttonVisibilityLogic: null,
          }
        : null,
    loginConfig: page.loginConfig
      ? {
          verificationType: page.loginConfig.verificationType,
          methods: page.loginConfig.methods,
          allowEditResponses: page.loginConfig.allowEditResponses,
          buttonText: page.loginConfig.buttonText,
          restrictDomains: page.loginConfig.restrictDomains,
          allowedDomains: page.loginConfig.allowedDomains,
          singleSubmissionLimit: page.loginConfig.singleSubmissionLimit,
          limitTitle: page.loginConfig.limitTitle,
          limitSubtitle: page.loginConfig.limitSubtitle,
          emailSubject: page.loginConfig.emailSubject,
          title: page.loginConfig.title,
          description: page.loginConfig.description,
          passwordConfigured: page.loginConfig.passwordConfigured,
        }
      : page.type === 'login'
        ? normalizeLoginConfig(null)
        : null,
    paymentConfig:
      page.type === 'payment' || page.paymentConfig
        ? (() => {
            const c = normalizePaymentConfig(page.paymentConfig)
            return {
              paymentType: c.paymentType,
              productName: c.productName,
              productDescription: c.productDescription,
              amount: c.amount,
              currency: c.currency,
              billingInterval: c.billingInterval,
              imageUrl: c.imageUrl,
              checkoutTitle: c.checkoutTitle,
              allowDiscountCodes: c.allowDiscountCodes,
              collectEmails: c.collectEmails,
              includeFreeTrial: c.includeFreeTrial,
              freeTrialDays: c.freeTrialDays,
              suggestPresetAmount: c.suggestPresetAmount,
              presetAmount: c.presetAmount,
              defineLimits: c.defineLimits,
              minAmount: c.minAmount,
              maxAmount: c.maxAmount,
              prefillFields: c.prefillFields,
              prefillEmailRef: c.prefillEmailRef,
              prefillNameRef: c.prefillNameRef,
              prefillPhoneRef: c.prefillPhoneRef,
              prefillDiscountRef: c.prefillDiscountRef,
              paymentMethods: c.paymentMethods,
              stripePaymentDescription: c.stripePaymentDescription,
              buttonText: c.buttonText,
              showTestimonial: c.showTestimonial,
              testimonial: c.testimonial,
              showWarning: c.showWarning,
              warningText: c.warningText,
              sendReceipt: c.sendReceipt,
            }
          })()
        : null,
    progressStepId: page.progressStepId ?? null,
    contentBlocks: page.contentBlocks ?? [],
    canvasOrder: page.canvasOrder
      ? page.canvasOrder.map((item) =>
          item.kind === 'block' ? `block:${item.id}` : `field:${item.id}`,
        )
      : null,
  }))
}

function defaultPagesFromFields(_title: string, description: string | null, questions: FormQuestion[]): FormPage[] {
  return [
    {
      id: 'cover',
      type: 'cover',
      navLabel: 'Couverture',
      title: '',
      description: description ?? 'Description (optionnel)',
      questions: [],
      buttonText: 'Commencer',
      customCoverLayout: 'centered',
      headerImage: null,
      coverLayoutMedia: null,
      coverImagePosition: null,
    },
    {
      id: 'page-1',
      type: 'form',
      navLabel: 'Questions',
      title: 'Questions',
      description: '',
      questions,
    },
    {
      id: 'ending',
      type: 'ending',
      navLabel: 'Merci',
      title: 'Merci',
      description:
        'Créé avec AgenticForms, la façon simple de faire des formulaires puissants.',
      questions: [],
      endingConfig: {
        type: 'page',
        confetti: true,
        hideIcon: false,
        hideBranding: false,
        hideMainBlock: false,
        showSchedulingDetails: false,
        showPaymentDetails: false,
        blocks: [{ id: 'thanks-main', type: 'thanks', label: 'Merci' }],
      },
    },
  ]
}

function ensureLoginPageFirst(pages: FormPage[]): FormPage[] {
  const loginIndex = pages.findIndex((page) => page.type === 'login')
  if (loginIndex <= 0) return pages
  const next = [...pages]
  const [loginPage] = next.splice(loginIndex, 1)
  next.unshift(loginPage)
  return next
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
      navLabel: page.navLabel ?? null,
      description: page.description ?? '',
      questions,
      buttonText: page.buttonText ?? (type === 'cover' ? 'Commencer' : undefined),
      headerImage: page.headerImage ?? page.imageAboveTitle ?? null,
      coverLayoutMedia: page.coverLayoutMedia ?? page.coverMediaUrl ?? null,
      coverImagePosition:
        page.coverImagePosition &&
        Number.isFinite(page.coverImagePosition.x) &&
        Number.isFinite(page.coverImagePosition.y)
          ? {
              x: Math.min(100, Math.max(0, page.coverImagePosition.x)),
              y: Math.min(100, Math.max(0, page.coverImagePosition.y)),
              scale: Math.min(
                2,
                Math.max(
                  1,
                  Number.isFinite(page.coverImagePosition.scale)
                    ? Number(page.coverImagePosition.scale)
                    : 1.2,
                ),
              ),
            }
          : null,
      customCoverLayout:
        layout === 'centered' ||
        layout === 'split-left' ||
        layout === 'split-right' ||
        layout === 'card'
          ? layout
          : type === 'cover'
            ? 'centered'
            : undefined,
      endingConfig:
        type === 'ending'
          ? {
              type:
                page.endingConfig?.type === 'new_form' ||
                page.endingConfig?.type === 'redirect' ||
                page.endingConfig?.type === 'page'
                  ? page.endingConfig.type
                  : 'page',
              confetti: page.endingConfig?.confetti !== false,
              redirectUrl: page.endingConfig?.redirectUrl ?? undefined,
              targetFormId: page.endingConfig?.targetFormId ?? undefined,
              hideIcon: page.endingConfig?.hideIcon === true,
              hideBranding: page.endingConfig?.hideBranding === true,
              hideMainBlock: page.endingConfig?.hideMainBlock === true,
              showSchedulingDetails: page.endingConfig?.showSchedulingDetails === true,
              showPaymentDetails: page.endingConfig?.showPaymentDetails === true,
              blocks: normalizeEndingBlocks(
                page.endingConfig?.blocks,
                page.endingConfig?.hideMainBlock === true,
              ),
            }
          : undefined,
      reviewConfig: type === 'review' ? normalizeReviewConfig(page.reviewConfig) : undefined,
      loginConfig: type === 'login' ? normalizeLoginConfig(page.loginConfig) : undefined,
      paymentConfig: type === 'payment' ? normalizePaymentConfig(page.paymentConfig) : undefined,
      progressStepId: page.progressStepId ?? null,
      contentBlocks: normalizeEndingBlocks(page.contentBlocks, true).filter(
        (block) => block.type !== 'thanks',
      ),
      canvasOrder: normalizeCanvasOrder(
        page.canvasOrder,
        normalizeEndingBlocks(page.contentBlocks, true).filter((block) => block.type !== 'thanks'),
        questions.map((q) => q.id_question),
      ),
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
    themeId: extras.themeId ?? (detail.themeId as FormThemeId | null | undefined) ?? 'dark',
    backgroundImage: extras.backgroundImage ?? null,
    published: publishedFromStatus(detail.status),
    status: detail.status,
    hasUnpublishedChanges: detail.hasUnpublishedChanges ?? detail.status !== 'PUBLISHED',
    publishedAt: detail.publishedAt ?? null,
    id_agent: extras.id_agent ?? null,
    logicRules: normalizeLogicRules(detail.logicRules),
    calculations: normalizeCalculations(detail.calculations),
    pages: ensureLoginPageFirst(rebuildPagesFromApi(detail, questionsById)),
    progressBar: normalizeProgressBar(detail.progressBar),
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

/** Met à jour le titre du formulaire (indépendant du titre de couverture). */
export function syncCoverTitleWithFormTitle(entity: FormEntity, title: string): FormEntity {
  return {
    ...entity,
    title,
  }
}

/** Collecte les questions de toutes les pages de type formulaire. */
export function collectFormQuestions(entity: FormEntity): FormQuestion[] {
  return entity.pages
    .filter((page) => page.type === 'form')
    .flatMap((page) => page.questions)
    .map((question, index) => ({ ...question, ordre: index + 1 }))
}

/**
 * Met à jour les questions en préservant leur page d'appartenance.
 * (L'ancien comportement déposait toute la liste sur la 1re page form —
 * ce qui synchronisait à tort Question et Q2 après add/delete.)
 */
export function applyQuestionsToEntity(
  entity: FormEntity,
  questions: FormQuestion[],
): FormEntity {
  const byId = new Map(questions.map((q) => [q.id_question, q]))
  const seen = new Set<number>()

  const pages = entity.pages.map((page) => {
    // Pages hors « form » (scheduling, payment…) : mettre à jour si présent,
    // ne jamais retirer un champ juste parce que le sync ne concerne que le formulaire.
    if (page.type !== 'form') {
      const nextQuestions = page.questions.map((q) => {
        const updated = byId.get(q.id_question)
        if (updated) {
          seen.add(q.id_question)
          return updated
        }
        return q
      })
      const allowedIds = new Set(nextQuestions.map((q) => q.id_question))
      const canvasOrder = page.canvasOrder
        ? page.canvasOrder.filter(
            (item) => item.kind !== 'field' || allowedIds.has(item.id),
          )
        : page.canvasOrder
      return { ...page, questions: nextQuestions, canvasOrder }
    }

    const nextQuestions = page.questions
      .map((q) => {
        const updated = byId.get(q.id_question)
        if (!updated) return null
        seen.add(q.id_question)
        return updated
      })
      .filter((q): q is FormQuestion => q != null)

    const canvasOrder = page.canvasOrder
      ? page.canvasOrder.filter(
          (item) => item.kind !== 'field' || byId.has(item.id),
        )
      : page.canvasOrder

    return { ...page, questions: nextQuestions, canvasOrder }
  })

  const knownIds = questions.map((q) => q.id_question)
  const pagesWithReview = pages.map((page) => {
    if (page.type !== 'review' || page.reviewConfig?.visibleFieldIds == null) return page
    const nextIds = page.reviewConfig.visibleFieldIds.filter((id) => knownIds.includes(id))
    if (nextIds.length === page.reviewConfig.visibleFieldIds.length) return page
    return {
      ...page,
      reviewConfig: { ...page.reviewConfig, visibleFieldIds: nextIds },
    }
  })

  const orphans = questions.filter((q) => !seen.has(q.id_question))
  if (orphans.length === 0) {
    return { ...entity, pages: pagesWithReview }
  }

  let applied = false
  const withOrphans = pagesWithReview.map((page) => {
    if (page.type !== 'form' || applied) return page
    applied = true
    return { ...page, questions: [...page.questions, ...orphans] }
  })
  return { ...entity, pages: withOrphans }
}

/** Place les questions sur la page active (form) en préservant les autres pages. */
export function assignQuestionToPage(
  entity: FormEntity,
  pageId: string,
  question: FormQuestion,
): FormEntity {
  const assigned: FormEntity = {
    ...entity,
    pages: entity.pages.map((page) => {
      if (page.id !== pageId) {
        return {
          ...page,
          questions: page.questions.filter((q) => q.id_question !== question.id_question),
          canvasOrder: page.canvasOrder?.filter(
            (item) => !(item.kind === 'field' && item.id === question.id_question),
          ),
        }
      }
      const without = page.questions.filter((q) => q.id_question !== question.id_question)
      const nextQuestions = [...without, question]
      const withoutField = (page.canvasOrder ?? []).filter(
        (item) => !(item.kind === 'field' && item.id === question.id_question),
      )
      const canvasOrder =
        page.canvasOrder != null
          ? [...withoutField, { kind: 'field' as const, id: question.id_question }]
          : page.canvasOrder
      return { ...page, questions: nextQuestions, canvasOrder }
    }),
  }
  return {
    ...assigned,
    pages: assigned.pages.map((page) => {
      if (page.type !== 'review' || page.reviewConfig?.visibleFieldIds == null) return page
      if (page.reviewConfig.visibleFieldIds.includes(question.id_question)) return page
      return {
        ...page,
        reviewConfig: {
          ...page.reviewConfig,
          visibleFieldIds: [...page.reviewConfig.visibleFieldIds, question.id_question],
        },
      }
    }),
  }
}
