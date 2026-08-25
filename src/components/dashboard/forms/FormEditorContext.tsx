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
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { ApiError } from '../../../auth/types'
import {
  createForm,
  createFormField,
  deleteForm as deleteFormRequest,
  deleteFormField,
  getForm,
  publishForm as publishFormRequest,
  reorderFormFields,
  updateForm,
  updateFormField,
} from '../../../api/formApi'
import { syncFormQuestions } from '../../../forms/formFieldSync'
import { sanitizeFieldCaption } from '../../builder/fields/captionSanitize'
import {
  apiDetailToEntity,
  applyQuestionsToEntity,
  assignQuestionToPage,
  collectFormQuestions,
  fieldToQuestion,
  pagesToApi,
  questionToCreateFieldPayload,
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
import { createEndingBlock } from '../../builder/ending/endingTypes'
import { DEFAULT_LOGIN_CONFIG } from '../../builder/login/loginTypes'
import { defaultPaymentConfig } from '../../builder/payment'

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
  /** Image de fond (thème IA Unsplash) — état éditeur. */
  setBackgroundImage: (backgroundImage: string | null) => void
  updatePage: (pageId: string, patch: Partial<FormPage>) => void
  setProgressBar: (progressBar: FormEntity['progressBar']) => void
  addPage: (
    type: FormPageType,
    options?: {
      title?: string
      description?: string
      paymentConfig?: import('../../builder/payment/paymentTypes').PaymentConfig
    },
  ) => string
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
  /** Réordonne un champ à un index cible (0-based). */
  moveFieldToIndex: (fieldId: number, toIndex: number) => Promise<void>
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
  /** Workspace du formulaire (query `workspaceId` pour l’admin, sinon l’espace actif). */
  formWorkspaceId: number | null
}

const FormEditorContext = createContext<FormEditorContextValue | null>(null)

function requireWorkspaceId(activeWorkspaceId: number | null): number {
  if (activeWorkspaceId == null) {
    throw new Error('Aucun espace de travail actif.')
  }
  return activeWorkspaceId
}

