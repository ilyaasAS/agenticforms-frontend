import {
  createFormField,
  deleteFormField,
  listFormFields,
  reorderFormFields,
  updateFormField,
} from '../api/formApi'
import type { FormQuestion } from '../components/dashboard/forms/formData'
import { fieldToQuestion, questionToCreateFieldPayload, questionTypeToFieldType } from './formMapper'
import type { FormField } from './types'

/**
 * Aligne les champs serveur sur la liste de questions de l'éditeur
 * (mise à jour par index, création, suppression, puis reorder).
 */
export async function syncFormQuestions(
  workspaceId: number,
  formId: number,
  questions: FormQuestion[],
): Promise<FormQuestion[]> {
  const existing = await listFormFields(workspaceId, formId)
  const orderedExisting = [...existing].sort((a, b) => a.displayOrder - b.displayOrder)

  const synced: FormField[] = []
  const limit = Math.max(orderedExisting.length, questions.length)

  for (let index = 0; index < limit; index += 1) {
    const question = questions[index]
    const current = orderedExisting[index]

    if (question && current) {
      const updated = await updateFormField(workspaceId, formId, current.id, {
        label: question.texte_question,
        fieldType: questionTypeToFieldType(question.type_question),
        required: Boolean(question.required),
        displayOrder: index,
        options: question.options ?? [],
        placeholder: null,
      })
      synced.push(updated)
      continue
    }

    if (question && !current) {
      const created = await createFormField(
        workspaceId,
        formId,
        questionToCreateFieldPayload(question, index),
      )
      synced.push(created)
      continue
    }

    if (!question && current) {
      await deleteFormField(workspaceId, formId, current.id)
    }
  }

  if (synced.length > 1) {
    const reordered = await reorderFormFields(workspaceId, formId, {
      fieldIds: synced.map((field) => field.id),
    })
    return reordered.map(fieldToQuestion)
  }

  return synced.map(fieldToQuestion)
}
