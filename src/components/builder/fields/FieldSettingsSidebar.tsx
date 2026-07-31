import { useEffect, useRef, useState } from 'react'
import type { FieldSettings, FieldType, UpdateFormFieldPayload } from '../../../forms/types'
import type { FormQuestion } from '../../dashboard/forms/formData'
import { fieldTypeDisplayName, QUICK_CHANGE_TYPES } from './fieldTypeLabels'

type FieldSettingsSidebarProps = {
  question: FormQuestion
  onClose: () => void
  onUpdate: (fieldId: number, payload: UpdateFormFieldPayload) => Promise<void>
  onDuplicate: (question: FormQuestion) => Promise<void>
  onDelete: (fieldId: number) => Promise<void>
  onChangeType: (fieldId: number, fieldType: FieldType) => Promise<void>
  isSaving?: boolean
}

type AccordionId = 'basic' | 'logic' | 'validation'

export function FieldSettingsSidebar({
  question,
  onClose,
  onUpdate,
  onDuplicate,
  onDelete,
  onChangeType,
  isSaving,
}: FieldSettingsSidebarProps) {
  const [open, setOpen] = useState<Record<AccordionId, boolean>>({
    basic: true,
    logic: false,
    validation: false,
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [typeOpen, setTypeOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const settings: FieldSettings = question.settings ?? {}
  const fieldType = question.fieldType

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false)
        setTypeOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  async function patchSettings(partial: Partial<FieldSettings>) {
    await onUpdate(question.id_question, {
      settings: { ...settings, ...partial },
    })
  }

  async function patchBasic(partial: UpdateFormFieldPayload) {
    await onUpdate(question.id_question, partial)
  }

  function toggle(id: AccordionId) {
    setOpen((current) => ({ ...current, [id]: !current[id] }))
  }

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white">
      <header className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600">
              =
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {fieldTypeDisplayName(fieldType)}
              </p>
              <p className="truncate text-[11px] text-slate-400">{question.texte_question}</p>
            </div>
          </div>
        </div>
        <div className="relative flex items-center gap-1" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="More"
          >
            ···
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            ✕
          </button>
          {menuOpen ? (
            <div className="absolute right-0 top-8 z-20 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              <MenuBtn
                label="Duplicate"
                onClick={() => {
                  setMenuOpen(false)
                  void onDuplicate(question)
                }}
              />
              <MenuBtn
                label="Change field type"
                onClick={() => {
                  setMenuOpen(false)
                  setTypeOpen(true)
                }}
              />
              <MenuBtn
                label="Copy"
                onClick={() => {
                  void navigator.clipboard.writeText(JSON.stringify(question, null, 2))
                  setMenuOpen(false)
                }}
              />
              <MenuBtn label="Move" onClick={() => setMenuOpen(false)} />
              <MenuBtn
                label="Delete field"
                danger
                onClick={() => {
                  setMenuOpen(false)
                  void onDelete(question.id_question)
                }}
              />
              <MenuBtn label="Info" onClick={() => setMenuOpen(false)} />
            </div>
          ) : null}
          {typeOpen ? (
            <div className="absolute right-0 top-8 z-20 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              {QUICK_CHANGE_TYPES.map((item) => (
                <MenuBtn
                  key={item.value}
                  label={item.label}
                  onClick={() => {
                    setTypeOpen(false)
                    void onChangeType(question.id_question, item.value)
                  }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        <Accordion title="Basic" open={open.basic} onToggle={() => toggle('basic')}>
          <FieldInput
            label="Label"
            value={question.texte_question}
            onChange={(value) => void patchBasic({ label: value })}
          />
          <FieldInput
            label="Caption"
            value={settings.caption ?? ''}
            onChange={(value) => void patchSettings({ caption: value })}
          />
          <FieldInput
            label="Placeholder"
            value={question.placeholder ?? ''}
            onChange={(value) => void patchBasic({ placeholder: value || null })}
          />
          <FieldInput
            label="Default value"
            value={settings.defaultValue ?? ''}
            onChange={(value) => void patchSettings({ defaultValue: value })}
          />
          <Toggle
            label="Required"
            checked={Boolean(question.required)}
            onChange={(checked) => void patchBasic({ required: checked })}
          />
          <Toggle
            label="Half width"
            checked={Boolean(settings.halfWidth)}
            onChange={(checked) => void patchSettings({ halfWidth: checked })}
          />
        </Accordion>

        <Accordion title="Logic" open={open.logic} onToggle={() => toggle('logic')}>
          <Toggle
            label="Hide always"
            checked={Boolean(settings.hideAlways)}
            onChange={(checked) => void patchSettings({ hideAlways: checked })}
          />
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">Hide conditionally</p>
            <select
              value={settings.hideMode ?? ''}
              onChange={(event) =>
                void patchSettings({
                  hideMode: (event.target.value || null) as FieldSettings['hideMode'],
                })
              }
              className="mb-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm"
            >
              <option value="">Off</option>
              <option value="show_when">Show when</option>
              <option value="hide_when">Hide when</option>
            </select>
            <button
              type="button"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => {
                window.alert(
                  'Éditeur de conditions champ-niveau : structure prête. Utilisez Logic (pages) pour le branchement.',
                )
              }}
            >
              Set conditional logic
            </button>
          </div>
        </Accordion>

        <Accordion
          title="Validation"
          open={open.validation}
          onToggle={() => toggle('validation')}
        >
          <div className="grid grid-cols-2 gap-2">
            <FieldInput
              label="Min length"
              type="number"
              value={settings.minLength != null ? String(settings.minLength) : ''}
              onChange={(value) =>
                void patchSettings({
                  minLength: value === '' ? null : Number(value),
                })
              }
            />
            <FieldInput
              label="Max length"
              type="number"
              value={settings.maxLength != null ? String(settings.maxLength) : ''}
              onChange={(value) =>
                void patchSettings({
                  maxLength: value === '' ? null : Number(value),
                })
              }
            />
          </div>
          <label className="block text-xs font-medium text-slate-600">
            Validation pattern
            <select
              value={settings.validationPattern ?? 'none'}
              onChange={(event) =>
                void patchSettings({ validationPattern: event.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm"
            >
              <option value="none">None</option>
              <option value="email">Email</option>
              <option value="phone">Phone</option>
              <option value="regex">Regex</option>
            </select>
          </label>
          {settings.validationPattern === 'regex' ? (
            <FieldInput
              label="Regex"
              value={settings.validationRegex ?? ''}
              onChange={(value) => void patchSettings({ validationRegex: value })}
            />
          ) : null}
          <FieldInput
            label="Error message"
            value={settings.errorMessage ?? ''}
            onChange={(value) => void patchSettings({ errorMessage: value })}
          />
        </Accordion>
      </div>

      {isSaving ? (
        <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">
          Enregistrement…
        </p>
      ) : null}
    </aside>
  )
}

function Accordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm font-semibold text-slate-800"
      >
        {title}
        <span className="text-slate-400">{open ? '▾' : '▸'}</span>
      </button>
      {open ? <div className="space-y-3 border-t border-slate-100 px-3 py-3">{children}</div> : null}
    </section>
  )
}

function FieldInput({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
}) {
  const [local, setLocal] = useState(value)
  useEffect(() => setLocal(value), [value])

  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <input
        type={type}
        value={local}
        onChange={(event) => setLocal(event.target.value)}
        onBlur={() => {
          if (local !== value) onChange(local)
        }}
        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
      />
    </label>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm text-slate-700">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-10 rounded-full transition ${
          checked ? 'bg-slate-900' : 'bg-slate-200'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
            checked ? 'left-4.5 right-0.5 left-auto translate-x-4' : 'left-0.5'
          }`}
          style={{ left: checked ? '1.125rem' : '0.125rem' }}
        />
      </button>
    </label>
  )
}

function MenuBtn({
  label,
  onClick,
  danger,
}: {
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 ${
        danger ? 'text-red-600' : 'text-slate-700'
      }`}
    >
      {label}
    </button>
  )
}