export function FormEditorProvider({ children }: { children: ReactNode }) {
  const { activeWorkspaceId, workspaces, switchWorkspace } = useWorkspace()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const queryWorkspaceId = Number(searchParams.get('workspaceId'))
  const formWorkspaceId =
    Number.isFinite(queryWorkspaceId) && queryWorkspaceId > 0
      ? queryWorkspaceId
      : activeWorkspaceId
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

  const markLocalUnpublished = useCallback(() => {
    const current = formRef.current
    if (current.hasUnpublishedChanges) return
    const next = { ...current, hasUnpublishedChanges: true }
    setForm(next)
    formRef.current = next
  }, [])

  /** Aligne le flag local sur la réponse API (updateForm / publish). */
  const syncUnpublishedFromDetail = useCallback((detail: { hasUnpublishedChanges?: boolean }) => {
    if (detail.hasUnpublishedChanges == null) {
      markLocalUnpublished()
      return
    }
    const current = formRef.current
    if (current.hasUnpublishedChanges === detail.hasUnpublishedChanges) return
    const next = { ...current, hasUnpublishedChanges: detail.hasUnpublishedChanges }
    setForm(next)
    formRef.current = next
  }, [markLocalUnpublished])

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
          themeId,
          fields: questions.map((question, index) =>
            questionToCreateFieldPayload(question, index),
          ),
        })

        const entity = apiDetailToEntity(detail, {
          themeId: (detail.themeId as FormThemeId | null | undefined) ?? themeId,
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
      let workspaceId = requireWorkspaceId(formWorkspaceId)
      const switchingForm = formRef.current.id_form !== formId
      const resetPage = options?.resetPage ?? switchingForm
      const hasExplicitWorkspace =
        Number.isFinite(queryWorkspaceId) && queryWorkspaceId > 0
      setIsLoading(true)
      setError(null)
      try {
        const current = formRef.current
        let detail
        try {
          detail = await getForm(workspaceId, formId)
        } catch (err) {
          const is404 = err instanceof ApiError && err.status === 404
          if (!is404 || hasExplicitWorkspace) {
            throw err
          }
          let resolved: Awaited<ReturnType<typeof getForm>> | null = null
          for (const workspace of workspaces) {
            if (workspace.id === workspaceId) continue
            try {
              resolved = await getForm(workspace.id, formId)
              workspaceId = workspace.id
              await switchWorkspace(workspace.id)
              break
            } catch {
              // Essayer le workspace suivant.
            }
          }
          if (!resolved) {
            throw err
          }
          detail = resolved
        }
        let storedBg: string | null = null
        try {
          storedBg = sessionStorage.getItem(`agenticforms.formBg.${formId}`)
        } catch {
          storedBg = null
        }
        const entity = apiDetailToEntity(detail, {
          themeId:
            (detail.themeId as FormThemeId | null | undefined) ??
            (current.id_form === formId ? current.themeId : 'dark'),
          backgroundImage:
            current.id_form === formId
              ? current.backgroundImage
              : storedBg,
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
        if (!hasExplicitWorkspace && workspaceId) {
          const nextParams = new URLSearchParams(searchParams)
          nextParams.set('workspaceId', String(workspaceId))
          const search = nextParams.toString()
          navigate(`${location.pathname}${search ? `?${search}` : ''}${location.hash}`, {
            replace: true,
          })
        }
        return entity
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [
      formWorkspaceId,
      location.hash,
      location.pathname,
      navigate,
      queryWorkspaceId,
      searchParams,
      switchWorkspace,
      workspaces,
    ],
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
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const previous = formRef.current
      markLocalUnpublished()
      const next = syncCoverTitleWithFormTitle(formRef.current, trimmed)
      setForm(next)
      formRef.current = next
      setIsSaving(true)
      setError(null)
      try {
        const detail = await updateForm(workspaceId, previous.id_form, { title: trimmed })
        syncUnpublishedFromDetail(detail)
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, markLocalUnpublished, syncUnpublishedFromDetail],
  )

  const setFormTitle = useCallback((title: string) => {
    markLocalUnpublished()
    setForm((current) => {
      const next = syncCoverTitleWithFormTitle(current, title)
      formRef.current = next
      return next
    })
  }, [markLocalUnpublished])

  const setTheme = useCallback(
    (themeId: FormThemeId) => {
      const workspaceId = formWorkspaceId
      const previous = formRef.current
      markLocalUnpublished()
      const next = { ...formRef.current, themeId }
      setForm(next)
      formRef.current = next

      if (workspaceId == null || previous.id_form <= 0) {
        return
      }

      void (async () => {
        setIsSaving(true)
        setError(null)
        try {
          const detail = await updateForm(workspaceId, previous.id_form, { themeId })
          syncUnpublishedFromDetail(detail)
        } catch (err) {
          setForm(previous)
          formRef.current = previous
          setError(toUserFacingErrorMessage(err))
        } finally {
          setIsSaving(false)
        }
      })()
    },
    [formWorkspaceId, markLocalUnpublished, syncUnpublishedFromDetail],
  )

  const setBackgroundImage = useCallback((backgroundImage: string | null) => {
    // Image de fond éditeur (session) — n’entre pas dans le snapshot public.
    setForm((current) => {
      const next = {
        ...current,
        backgroundImage,
        prompt_ia: backgroundImage
          ? 'Thème généré à partir d’une image (Agent IA)'
          : current.prompt_ia,
      }
      formRef.current = next
      try {
        if (current.id_form > 0) {
          const key = `agenticforms.formBg.${current.id_form}`
          if (backgroundImage) sessionStorage.setItem(key, backgroundImage)
          else sessionStorage.removeItem(key)
        }
      } catch {
        // private mode / quota
      }
      return next
    })
  }, [])

  const updatePage = useCallback((pageId: string, patch: Partial<FormPage>) => {
    markLocalUnpublished()
    setForm((current) => {
      const next = {
        ...current,
        pages: current.pages.map((page) => (page.id === pageId ? { ...page, ...patch } : page)),
      }
      formRef.current = next
      return next
    })
  }, [markLocalUnpublished])

  const setProgressBar = useCallback((progressBar: FormEntity['progressBar']) => {
    markLocalUnpublished()
    setForm((current) => {
      const next = { ...current, progressBar }
      formRef.current = next
      return next
    })
  }, [markLocalUnpublished])

  const addPage = useCallback((
    type: FormPageType,
    options?: {
      title?: string
      description?: string
      paymentConfig?: import('../../builder/payment/paymentTypes').PaymentConfig
    },
  ) => {
      const current = formRef.current
      const pages = [...current.pages]

      if (type === 'login') {
        const existing = pages.find((page) => page.type === 'login')
        if (existing) {
          activePageIdRef.current = existing.id
          setActivePageId(existing.id)
          return existing.id
        }
      }

      const id = `${type}-${Date.now()}`
      const labels: Record<FormPageType, string> = {
        form: 'Page',
        cover: 'Couverture',
      ending: 'Merci',
        review: 'Revoir',
        payment: 'Paiement',
        login: 'Connexion',
        scheduling: 'Planification',
      }

      const newPage: FormPage = {
        id,
        type,
      navLabel: options?.title?.trim() || labels[type],
      title:
        type === 'cover'
          ? ''
          : type === 'ending'
            ? 'Merci'
            : type === 'review'
              ? 'Veuillez vérifier votre soumission.'
              : options?.title?.trim() || labels[type],
      description:
        options?.description ??
        (type === 'ending'
          ? 'Merci pour votre réponse.'
          : type === 'cover'
            ? ''
            : type === 'review'
              ? 'Mettez à jour les informations si besoin.'
                : type === 'scheduling'
                ? 'provider=calendly|duration=30%20minutes|tz=Europe%2FParis'
                : ''),
        questions: [],
      ...(type === 'cover'
        ? {
            buttonText: 'Commencer',
            customCoverLayout: 'centered' as const,
            headerImage: null,
            coverLayoutMedia: null,
          }
        : {}),
      ...(type === 'ending'
        ? {
            endingConfig: { type: 'page' as const, confetti: true },
          }
        : {}),
      ...(type === 'review'
        ? {
            reviewConfig: {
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
            },
            contentBlocks: [
              createEndingBlock('heading', {
                label: 'Titre',
                text: 'Veuillez vérifier votre soumission.',
                description: 'Mettez à jour les informations si besoin.',
                alignment: 'left',
                level: 'h1',
              }),
            ],
          }
        : {}),
      ...(type === 'login'
        ? {
            loginConfig: {
              ...DEFAULT_LOGIN_CONFIG,
              title: options?.title?.trim() || DEFAULT_LOGIN_CONFIG.title,
            },
          }
        : {}),
      ...(type === 'payment' && options?.paymentConfig
        ? {
            paymentConfig: options.paymentConfig,
            title: options.paymentConfig.productName.trim() || 'Paiement',
            navLabel: options.paymentConfig.productName.trim() || labels.payment,
          }
        : type === 'payment'
          ? {
              paymentConfig: defaultPaymentConfig('one_time'),
            }
          : {}),
    }

    if (type === 'cover') {
      // Fillout : login en tête, puis covers.
      let insertAt = 0
      while (
        insertAt < pages.length &&
        (pages[insertAt]?.type === 'login' || pages[insertAt]?.type === 'cover')
      ) {
        insertAt += 1
      }
      pages.splice(insertAt, 0, newPage)
    } else if (type === 'login') {
      pages.splice(0, 0, newPage)
    } else if (type === 'ending') {
      // Fillout : les fins restent toujours en queue.
      pages.push(newPage)
    } else {
      const endingIndex = pages.findIndex((page) => page.type === 'ending')
      if (endingIndex >= 0) {
        pages.splice(endingIndex, 0, newPage)
      } else {
        pages.push(newPage)
      }
    }
    const next = { ...current, pages }
    formRef.current = next
    setForm(next)
    markLocalUnpublished()
    activePageIdRef.current = id
      setActivePageId(id)
    void (async () => {
      try {
        const workspaceId = requireWorkspaceId(formWorkspaceId)
        const detail = await updateForm(workspaceId, formRef.current.id_form, {
          pages: pagesToApi(formRef.current.pages),
        })
        syncUnpublishedFromDetail(detail)
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
      }
    })()
    return id
  }, [formWorkspaceId, markLocalUnpublished, syncUnpublishedFromDetail])

  const setFormStatus = useCallback(
    async (status: FormStatus) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const previous = formRef.current
      const next = {
        ...previous,
        status,
        published: status === 'PUBLISHED',
        hasUnpublishedChanges:
          status === 'PUBLISHED' ? previous.hasUnpublishedChanges : true,
      }
      setForm(next)
      formRef.current = next
      setIsSaving(true)
      setError(null)
      try {
        const detail = await updateForm(workspaceId, previous.id_form, {
          status,
          title: previous.title,
          themeId: previous.themeId,
        })
        const synced = {
          ...formRef.current,
          status: detail.status,
          published: detail.status === 'PUBLISHED',
          hasUnpublishedChanges: detail.hasUnpublishedChanges ?? formRef.current.hasUnpublishedChanges,
          publishedAt: detail.publishedAt ?? formRef.current.publishedAt,
        }
        setForm(synced)
        formRef.current = synced
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId],
  )

  const publishForm = useCallback(async () => {
    const workspaceId = requireWorkspaceId(formWorkspaceId)
    const previous = formRef.current
    setIsSaving(true)
    setError(null)
    try {
      const detail = await publishFormRequest(workspaceId, previous.id_form)
      const synced = {
        ...previous,
        status: detail.status,
        published: detail.status === 'PUBLISHED',
        hasUnpublishedChanges: detail.hasUnpublishedChanges ?? false,
        publishedAt: detail.publishedAt ?? new Date().toISOString(),
      }
      setForm(synced)
      formRef.current = synced
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [formWorkspaceId])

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
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const previous = formRef.current
      const normalized =
        description == null || description.trim() === '' ? null : description.trim()
      markLocalUnpublished()
      const coverId = formRef.current.pages.find((page) => page.type === 'cover')?.id
      const next = {
        ...formRef.current,
        pages: formRef.current.pages.map((page) =>
          page.id === coverId ? { ...page, description: normalized ?? '' } : page,
        ),
      }
      setForm(next)
      formRef.current = next
      setIsSaving(true)
      setError(null)
      try {
        const detail = await updateForm(workspaceId, previous.id_form, { description: normalized })
        syncUnpublishedFromDetail(detail)
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, markLocalUnpublished, syncUnpublishedFromDetail],
  )

  const deleteCurrentForm = useCallback(async () => {
    const workspaceId = requireWorkspaceId(formWorkspaceId)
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
  }, [formWorkspaceId])

  const saveQuestions = useCallback(
    async (questions: FormQuestion[]) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const current = formRef.current
      markLocalUnpublished()
      setIsSaving(true)
      setError(null)
      try {
        const synced = await syncFormQuestions(workspaceId, current.id_form, questions)
        const next = applyQuestions(synced)
        markLocalUnpublished()
        return next
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, applyQuestions, markLocalUnpublished],
  )

  const addField = useCallback(
    async (payload: CreateFormFieldPayload) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const current = formRef.current
      const displayOrder =
        payload.displayOrder ?? collectFormQuestions(current).length
      setIsSaving(true)
      setError(null)
      try {
        const needsOptions =
          payload.fieldType === 'SINGLE_CHOICE' ||
          payload.fieldType === 'MULTIPLE_CHOICE' ||
          payload.fieldType === 'CHECKBOX' ||
          payload.fieldType === 'CHOICE_MATRIX' ||
          payload.fieldType === 'DROPDOWN' ||
          payload.fieldType === 'MULTISELECT'
        const emptyOptions = !payload.options || payload.options.length === 0
        const created = await createFormField(workspaceId, current.id_form, {
          ...payload,
          displayOrder,
          options:
            needsOptions && emptyOptions
              ? payload.fieldType === 'CHECKBOX'
                ? ['Oui']
                : payload.fieldType === 'CHOICE_MATRIX'
                  ? ['Ligne 1', 'Ligne 2', 'Ligne 3']
                  : ['Option 1', 'Option 2']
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
        markLocalUnpublished()
        return question
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, applyQuestions, markLocalUnpublished],
  )

  const addCatalogElement = useCallback(
    async (payload: CreateFormFieldPayload, pageId?: string) => {
      const created = await addField(payload)
      if (pageId && pageId !== activePageIdRef.current) {
        const workspaceId = requireWorkspaceId(formWorkspaceId)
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
    [formWorkspaceId, addField],
  )

  const updateField = useCallback(
    async (fieldId: number, payload: UpdateFormFieldPayload) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const current = formRef.current
      // Inclure les champs des pages scheduling (sinon applyQuestions les efface).
      const before = current.pages.flatMap((page) => page.questions)
      const optimistic = before.map((item) => {
        if (item.id_question !== fieldId) return item
        const nextLabel =
          payload.label !== undefined ? payload.label : item.texte_question
        let nextSettings =
          payload.settings !== undefined
            ? payload.fieldType !== undefined
              ? payload.settings ?? undefined
              : { ...(item.settings ?? {}), ...payload.settings }
            : item.settings
        if (nextSettings) {
          const cleaned = sanitizeFieldCaption(nextLabel, nextSettings.caption)
          if (cleaned !== (nextSettings.caption?.trim() || undefined)) {
            nextSettings = { ...nextSettings, caption: cleaned }
          }
        }
        return {
          ...item,
          texte_question: nextLabel,
          required:
            payload.required !== undefined ? Boolean(payload.required) : item.required,
          placeholder:
            payload.placeholder !== undefined
              ? payload.placeholder ?? undefined
              : item.placeholder,
          options:
            payload.options !== undefined
              ? payload.options ?? undefined
              : payload.fieldType !== undefined
                ? []
                : item.options,
          fieldType: payload.fieldType ?? item.fieldType,
          uiComponent:
            payload.uiComponent !== undefined
              ? payload.uiComponent ?? undefined
              : item.uiComponent,
          settings: nextSettings,
        }
      })
      applyQuestions(optimistic)
      setIsSaving(true)
      setError(null)
      try {
        const target = before.find((item) => item.id_question === fieldId)
        const nextLabel =
          payload.label !== undefined ? payload.label : target?.texte_question
        const shouldTouchSettings =
          payload.settings !== undefined || payload.label !== undefined
        const mergedSettings = shouldTouchSettings
          ? payload.settings !== undefined
            ? payload.fieldType !== undefined
              ? payload.settings ?? {}
              : { ...(target?.settings ?? {}), ...payload.settings }
            : { ...(target?.settings ?? {}) }
          : null
        const apiPayload: UpdateFormFieldPayload = {
          ...payload,
          ...(mergedSettings
            ? {
                settings: {
                  ...mergedSettings,
                  caption: sanitizeFieldCaption(nextLabel, mergedSettings.caption),
                },
              }
            : null),
        }
        const updated = await updateFormField(workspaceId, current.id_form, fieldId, apiPayload)
        const question = fieldToQuestion(updated)
        const cleanedCaption = sanitizeFieldCaption(
          question.texte_question,
          question.settings?.caption,
        )
        const cleanedQuestion: FormQuestion =
          cleanedCaption === (question.settings?.caption?.trim() || undefined)
            ? question
            : {
                ...question,
                settings: { ...(question.settings ?? {}), caption: cleanedCaption },
              }
        const nextQuestions = formRef.current.pages
          .flatMap((page) => page.questions)
          .map((item) =>
            item.id_question === fieldId ? { ...item, ...cleanedQuestion } : item,
          )
        applyQuestions(nextQuestions)
        markLocalUnpublished()
        return cleanedQuestion
      } catch (err) {
        applyQuestions(before)
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, applyQuestions, markLocalUnpublished],
  )

  const deleteField = useCallback(
    async (fieldId: number) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const current = formRef.current
      setIsSaving(true)
      setError(null)
      try {
        await deleteFormField(workspaceId, current.id_form, fieldId)
        const next: FormEntity = {
          ...formRef.current,
          hasUnpublishedChanges: true,
          pages: formRef.current.pages.map((page) => ({
            ...page,
            questions: page.questions.filter((item) => item.id_question !== fieldId),
            canvasOrder: page.canvasOrder?.filter(
              (item) => !(item.kind === 'field' && item.id === fieldId),
            ),
            reviewConfig:
              page.reviewConfig?.visibleFieldIds != null
                ? {
                    ...page.reviewConfig,
                    visibleFieldIds: page.reviewConfig.visibleFieldIds.filter((id) => id !== fieldId),
                  }
                : page.reviewConfig,
          })),
        }
        setForm(next)
        formRef.current = next
        try {
          await updateForm(workspaceId, current.id_form, {
            pages: pagesToApi(next.pages),
          })
        } catch {
          // Champ supprimé ; resync pages plus tard.
        }
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId],
  )

  const moveField = useCallback(
    async (fieldId: number, direction: 'up' | 'down') => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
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
      markLocalUnpublished()
      setIsSaving(true)
      setError(null)
      try {
        const synced = await reorderFormFields(workspaceId, current.id_form, {
          fieldIds: withOrder.map((q) => q.id_question),
        })
        applyQuestions(synced.map(fieldToQuestion))
        markLocalUnpublished()
      } catch (err) {
        applyQuestions(questions)
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, applyQuestions, markLocalUnpublished],
  )

  const moveFieldToIndex = useCallback(
    async (fieldId: number, toIndex: number) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const current = formRef.current
      const questions = collectFormQuestions(current)
      const from = questions.findIndex((item) => item.id_question === fieldId)
      if (from < 0) return
      const clamped = Math.max(0, Math.min(toIndex, questions.length - 1))
      if (from === clamped) return
      const reordered = [...questions]
      const [item] = reordered.splice(from, 1)
      reordered.splice(clamped, 0, item)
      const withOrder = reordered.map((q, i) => ({ ...q, ordre: i + 1 }))
      applyQuestions(withOrder)
      markLocalUnpublished()
      setIsSaving(true)
      setError(null)
      try {
        const synced = await reorderFormFields(workspaceId, current.id_form, {
          fieldIds: withOrder.map((q) => q.id_question),
        })
        applyQuestions(synced.map(fieldToQuestion))
        markLocalUnpublished()
      } catch (err) {
        applyQuestions(questions)
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, applyQuestions, markLocalUnpublished],
  )

  const setLogicDocument = useCallback(
    async (payload: { logicRules: LogicRule[]; calculations: Calculation[] }) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const previous = formRef.current
      markLocalUnpublished()
      const next: FormEntity = {
        ...formRef.current,
        logicRules: payload.logicRules,
        calculations: payload.calculations,
      }
      setForm(next)
      formRef.current = next
      setIsSaving(true)
      setError(null)
      try {
        const detail = await updateForm(workspaceId, previous.id_form, {
          logicRules: payload.logicRules,
          calculations: payload.calculations,
          pages: pagesToApi(next.pages),
        })
        syncUnpublishedFromDetail(detail)
      } catch (err) {
        setForm(previous)
        formRef.current = previous
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, markLocalUnpublished, syncUnpublishedFromDetail],
  )

  const persistPages = useCallback(async () => {
    const workspaceId = requireWorkspaceId(formWorkspaceId)
    const current = formRef.current
    markLocalUnpublished()
    setIsSaving(true)
    setError(null)
    try {
      // Garde-fou : data URLs trop grosses dans pages_json
      for (const page of current.pages) {
        for (const url of [page.headerImage, page.coverLayoutMedia]) {
          if (url && url.startsWith('data:') && url.length > 180_000) {
            setError(
              'Une image de couverture est trop volumineuse pour être enregistrée. Réimportez-la via Importations (upload serveur, max 5 Mo).',
            )
            throw new Error('cover_media_too_large')
          }
        }
      }
      const detail = await updateForm(workspaceId, current.id_form, {
        pages: pagesToApi(formRef.current.pages),
        logicRules: formRef.current.logicRules,
        calculations: formRef.current.calculations,
        progressBar: formRef.current.progressBar
          ? {
              enabled: formRef.current.progressBar.enabled,
              color: formRef.current.progressBar.color,
              steps: formRef.current.progressBar.steps,
            }
          : { enabled: false, color: '#e8d5b7', steps: [] },
      })
      syncUnpublishedFromDetail(detail)
    } catch (err) {
      if (err instanceof Error && err.message === 'cover_media_too_large') {
        throw err
      }
      setError(toUserFacingErrorMessage(err))
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [formWorkspaceId, markLocalUnpublished, syncUnpublishedFromDetail])

  const reorderPages = useCallback(
    async (fromIndex: number, toIndex: number) => {
      const previous = formRef.current
      const pages = [...previous.pages]
      const movedPage = pages[fromIndex]
      if (!movedPage) return
      // Fillout : Cover / Ending non déplaçables.
      if (movedPage.type === 'cover' || movedPage.type === 'ending') return

      let firstMovable = 0
      while (firstMovable < pages.length && pages[firstMovable]?.type === 'cover') {
        firstMovable += 1
      }
      let lastMovable = pages.length - 1
      while (lastMovable >= 0 && pages[lastMovable]?.type === 'ending') {
        lastMovable -= 1
      }
      if (firstMovable > lastMovable) return
      if (fromIndex < firstMovable || fromIndex > lastMovable) return

      const clampedTo = Math.max(firstMovable, Math.min(toIndex, lastMovable))
      if (fromIndex === clampedTo) return

      const [moved] = pages.splice(fromIndex, 1)
      pages.splice(clampedTo, 0, moved)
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
      updatePage(pageId, { navLabel: title })
      try {
        await persistPages()
      } catch {
        // local label already applied
      }
    },
    [persistPages, updatePage],
  )

  const duplicatePage = useCallback(
    async (pageId: string) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
      const previous = formRef.current
      const source = previous.pages.find((page) => page.id === pageId)
      if (!source) return

      const clonedQuestions: FormQuestion[] = []
      const fieldIdMap = new Map<number, number>()
      for (const question of source.questions) {
        const created = await createFormField(workspaceId, previous.id_form, {
          ...questionToCreateFieldPayload(question),
          label: `${question.texte_question} (copie)`,
        })
        const cloned = fieldToQuestion(created)
        fieldIdMap.set(question.id_question, cloned.id_question)
        clonedQuestions.push(cloned)
      }

      const remappedCanvasOrder = source.canvasOrder
        ?.map((item) => {
          if (item.kind !== 'field') return item
          const nextId = fieldIdMap.get(item.id)
          return nextId != null ? { kind: 'field' as const, id: nextId } : null
        })
        .filter((item): item is NonNullable<typeof item> => item != null)

      const newPage: FormPage = {
        ...source,
        id: createUniquePageId(source.type),
        title: `${source.title} (copie)`,
        questions: clonedQuestions,
        canvasOrder: remappedCanvasOrder ?? source.canvasOrder,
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
    [formWorkspaceId, persistPages],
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
      const workspaceId = requireWorkspaceId(formWorkspaceId)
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
        const fieldIdMap = new Map<number, number>()
        for (const question of questionsTemplate) {
          const created = await createFormField(workspaceId, previous.id_form, {
            ...questionToCreateFieldPayload(question),
            // Nouveaux IDs serveur — ne pas réutiliser id_question source.
            label: question.texte_question,
          })
          const cloned = fieldToQuestion(created)
          if (question.id_question > 0) {
            fieldIdMap.set(question.id_question, cloned.id_question)
          }
          clonedQuestions.push(cloned)
        }

        const remappedCanvasOrder = source.canvasOrder
          ?.map((item) => {
            if (item.kind !== 'field') return item
            const nextId = fieldIdMap.get(item.id)
            return nextId != null ? { kind: 'field' as const, id: nextId } : null
          })
          .filter((item): item is NonNullable<typeof item> => item != null)

        const newPage: FormPage = {
          id: createUniquePageId(source.type),
          type: source.type,
          title: `${source.title || source.type} (copie)`,
          description: source.description,
          questions: clonedQuestions,
          contentBlocks: source.contentBlocks,
          canvasOrder: remappedCanvasOrder,
        }

        const anchorId = afterPageId ?? activePageIdRef.current
        const pages = [...previous.pages]
        const index = pages.findIndex((page) => page.id === anchorId)
        const insertAt = index >= 0 ? index + 1 : pages.length
        pages.splice(insertAt, 0, newPage)

        const next = { ...previous, pages, hasUnpublishedChanges: true }
    setForm(next)
        formRef.current = next
        setActivePageId(newPage.id)
        markLocalUnpublished()

        const detail = await updateForm(workspaceId, previous.id_form, {
          pages: pagesToApi(next.pages),
          logicRules: next.logicRules,
          calculations: next.calculations,
        })
        syncUnpublishedFromDetail(detail)
        showPageClipboardToast('Page collée')
        return newPage
      } catch (err) {
        setError(toUserFacingErrorMessage(err))
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [formWorkspaceId, markLocalUnpublished, showPageClipboardToast, syncUnpublishedFromDetail],
  )

  const deletePage = useCallback(
    async (pageId: string) => {
      const workspaceId = requireWorkspaceId(formWorkspaceId)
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
    [formWorkspaceId, persistPages],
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
      setBackgroundImage,
      updatePage,
      setProgressBar,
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
      moveFieldToIndex,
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
      formWorkspaceId,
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
      setBackgroundImage,
      updatePage,
      setProgressBar,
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
      moveFieldToIndex,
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
      formWorkspaceId,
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
