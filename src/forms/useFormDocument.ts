import { useCallback, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useWorkspace } from '../workspace/WorkspaceContext'
import { useFormEditor } from '../components/dashboard/forms/FormEditorContext'

/**
 * Garantit que le FormDocument en contexte correspond à `:formId` de l'URL.
 * Partagé par Éditer / Intégrer / Partager / Résultats.
 */
export function useFormDocument() {
  const { formId: formIdParam } = useParams()
  const formId = Number(formIdParam)
  const { activeWorkspaceId } = useWorkspace()
  const editor = useFormEditor()
  const formWorkspaceId = editor.formWorkspaceId ?? activeWorkspaceId

  const validFormId = Number.isFinite(formId) && formId > 0 ? formId : null

  useEffect(() => {
    if (validFormId == null || formWorkspaceId == null) {
      return
    }
    void editor.ensureFormLoaded(validFormId).catch(() => undefined)
  }, [formWorkspaceId, editor.ensureFormLoaded, validFormId])

  const retry = useCallback(() => {
    if (validFormId == null) {
      return
    }
    editor.clearError()
    void editor.ensureFormLoaded(validFormId, { force: true }).catch(() => undefined)
  }, [editor, validFormId])

  return {
    ...editor,
    formId: validFormId,
    isFormReady:
      validFormId != null && editor.form.id_form === validFormId && !editor.isLoading,
    isInvalidId: validFormId == null,
    retry,
  }
}
