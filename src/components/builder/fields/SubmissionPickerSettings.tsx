import { useEffect, useMemo, useState } from 'react'
import { CircleHelp, ExternalLink, Lock } from 'lucide-react'
import { listFormFields, listForms } from '../../../api/formApi'
import type { FieldSettings, FormField, FormSummary } from '../../../forms/types'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import {
  resolveAddButtonText,
  resolveAllowCreateEntries,
  resolveChangeButtonText,
  resolveDisplayFieldIds,
  resolveLinkedFormIds,
  resolvePickerAllowMultiple,
  resolvePickerButtonBg,
  resolvePickerMaxCount,
  resolvePickerMaxEnabled,
  resolvePickerMinCount,
  resolvePickerMinEnabled,
  resolvePickerSortDirection,
  resolvePickerSortFieldId,
  resolvePrimaryFieldId,
  resolveSearchPlaceholder,
} from './submissionPickerField'

function ComingSoonBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-slate-200/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 ${className}`}
      title="Bientôt disponible"
    >
      <Lock size={10} strokeWidth={2.5} aria-hidden />
      Bientôt
    </span>
  )
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      title={disabled ? 'Bientôt disponible' : undefined}
      onClick={() => {
        if (disabled) return
        onChange(!checked)
      }}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        disabled ? 'cursor-not-allowed opacity-60' : ''
      } ${checked ? 'bg-[#2563eb]' : 'bg-slate-300'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function FieldInput({
  label,
  value,
  onChange,
  hint,
  live = false,
  type = 'text',
  placeholder,
  withReference,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  live?: boolean
  type?: string
  placeholder?: string
  withReference?: boolean
}) {
  const showReference = withReference ?? type === 'text'
  if (showReference) {
    return (
      <SettingsReferenceField
        label={label}
        value={value}
        onChange={onChange}
        hint={hint}
        live={live}
        placeholder={placeholder}
        withReference
      />
    )
  }
  return (
    <label className="block">
      <div className="mb-1 flex items-center gap-1.5">
        <span className="text-sm font-medium text-slate-800">{label}</span>
        {hint ? (
          <span className="inline-flex text-slate-400" title={hint}>
            <CircleHelp size={14} strokeWidth={2} aria-hidden />
          </span>
        ) : null}
      </div>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb]"
      />
    </label>
  )
}

export function SubmissionPickerBasicSettings({
  settings,
  workspaceId,
  currentFormId,
  required,
  onPatchSettings,
  onPatchRequired,
}: {
  settings: FieldSettings
  workspaceId: number | null
  currentFormId: number | null
  required: boolean
  onPatchSettings: (partial: Partial<FieldSettings>) => void
  onPatchRequired: (required: boolean) => void
}) {
  const [forms, setForms] = useState<FormSummary[]>([])
  const [sourceFields, setSourceFields] = useState<FormField[]>([])
  const [formsOpen, setFormsOpen] = useState(false)
  const [formQuery, setFormQuery] = useState('')
  const linkedIds = resolveLinkedFormIds(settings)
  const primaryId = resolvePrimaryFieldId(settings)

  useEffect(() => {
    if (workspaceId == null) return
    let cancelled = false
    void listForms(workspaceId)
      .then((rows) => {
        if (!cancelled) {
          setForms(rows.filter((row) => row.id !== currentFormId))
        }
      })
      .catch(() => {
        if (!cancelled) setForms([])
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, currentFormId])

  const primaryLinkedId = linkedIds[0] ?? null

  useEffect(() => {
    if (workspaceId == null || primaryLinkedId == null) {
      setSourceFields([])
      return
    }
    let cancelled = false
    void listFormFields(workspaceId, primaryLinkedId)
      .then((rows) => {
        if (!cancelled) setSourceFields(rows)
      })
      .catch(() => {
        if (!cancelled) setSourceFields([])
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, primaryLinkedId])

  const filteredForms = useMemo(() => {
    const q = formQuery.trim().toLowerCase()
    if (!q) return forms
    return forms.filter((form) => form.title.toLowerCase().includes(q))
  }, [forms, formQuery])

  const selectedTitles = forms
    .filter((form) => linkedIds.includes(form.id))
    .map((form) => form.title)

  function toggleForm(formId: number) {
    const next = linkedIds.includes(formId)
      ? linkedIds.filter((id) => id !== formId)
      : [...linkedIds, formId]
    onPatchSettings({
      linkedFormIds: next,
      primaryFieldId: next[0] === primaryLinkedId ? primaryId : null,
      displayFieldIds: next[0] === primaryLinkedId ? settings.displayFieldIds : [],
      pickerSortFieldId: next[0] === primaryLinkedId ? settings.pickerSortFieldId : null,
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-slate-800">Étiquette</p>
        <p className="mt-0.5 text-xs text-slate-500">
          Cliquez sur le texte de la page pour le modifier
        </p>
      </div>

      <FieldInput
        label="Légende"
        live
        value={settings.caption ?? ''}
        onChange={(value) => onPatchSettings({ caption: value })}
      />

      <div>
        <p className="mb-1 text-sm font-medium text-slate-800">
          Sélectionnez les soumissions parmi : <span className="text-red-500">*</span>
        </p>
        <div className="relative">
          <button
            type="button"
            onClick={() => setFormsOpen((open) => !open)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-900"
          >
            <span className="truncate">
              {selectedTitles.length > 0
                ? selectedTitles.join(', ')
                : 'Choisir un ou plusieurs formulaires'}
            </span>
            <span className="text-slate-400">▾</span>
          </button>
          {formsOpen ? (
            <div className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              <input
                value={formQuery}
                onChange={(event) => setFormQuery(event.target.value)}
                placeholder="Rechercher…"
                className="mb-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none"
              />
              {filteredForms.length === 0 ? (
                <p className="px-2 py-3 text-xs text-slate-500">Aucun formulaire.</p>
              ) : (
                filteredForms.map((form) => {
                  const checked = linkedIds.includes(form.id)
                  return (
                    <label
                      key={form.id}
                      className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleForm(form.id)}
                        className="mt-0.5"
                      />
                      <span className="min-w-0 break-words text-slate-800">{form.title}</span>
                    </label>
                  )
                })
              )}
            </div>
          ) : null}
        </div>
        {primaryLinkedId != null ? (
          <a
            href={`/forms/${primaryLinkedId}/edit`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#2563eb] hover:underline"
          >
            Modifier le formulaire
            <ExternalLink size={12} strokeWidth={2} aria-hidden />
          </a>
        ) : null}
      </div>

      {primaryLinkedId != null ? (
        <label className="block">
          <div className="mb-1 flex items-center gap-1.5">
            <span className="text-sm font-medium text-slate-800">Champ principal</span>
            <span
              className="inline-flex text-slate-400"
              title="Texte affiché pour chaque soumission dans le sélecteur."
            >
              <CircleHelp size={14} strokeWidth={2} aria-hidden />
            </span>
          </div>
          <select
            value={primaryId ?? ''}
            onChange={(event) =>
              onPatchSettings({
                primaryFieldId:
                  event.target.value === '' ? null : Number(event.target.value),
              })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
          >
            <option value="">Sélectionner…</option>
            {sourceFields.map((field) => (
              <option key={field.id} value={field.id}>
                {field.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800">Peut-on en sélectionner plusieurs ?</p>
        <ToggleSwitch
          label="Sélection multiple"
          checked={resolvePickerAllowMultiple(settings)}
          onChange={(checked) => onPatchSettings({ allowMultiple: checked })}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800">Requis</p>
        <ToggleSwitch
          label="Requis"
          checked={required}
          onChange={onPatchRequired}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <p className="text-sm font-medium text-slate-800">Demi-largeur</p>
          <span
            className="inline-flex text-slate-400"
            title="Affiche le champ sur la moitié de la largeur de la page."
          >
            <CircleHelp size={14} strokeWidth={2} aria-hidden />
          </span>
        </div>
        <ToggleSwitch
          label="Demi-largeur"
          checked={Boolean(settings.halfWidth)}
          onChange={(checked) => onPatchSettings({ halfWidth: checked })}
        />
      </div>
    </div>
  )
}

export function SubmissionPickerButtonsSettings({
  settings,
  onPatchSettings,
}: {
  settings: FieldSettings
  onPatchSettings: (partial: Partial<FieldSettings>) => void
}) {
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-800">Couleur de fond</span>
        <input
          type="color"
          value={resolvePickerButtonBg(settings)}
          onChange={(event) => onPatchSettings({ pickerButtonBg: event.target.value })}
          className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
          aria-label="Couleur de fond du bouton"
        />
      </label>
      <FieldInput
        label="Ajouter le texte du bouton"
        live
        value={resolveAddButtonText(settings)}
        onChange={(value) => onPatchSettings({ pickerAddButtonText: value })}
      />
      <FieldInput
        label="Modifier le texte du bouton"
        live
        value={resolveChangeButtonText(settings)}
        onChange={(value) => onPatchSettings({ pickerChangeButtonText: value })}
      />
      <FieldInput
        label="Espace réservé à la recherche"
        live
        value={resolveSearchPlaceholder(settings)}
        onChange={(value) => onPatchSettings({ pickerSearchPlaceholder: value })}
      />
    </div>
  )
}

export function SubmissionPickerValidationSettings({
  settings,
  onPatchSettings,
}: {
  settings: FieldSettings
  onPatchSettings: (partial: Partial<FieldSettings>) => void
}) {
  const minEnabled = resolvePickerMinEnabled(settings)
  const maxEnabled = resolvePickerMaxEnabled(settings)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800">Exiger un minimum de documents</p>
        <ToggleSwitch
          label="Minimum de documents"
          checked={minEnabled}
          onChange={(checked) => onPatchSettings({ pickerMinEnabled: checked })}
        />
      </div>
      {minEnabled ? (
        <FieldInput
          label="Minimum"
          type="number"
          value={String(resolvePickerMinCount(settings))}
          onChange={(value) =>
            onPatchSettings({
              pickerMinCount: Math.max(1, Math.round(Number(value) || 1)),
            })
          }
        />
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800">
          Limiter le nombre maximal d&apos;enregistrements
        </p>
        <ToggleSwitch
          label="Maximum d’enregistrements"
          checked={maxEnabled}
          onChange={(checked) => onPatchSettings({ pickerMaxEnabled: checked })}
        />
      </div>
      {maxEnabled ? (
        <FieldInput
          label="Maximum"
          type="number"
          value={String(resolvePickerMaxCount(settings))}
          onChange={(value) =>
            onPatchSettings({
              pickerMaxCount: Math.max(1, Math.round(Number(value) || 10)),
            })
          }
        />
      ) : null}

      <FieldInput
        label="Message d'erreur"
        hint="Affiché si la sélection est invalide ou manquante."
        value={settings.errorMessage ?? ''}
        placeholder="Veuillez sélectionner une soumission."
        onChange={(value) => onPatchSettings({ errorMessage: value })}
      />
    </div>
  )
}

export function SubmissionPickerCreateSettings({
  settings,
  onPatchSettings,
}: {
  settings: FieldSettings
  onPatchSettings: (partial: Partial<FieldSettings>) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <p className="text-sm font-medium text-slate-800">
          Peut-on créer de nouvelles entrées ?
        </p>
        <ComingSoonBadge />
        <span
          className="inline-flex text-slate-400"
          title="La création d’entrées depuis le sélecteur sera disponible plus tard."
        >
          <CircleHelp size={14} strokeWidth={2} aria-hidden />
        </span>
      </div>
      <ToggleSwitch
        label="Créer des entrées"
        checked={resolveAllowCreateEntries(settings)}
        onChange={(checked) => onPatchSettings({ allowCreateEntries: checked })}
        disabled
      />
    </div>
  )
}

export function SubmissionPickerAdvancedSettings({
  settings,
  workspaceId,
  onPatchSettings,
}: {
  settings: FieldSettings
  workspaceId: number | null
  onPatchSettings: (partial: Partial<FieldSettings>) => void
}) {
  const linkedIds = resolveLinkedFormIds(settings)
  const primaryLinkedId = linkedIds[0] ?? null
  const [sourceFields, setSourceFields] = useState<FormField[]>([])
  const displayIds = resolveDisplayFieldIds(settings)
  const sortFieldId = resolvePickerSortFieldId(settings)
  const sortDirection = resolvePickerSortDirection(settings)

  useEffect(() => {
    if (workspaceId == null || primaryLinkedId == null) {
      setSourceFields([])
      return
    }
    let cancelled = false
    void listFormFields(workspaceId, primaryLinkedId)
      .then((rows) => {
        if (!cancelled) setSourceFields(rows)
      })
      .catch(() => {
        if (!cancelled) setSourceFields([])
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, primaryLinkedId])

  function toggleDisplayField(fieldId: number) {
    const next = displayIds.includes(fieldId)
      ? displayIds.filter((id) => id !== fieldId)
      : [...displayIds, fieldId]
    onPatchSettings({ displayFieldIds: next })
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1 flex items-center gap-1.5">
          <p className="text-sm font-medium text-slate-800">Filtrer les soumissions :</p>
          <ComingSoonBadge />
        </div>
        <button
          type="button"
          disabled
          title="Bientôt disponible"
          className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-500 opacity-70"
        >
          <Lock size={14} strokeWidth={2} aria-hidden />
          + Ajouter des filtres
        </button>
      </div>

      <label className="block">
        <div className="mb-1 flex items-center gap-1.5">
          <span className="text-sm font-medium text-slate-800">Trier par champ</span>
          <span
            className="inline-flex text-slate-400"
            title="Champ utilisé pour ordonner la liste des soumissions."
          >
            <CircleHelp size={14} strokeWidth={2} aria-hidden />
          </span>
        </div>
        <select
          value={sortFieldId ?? ''}
          onChange={(event) =>
            onPatchSettings({
              pickerSortFieldId:
                event.target.value === '' ? null : Number(event.target.value),
            })
          }
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
        >
          <option value="">Sélectionner…</option>
          {sourceFields.map((field) => (
            <option key={field.id} value={field.id}>
              {field.label}
            </option>
          ))}
        </select>
      </label>

      {sortFieldId != null ? (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-800">Sens de tri</span>
          <select
            value={sortDirection}
            onChange={(event) =>
              onPatchSettings({
                pickerSortDirection: event.target.value === 'desc' ? 'desc' : 'asc',
              })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
          >
            <option value="asc">Ascendant</option>
            <option value="desc">Descendant</option>
          </select>
        </label>
      ) : null}

      <div>
        <div className="mb-1 flex items-center gap-1.5">
          <p className="text-sm font-medium text-slate-800">Champs à afficher</p>
          <span
            className="inline-flex text-slate-400"
            title="Champs supplémentaires visibles sous le libellé principal."
          >
            <CircleHelp size={14} strokeWidth={2} aria-hidden />
          </span>
        </div>
        {sourceFields.length === 0 ? (
          <p className="text-xs text-slate-500">Connectez un formulaire source d’abord.</p>
        ) : (
          <div className="max-h-48 space-y-1 overflow-auto rounded-xl border border-slate-200 p-2">
            {sourceFields.map((field) => {
              const checked = displayIds.includes(field.id)
              return (
                <label
                  key={field.id}
                  className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDisplayField(field.id)}
                    className="mt-0.5"
                  />
                  <span className="min-w-0 break-words text-slate-800">{field.label}</span>
                </label>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
