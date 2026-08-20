import { useEffect, useMemo, useState } from 'react'
import { CircleHelp, ExternalLink } from 'lucide-react'
import { listFormFields, listForms } from '../../../api/formApi'
import type { FieldSettings, FormField, FormSummary } from '../../../forms/types'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import {
  resolveSubformButtonText,
  resolveSubformFormId,
  resolveSubformMaxCount,
  resolveSubformMaxEnabled,
  resolveSubformMinCount,
  resolveSubformMinEnabled,
  resolveSubformPrimaryFieldId,
  resolveSubformSubmissionText,
} from './subformField'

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

export function SubformBasicSettings({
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
  const linkedId = resolveSubformFormId(settings)
  const primaryId = resolveSubformPrimaryFieldId(settings)

  useEffect(() => {
    if (workspaceId == null) return
    let cancelled = false
    void listForms(workspaceId)
      .then((rows) => {
        if (!cancelled) setForms(rows.filter((row) => row.id !== currentFormId))
      })
      .catch(() => {
        if (!cancelled) setForms([])
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, currentFormId])

  useEffect(() => {
    if (workspaceId == null || linkedId == null) {
      setSourceFields([])
      return
    }
    let cancelled = false
    void listFormFields(workspaceId, linkedId)
      .then((rows) => {
        if (!cancelled) setSourceFields(rows)
      })
      .catch(() => {
        if (!cancelled) setSourceFields([])
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, linkedId])

  const filteredForms = useMemo(() => {
    const q = formQuery.trim().toLowerCase()
    if (!q) return forms
    return forms.filter((form) => form.title.toLowerCase().includes(q))
  }, [forms, formQuery])

  const selectedTitle = forms.find((form) => form.id === linkedId)?.title

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1 flex items-center gap-1.5">
          <p className="text-sm font-medium text-slate-800">
            Sous-formulaire connecté : <span className="text-red-500">*</span>
          </p>
          <span
            className="inline-flex text-slate-400"
            title="Formulaire ouvert dans une fenêtre pour créer des entrées."
          >
            <CircleHelp size={14} strokeWidth={2} aria-hidden />
          </span>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setFormsOpen((open) => !open)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-900"
          >
            <span className="truncate">
              {selectedTitle || 'Sélectionner un formulaire'}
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
                filteredForms.map((form) => (
                  <button
                    key={form.id}
                    type="button"
                    onClick={() => {
                      onPatchSettings({
                        subformFormId: form.id,
                        linkedFormIds: [form.id],
                        primaryFieldId: null,
                      })
                      setFormsOpen(false)
                    }}
                    className={`flex w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-slate-50 ${
                      linkedId === form.id ? 'bg-blue-50 text-blue-800' : 'text-slate-800'
                    }`}
                  >
                    {form.title}
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>
        {linkedId != null ? (
          <a
            href={`/forms/${linkedId}/edit`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#2563eb] hover:underline"
          >
            Modifier le formulaire
            <ExternalLink size={12} strokeWidth={2} aria-hidden />
          </a>
        ) : null}
      </div>

      {linkedId != null ? (
        <label className="block">
          <div className="mb-1 flex items-center gap-1.5">
            <span className="text-sm font-medium text-slate-800">Champ principal</span>
            <span
              className="inline-flex text-slate-400"
              title="Texte affiché pour chaque entrée complétée."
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

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800">Requis</p>
        <ToggleSwitch label="Requis" checked={required} onChange={onPatchRequired} />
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

export function SubformAppearanceSettings({
  settings,
  onPatchSettings,
}: {
  settings: FieldSettings
  onPatchSettings: (partial: Partial<FieldSettings>) => void
}) {
  return (
    <div className="space-y-4">
      <FieldInput
        label="Texte du bouton"
        live
        value={resolveSubformButtonText(settings)}
        onChange={(value) => onPatchSettings({ subformButtonText: value })}
        placeholder="Créer"
      />
      <FieldInput
        label="Texte de soumission"
        live
        value={resolveSubformSubmissionText(settings)}
        onChange={(value) => onPatchSettings({ subformSubmissionText: value })}
        placeholder="Soumission"
        hint="Libellé utilisé pour décrire une entrée du sous-formulaire."
      />
    </div>
  )
}

export function SubformValidationSettings({
  settings,
  onPatchSettings,
}: {
  settings: FieldSettings
  onPatchSettings: (partial: Partial<FieldSettings>) => void
}) {
  const minEnabled = resolveSubformMinEnabled(settings)
  const maxEnabled = resolveSubformMaxEnabled(settings)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800">
          Exiger un nombre minimum de soumissions
        </p>
        <ToggleSwitch
          label="Minimum de soumissions"
          checked={minEnabled}
          onChange={(checked) => onPatchSettings({ pickerMinEnabled: checked })}
        />
      </div>
      {minEnabled ? (
        <FieldInput
          label="Minimum"
          type="number"
          value={String(resolveSubformMinCount(settings))}
          onChange={(value) =>
            onPatchSettings({
              pickerMinCount: Math.max(1, Math.round(Number(value) || 1)),
            })
          }
        />
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800">
          Limiter le nombre maximal de soumissions
        </p>
        <ToggleSwitch
          label="Maximum de soumissions"
          checked={maxEnabled}
          onChange={(checked) => onPatchSettings({ pickerMaxEnabled: checked })}
        />
      </div>
      {maxEnabled ? (
        <FieldInput
          label="Maximum"
          type="number"
          value={String(resolveSubformMaxCount(settings))}
          onChange={(value) =>
            onPatchSettings({
              pickerMaxCount: Math.max(1, Math.round(Number(value) || 10)),
            })
          }
        />
      ) : null}

      <FieldInput
        label="Message d'erreur"
        hint="Affiché si le nombre de soumissions est invalide."
        value={settings.errorMessage ?? ''}
        placeholder="Veuillez créer au moins une soumission."
        onChange={(value) => onPatchSettings({ errorMessage: value })}
      />
    </div>
  )
}
