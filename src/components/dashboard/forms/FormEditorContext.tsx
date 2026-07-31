import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { toUserFacingErrorMessage } from '../../../api/client'
import {
  createForm,
  createFormField,
  deleteForm as deleteFormRequest,
  deleteFormField,
  getForm,
  reorderFormFields,
  updateForm,
  updateFormField,
} from '../../../api/formApi'
import { syncFormQuestions } from '../../../forms/formFieldSync'
import {
  apiDetailToEntity,
  applyQuestionsToEntity,
  assignQuestionToPage,
  collectFormQuestions,
  fieldToQuestion,
  pagesToApi,
  questionToCreateFieldPayload,
  statusFromPublished,
  syncCoverTitleWithFormTitle,
} from '../../../forms/formMapper'
import type {
  CreateFormFieldPayload,
  FormStatus,
  UpdateFormFieldPayload,
} from '../../../forms/types'
import type { Calculation, LogicRule } from '../../builder/logic/types'
import {
  buildCopiedPageData,
  cloneQuestionsForPaste,
  createUniquePageId,
  parseCopiedPageData,
  type CopiedPageData,
} from '../../builder/pages/pageClipboard'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import {
  createBlankForm,
  type FormEntity,
  type FormPage,
  type FormPageType,
  type FormQuestion,
  type FormThemeId,
} from './formData'

export type CreateFormOnApiOptions = {
  title?: string
  themeId?: FormThemeId
  backgroundImage?: string | null
  prompt_ia?: string | null
  id_agent?: number | null
  description?: string | null
  questions?: FormQuestion[]
  pages?: FormPage[]
}

type FormEditorContextValue = {
  form: FormEntity
  /** Questions centrales (page type=form) — source unique pour toutes les vues. */
  questions: FormQuestion[]
  activePageId: string
  setActivePageId: (id: string) => void
  isLoading: boolean
  isSaving: boolean
  error: string | null
  clearError: () => void
  renameForm: (title: string) => Promise<void>
  setFormTitle: (title: string) => void
  setTheme: (themeId: FormThemeId) => void
  updatePage: (pageId: string, patch: Partial<FormPage>) => void
  addPage: (type: FormPageType, options?: { title?: string }) => void
  publishForm: () => Promise<void>
  unpublishForm: () => Promise<void>
  archiveForm: () => Promise<void>
  unarchiveForm: () => Promise<void>
  updateDescription: (description: string | null) => Promise<void>
  setFormStatus: (status: FormStatus) => Promise<void>
  deleteCurrentForm: () => Promise<void>
  initBlankForm: (themeId: FormThemeId, backgroundImage?: string | null) => FormEntity
  loadForm: (form: FormEntity) => void
  createFormOnApi: (options?: CreateFormOnApiOptions) => Promise<FormEntity>
  fetchFormById: (formId: number, options?: { resetPage?: boolean }) => Promise<FormEntity>
  ensureFormLoaded: (
    formId: number,
    options?: { force?: boolean },
  ) => Promise<FormEntity>
  saveQuestions: (questions: FormQuestion[]) => Promise<FormEntity>
  addField: (payload: CreateFormFieldPayload) => Promise<FormQuestion>
  updateField: (fieldId: number, payload: UpdateFormFieldPayload) => Promise<FormQuestion>
  deleteField: (fieldId: number) => Promise<void>
  moveField: (fieldId: number, direction: 'up' | 'down') => Promise<void>
  /** Persiste logicRules + calculations (+ pages) dans le FormDocument et via PATCH API. */
  setLogicDocument: (payload: {
    logicRules: LogicRule[]
    calculations: Calculation[]
  }) => Promise<void>
  persistPages: () => Promise<void>
  reorderPages: (fromIndex: number, toIndex: number) => Promise<void>
  setPageAsFirst: (pageId: string) => Promise<void>
  renamePage: (pageId: string, title: string) => Promise<void>
  duplicatePage: (pageId: string) => Promise<void>
  deletePage: (pageId: string) => Promise<void>
  addCatalogElement: (payload: CreateFormFieldPayload, pageId?: string) => Promise<FormQuestion>
  /** Snapshot page pour Cmd+V / Ctrl+V. */
  copiedPageData: CopiedPageData | null
  copyPage: (pageId: string) => Promise<void>
  pastePage: (afterPageId?: string) => Promise<FormPage | null>
  pageClipboardToast: string | null
  clearPageClipboardToast: () => void
}

const FormEditorContext = createContext<FormEditorContextValue | null>(null)

function requireWorkspaceId(activeWorkspaceId: number | null): number {
  if (activeWorkspaceId == null) {
    throw new Error('Aucun espace de travail actif.')
  }
  return activeWorkspaceId
}

export function FormEditorProvider({ children }: { children: ReactNode }) {
  const { activeWorkspaceId } = useWorkspace()
  const [form, setForm] = useState<FormEntity>(() => createBlankForm('dark'))
  const [activePageId, setActivePageId] = useState(() => form.pages[0]?.id ?? 'cover')
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedPageData, setCopiedPageData] = useState<CopiedPageData | null>(null)
  const [pageClipboardToast, setPageClipboardToast] = useState<string | null>(null)
  const formRef = useRef(form)
  formRef.current = form
  const copiedPageDataRef = useRef<CopiedPageData | null>(null)
  copiedPageDataRef.current = copiedPageData
  const loadedFormIdRef = useRef<number | null>(null)
  const activePageIdRef = useRef(activePageId)
  activePageIdRef.current = activePageId
  const toastTimerRef = useRef<number | null>(null)

  const clearError = useCallback(() => setError(null), [])

  const clearPageClipboardToast = useCallback(() => {
    setPageClipboardToast(null)
    if (toastTimerRef.current != null) {
      window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
  }, [])

  const showPageClipboardToast = useCallback((message: string) => {
    setPageClipboardToast(message)
    if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setPageClipboardToast(null)
      toastTimerRef.current = null
    }, 2400)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current != null) {
        window.clearTimeout(toastTimerRef.current)
        toastTimerRef.current = null
      }
    }
  }, [])

  const applyQuestions = useCallback((questions: FormQuestion[]) => {
    const next = applyQuestionsToEntity(formRef.current, questions)
    setForm(next)
    formRef.current = next
    return next
  }, [])

  const loadForm = useCallback((next: FormEntity) => {
    setForm(next)
    formRef.current = next
    loadedFormIdRef.current = next.id_form
    setActivePageId(next.pages[0]?.id ?? 'cover')
  }, [])

  const initBlankForm = useCallback((themeId: FormThemeId, backgroundImage: string | null = null) => {
    const next = createBlankForm(themeId, backgroundImage)
    setForm(next)
    formRef.current = next
    loadedFormIdRef.current = null
    setActivePageId(next.pages[0]?.id ?? 'cover')
    return next
  }, [])

  const createFormOnApi = useCallback(
    async (options: CreateFormOnApiOptions = {}) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      setIsSaving(true)
      setError(null)
      try {
        const themeId = options.themeId ?? 'dark'
        const blank = createBlankForm(themeId, options.backgroundImage ?? null)
        const title = (options.title ?? blank.title).trim() || 'Mon formulaire'
        const pages = options.pages ?? blank.pages
        const draft: FormEntity = {
          ...blank,
          title,
          prompt_ia: options.prompt_ia ?? blank.prompt_ia,
          id_agent: options.id_agent ?? blank.id_agent,
          pages,
        }
        const questions = options.questions ?? collectFormQuestions(draft)
        const cover = pages.find((page) => page.type === 'cover')
        const description =
          options.description ??
          (cover?.description && cover.description !== 'Description (optionnel)'
            ? cover.description
            : null)

        const detail = await createForm(workspaceId, {
          title,
          description,
          status: 'DRAFT',
          fields: questions.map((question, index) =>
            questionToCreateFieldPayload(question, index),
          ),
        })

        const entity = apiDetailToEntity(detail, {
          themeId,
          backgroundImage: options.backgroundImage ?? null,
          prompt_ia: options.prompt_ia ?? null,
          id_agent: options.id_agent ?? null,
        })

        if (options.pages) {
          const withServerQuestions = applyQuestionsToEntity(
            {
              ...draft,
              id_form: detail.id,
              create_date: detail.createdAt,
              share_link: entity.share_link,
              status: detail.status,
              published: entity.published,
              logicRules: entity.logicRules,
              calculations: entity.calculations,
            },
            collectFormQuestions(entity),
          )
          const synced = syncCoverTitleWithFormTitle(withServerQuestions, detail.title)
          setForm(synced)
          formRef.current = synced
          loadedFormIdRef.current = synced.id_form
          setActivePageId(synced.pages[0]?.id ?? 'cover')
          return synced
        }

        setForm(entity)
        formRef.current = entity
        loadedFormIdRef.current = entity.id_form
        setActivePageId(entity.pages[0]?.id ?? 'cover')
        return entity
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId],
  )

  const fetchFormById = useCallback(
    async (formId: number, options?: { resetPage?: boolean }) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const switchingForm = formRef.current.id_form !== formId
      const resetPage = options?.resetPage ?? switchingForm
      setIsLoading(true)
      setError(null)
      try {
        const current = formRef.current
        const detail = await getForm(workspaceId, formId)
        const entity = apiDetailToEntity(detail, {
          themeId: current.id_form === formId ? current.themeId : 'dark',
          backgroundImage: current.id_form === formId ? current.backgroundImage : null,
          prompt_ia: current.id_form === formId ? current.prompt_ia : null,
          id_agent: current.id_form === formId ? current.id_agent : null,
        })
        setForm(entity)
        formRef.current = entity
        loadedFormIdRef.current = formId
        if (resetPage) {
          setActivePageId(
            entity.pages.find((page) => page.type === 'form')?.id ??
              entity.pages[0]?.id ??
              'cover',
          )
        } else {
          const stillExists = entity.pages.some((page) => page.id === activePageIdRef.current)
          if (!stillExists) {
            setActivePageId(
              entity.pages.find((page) => page.type === 'form')?.id ??
                entity.pages[0]?.id ??
                'cover',
            )
          }
        }
        return entity
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [activeWorkspaceId],
  )

  const ensureFormLoaded = useCallback(
    async (formId: number, options?: { force?: boolean }) => {
      if (
        !options?.force &&
        formRef.current.id_form === formId &&
        loadedFormIdRef.current === formId
      ) {
        return formRef.current
      }
      return fetchFormById(formId, { resetPage: formRef.current.id_form !== formId })
    },
    [fetchFormById],
  )

  const renameForm = useCallback(
    async (title: string) => {
      const trimmed = title.trim()
      if (!trimmed) {
        return
      }
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const previous = formRef.current
      const next = syncCoverTitleWithFormTitle(previous, trimmed)
      setForm(next)
      formRef.current = next
      setIsSaving(true)
      setError(null)
      try {
        await updateForm(workspaceId, previous.id_form, { title: trimmed })
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId],
  )

  const setFormTitle = useCallback((title: string) => {
    setForm((current) => {
      const next = syncCoverTitleWithFormTitle(current, title)
      formRef.current = next
      return next
    })
  }, [])

  const setTheme = useCallback((themeId: FormThemeId) => {
    setForm((current) => {
      const next = { ...current, themeId }
      formRef.current = next
      return next
    })
  }, [])

  const updatePage = useCallback((pageId: string, patch: Partial<FormPage>) => {
    setForm((current) => {
      const next = {
        ...current,
        pages: current.pages.map((page) => (page.id === pageId ? { ...page, ...patch } : page)),
      }
      formRef.current = next
      return next
    })
  }, [])

  const addPage = useCallback((type: FormPageType, options?: { title?: string }) => {
    const id = `${type}-${Date.now()}`
    const labels: Record<FormPageType, string> = {
      form: 'Page',
      cover: 'page de couverture',
      ending: 'Fin',
      review: 'Révision',
      payment: 'Paiement',
      login: 'Connexion',
      scheduling: 'Planification',
    }

    const newPage: FormPage = {
      id,
      type,
      title: options?.title?.trim() || labels[type],
      description: type === 'ending' ? 'Merci pour votre réponse.' : type === 'cover' ? '' : '',
      questions: [],
      ...(type === 'cover'
        ? {
            buttonText: 'Start',
            customCoverLayout: 'centered' as const,
            imageAboveTitle: null,
            coverMediaUrl: null,
          }
        : {}),
    }

    setForm((current) => {
      const pages = [...current.pages]
      const endingIndex = pages.findIndex((page) => page.type === 'ending')
      if (endingIndex >= 0) {
        pages.splice(endingIndex, 0, newPage)
      } else {
        pages.push(newPage)
      }
      const next = { ...current, pages }
      formRef.current = next
      return next
    })
    setActivePageId(id)
    void (async () => {
      try {
        const workspaceId = requireWorkspaceId(activeWorkspaceId)
        await updateForm(workspaceId, formRef.current.id_form, {
          pages: pagesToApi(formRef.current.pages),
        })
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
      }
    })()
  }, [activeWorkspaceId])

  const setFormStatus = useCallback(
    async (status: FormStatus) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const previous = formRef.current
      const next = {
        ...previous,
        status,
        published: status === 'PUBLISHED',
      }
      setForm(next)
      formRef.current = next
      setIsSaving(true)
      setError(null)
      try {
        await updateForm(workspaceId, previous.id_form, {
          status,
          title: previous.title,
        })
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId],
  )

  const publishForm = useCallback(async () => {
    await setFormStatus(statusFromPublished(true))
  }, [setFormStatus])

  const unpublishForm = useCallback(async () => {
    await setFormStatus('DRAFT')
  }, [setFormStatus])

  const archiveForm = useCallback(async () => {
    await setFormStatus('ARCHIVED')
  }, [setFormStatus])

  const unarchiveForm = useCallback(async () => {
    await setFormStatus('DRAFT')
  }, [setFormStatus])

  const updateDescription = useCallback(
    async (description: string | null) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const previous = formRef.current
      const normalized =
        description == null || description.trim() === '' ? null : description.trim()
      const coverId = previous.pages.find((page) => page.type === 'cover')?.id
      const next = {
        ...previous,
        pages: previous.pages.map((page) =>
          page.id === coverId ? { ...page, description: normalized ?? '' } : page,
        ),
      }
      setForm(next)
      formRef.current = next
      setIsSaving(true)
      setError(null)
      try {
        await updateForm(workspaceId, previous.id_form, { description: normalized })
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId],
  )

  const deleteCurrentForm = useCallback(async () => {
    const workspaceId = requireWorkspaceId(activeWorkspaceId)
    const current = formRef.current
    setIsSaving(true)
    setError(null)
    try {
      await deleteFormRequest(workspaceId, current.id_form)
      loadedFormIdRef.current = null
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [activeWorkspaceId])

  const saveQuestions = useCallback(
    async (questions: FormQuestion[]) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const current = formRef.current
      setIsSaving(true)
      setError(null)
      try {
        const synced = await syncFormQuestions(workspaceId, current.id_form, questions)
        return applyQuestions(synced)
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId, applyQuestions],
  )

  const addField = useCallback(
    async (payload: CreateFormFieldPayload) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const current = formRef.current
      const displayOrder =
        payload.displayOrder ?? collectFormQuestions(current).length
      setIsSaving(true)
      setError(null)
      try {
        const needsOptions =
          payload.fieldType === 'SINGLE_CHOICE' ||
          payload.fieldType === 'MULTIPLE_CHOICE' ||
          payload.fieldType === 'CHECKBOX'
        const created = await createFormField(workspaceId, current.id_form, {
          ...payload,
          displayOrder,
          options:
            needsOptions && (!payload.options || payload.options.length === 0)
              ? ['Option 1', 'Option 2']
              : payload.options,
        })
        const question = fieldToQuestion(created)
        const targetPageId =
          activePageIdRef.current &&
          formRef.current.pages.some((p) => p.id === activePageIdRef.current)
            ? activePageIdRef.current
            : formRef.current.pages.find((p) => p.type === 'form')?.id
        if (targetPageId) {
          const next = assignQuestionToPage(formRef.current, targetPageId, question)
          setForm(next)
          formRef.current = next
          try {
            await updateForm(workspaceId, current.id_form, {
              pages: pagesToApi(next.pages),
            })
          } catch {
            // Field already created; pages sync can retry later.
          }
        } else {
          const nextQuestions = [...collectFormQuestions(formRef.current), question].map(
            (item, index) => ({ ...item, ordre: index + 1 }),
          )
          applyQuestions(nextQuestions)
        }
        return question
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId, applyQuestions],
  )

  const addCatalogElement = useCallback(
    async (payload: CreateFormFieldPayload, pageId?: string) => {
      const created = await addField(payload)
      if (pageId && pageId !== activePageIdRef.current) {
        const workspaceId = requireWorkspaceId(activeWorkspaceId)
        const next = assignQuestionToPage(formRef.current, pageId, created)
        setForm(next)
        formRef.current = next
        setActivePageId(pageId)
        await updateForm(workspaceId, formRef.current.id_form, {
          pages: pagesToApi(next.pages),
        })
      }
      return created
    },
    [activeWorkspaceId, addField],
  )

  const updateField = useCallback(
    async (fieldId: number, payload: UpdateFormFieldPayload) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const current = formRef.current
      setIsSaving(true)
      setError(null)
      try {
        const updated = await updateFormField(workspaceId, current.id_form, fieldId, payload)
        const question = fieldToQuestion(updated)
        const nextQuestions = collectFormQuestions(formRef.current).map((item) =>
          item.id_question === fieldId ? question : item,
        )
        applyQuestions(nextQuestions)
        return question
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId, applyQuestions],
  )

  const deleteField = useCallback(
    async (fieldId: number) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const current = formRef.current
      setIsSaving(true)
      setError(null)
      try {
        await deleteFormField(workspaceId, current.id_form, fieldId)
        const nextQuestions = collectFormQuestions(formRef.current)
          .filter((item) => item.id_question !== fieldId)
          .map((item, index) => ({ ...item, ordre: index + 1 }))
        applyQuestions(nextQuestions)
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId, applyQuestions],
  )

  const moveField = useCallback(
    async (fieldId: number, direction: 'up' | 'down') => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const current = formRef.current
      const questions = collectFormQuestions(current)
      const index = questions.findIndex((item) => item.id_question === fieldId)
      if (index < 0) {
        return
      }
      const target = direction === 'up' ? index - 1 : index + 1
      if (target < 0 || target >= questions.length) {
        return
      }
      const reordered = [...questions]
      const [item] = reordered.splice(index, 1)
      reordered.splice(target, 0, item)
      const withOrder = reordered.map((q, i) => ({ ...q, ordre: i + 1 }))
      applyQuestions(withOrder)
      setIsSaving(true)
      setError(null)
      try {
        const synced = await reorderFormFields(workspaceId, current.id_form, {
          fieldIds: withOrder.map((q) => q.id_question),
        })
        applyQuestions(synced.map(fieldToQuestion))
      } catch (err) {
        applyQuestions(questions)
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId, applyQuestions],
  )

  const setLogicDocument = useCallback(
    async (payload: { logicRules: LogicRule[]; calculations: Calculation[] }) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const previous = formRef.current
      const next: FormEntity = {
        ...previous,
        logicRules: payload.logicRules,
        calculations: payload.calculations,
      }
      setForm(next)
      formRef.current = next
      setIsSaving(true)
      setError(null)
      try {
        await updateForm(workspaceId, previous.id_form, {
          logicRules: payload.logicRules,
          calculations: payload.calculations,
          pages: pagesToApi(next.pages),
        })
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId],
  )

  const persistPages = useCallback(async () => {
    const workspaceId = requireWorkspaceId(activeWorkspaceId)
    const current = formRef.current
    setIsSaving(true)
    setError(null)
    try {
      await updateForm(workspaceId, current.id_form, {
        pages: pagesToApi(current.pages),
        logicRules: current.logicRules,
        calculations: current.calculations,
      })
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [activeWorkspaceId])

  const reorderPages = useCallback(
    async (fromIndex: number, toIndex: number) => {
      const previous = formRef.current
      const pages = [...previous.pages]
      const [moved] = pages.splice(fromIndex, 1)
      pages.splice(toIndex, 0, moved)
      const next = { ...previous, pages }
      setForm(next)
      formRef.current = next
      try {
        await persistPages()
      } catch {
        setForm(previous)
        formRef.current = previous
      }
    },
    [persistPages],
  )

  const setPageAsFirst = useCallback(
    async (pageId: string) => {
      const previous = formRef.current
      const pages = [...previous.pages]
      const index = pages.findIndex((page) => page.id === pageId)
      if (index <= 0) return
      const [moved] = pages.splice(index, 1)
      pages.unshift(moved)
      const next = { ...previous, pages }
      setForm(next)
      formRef.current = next
      setActivePageId(pageId)
      try {
        await persistPages()
      } catch {
        setForm(previous)
        formRef.current = previous
      }
    },
    [persistPages],
  )

  const renamePage = useCallback(
    async (pageId: string, title: string) => {
      updatePage(pageId, { title })
      try {
        await persistPages()
      } catch {
        // local title already applied
      }
    },
    [persistPages, updatePage],
  )

  const duplicatePage = useCallback(
    async (pageId: string) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const previous = formRef.current
      const source = previous.pages.find((page) => page.id === pageId)
      if (!source) return

      const clonedQuestions: FormQuestion[] = []
      for (const question of source.questions) {
        const created = await createFormField(workspaceId, previous.id_form, {
          ...questionToCreateFieldPayload(question),
          label: `${question.texte_question} (copie)`,
        })
        clonedQuestions.push(fieldToQuestion(created))
      }

      const newPage: FormPage = {
        ...source,
        id: createUniquePageId(source.type),
        title: `${source.title} (copie)`,
        questions: clonedQuestions,
      }
      const pages = [...previous.pages]
      const index = pages.findIndex((page) => page.id === pageId)
      pages.splice(index + 1, 0, newPage)
      const next = { ...previous, pages }
      setForm(next)
      formRef.current = next
      setActivePageId(newPage.id)
      try {
        await persistPages()
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
      }
    },
    [activeWorkspaceId, persistPages],
  )

  const copyPage = useCallback(
    async (pageId: string) => {
      const source = formRef.current.pages.find((page) => page.id === pageId)
      if (!source) return
      const payload = buildCopiedPageData(source)
      setCopiedPageData(payload)
      copiedPageDataRef.current = payload
      try {
        await navigator.clipboard.writeText(JSON.stringify(payload))
      } catch {
        // Ref mémoire suffit si le clipboard système est bloqué.
      }
      showPageClipboardToast('Page copiée dans le presse-papier')
    },
    [showPageClipboardToast],
  )

  const pastePage = useCallback(
    async (afterPageId?: string) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      let snapshot = copiedPageDataRef.current

      if (!snapshot) {
        try {
          const raw = await navigator.clipboard.readText()
          snapshot = parseCopiedPageData(raw)
          if (snapshot) {
            setCopiedPageData(snapshot)
            copiedPageDataRef.current = snapshot
          }
        } catch {
          // ignore clipboard read errors
        }
      }
      if (!snapshot) return null

      const previous = formRef.current
      const source = snapshot.page
      const questionsTemplate = cloneQuestionsForPaste(source.questions)

      setIsSaving(true)
      setError(null)
      try {
        const clonedQuestions: FormQuestion[] = []
        for (const question of questionsTemplate) {
          const created = await createFormField(workspaceId, previous.id_form, {
            ...questionToCreateFieldPayload(question),
            // Nouveaux IDs serveur — ne pas réutiliser id_question source.
            label: question.texte_question,
          })
          clonedQuestions.push(fieldToQuestion(created))
        }

        const newPage: FormPage = {
          id: createUniquePageId(source.type),
          type: source.type,
          title: `${source.title || source.type} (copie)`,
          description: source.description,
          questions: clonedQuestions,
        }

        const anchorId = afterPageId ?? activePageIdRef.current
        const pages = [...previous.pages]
        const index = pages.findIndex((page) => page.id === anchorId)
        const insertAt = index >= 0 ? index + 1 : pages.length
        pages.splice(insertAt, 0, newPage)

        const next = { ...previous, pages }
        setForm(next)
        formRef.current = next
        setActivePageId(newPage.id)

        await updateForm(workspaceId, previous.id_form, {
          pages: pagesToApi(next.pages),
          logicRules: next.logicRules,
          calculations: next.calculations,
        })
        showPageClipboardToast('Page collée')
        return newPage
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [activeWorkspaceId, showPageClipboardToast],
  )

  const deletePage = useCallback(
    async (pageId: string) => {
      const workspaceId = requireWorkspaceId(activeWorkspaceId)
      const previous = formRef.current
      if (previous.pages.length <= 1) return
      const target = previous.pages.find((page) => page.id === pageId)
      if (!target) return

      for (const question of target.questions) {
        try {
          await deleteFormField(workspaceId, previous.id_form, question.id_question)
        } catch {
          // continue deleting remaining fields
        }
      }

      const pages = previous.pages.filter((page) => page.id !== pageId)
      const next = { ...previous, pages }
      setForm(next)
      formRef.current = next
      if (activePageIdRef.current === pageId) {
        setActivePageId(pages[0]?.id ?? '')
      }
      try {
        await persistPages()
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
      }
    },
    [activeWorkspaceId, persistPages],
  )

  const questions = useMemo(() => collectFormQuestions(form), [form])

  const value = useMemo(
    () => ({
      form,
      questions,
      activePageId,
      setActivePageId,
      isLoading,
      isSaving,
      error,
      clearError,
      renameForm,
      setFormTitle,
      setTheme,
      updatePage,
      addPage,
      publishForm,
      unpublishForm,
      archiveForm,
      unarchiveForm,
      updateDescription,
      setFormStatus,
      deleteCurrentForm,
      initBlankForm,
      loadForm,
      createFormOnApi,
      fetchFormById,
      ensureFormLoaded,
      saveQuestions,
      addField,
      updateField,
      deleteField,
      moveField,
      setLogicDocument,
      persistPages,
      reorderPages,
      setPageAsFirst,
      renamePage,
      duplicatePage,
      deletePage,
      addCatalogElement,
      copiedPageData,
      copyPage,
      pastePage,
      pageClipboardToast,
      clearPageClipboardToast,
    }),
    [
      form,
      questions,
      activePageId,
      isLoading,
      isSaving,
      error,
      clearError,
      renameForm,
      setFormTitle,
      setTheme,
      updatePage,
      addPage,
      publishForm,
      unpublishForm,
      archiveForm,
      unarchiveForm,
      updateDescription,
      setFormStatus,
      deleteCurrentForm,
      initBlankForm,
      loadForm,
      createFormOnApi,
      fetchFormById,
      ensureFormLoaded,
      saveQuestions,
      addField,
      updateField,
      deleteField,
      moveField,
      setLogicDocument,
      persistPages,
      reorderPages,
      setPageAsFirst,
      renamePage,
      duplicatePage,
      deletePage,
      addCatalogElement,
      copiedPageData,
      copyPage,
      pastePage,
      pageClipboardToast,
      clearPageClipboardToast,
    ],
  )

  return <FormEditorContext.Provider value={value}>{children}</FormEditorContext.Provider>
}

export function useFormEditor() {
  const context = useContext(FormEditorContext)
  if (!context) {
    throw new Error('useFormEditor must be used within FormEditorProvider')
  }
  return context
}
