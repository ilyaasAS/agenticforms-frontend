import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import type { Calculation } from './types'
import { LogicReferencePicker, type LogicReferenceSelection } from './LogicReferencePicker'
import {
  VISIBILITY_OPERATOR_OPTIONS,
  createVisibilityCondition,
  createVisibilityGroup,
  operatorNeedsValue,
  type VisibilityCondition,
  type VisibilityGroup,
  type VisibilityJoin,
  type VisibilityNode,
  type VisibilityOperator,
  type VisibilityRefKind,
} from '../../../forms/visibilityLogic'

type ConditionalLogicBuilderProps = {
  open: boolean
  onClose: () => void
  logic: VisibilityGroup | null
  onChange: (logic: VisibilityGroup | null) => void
  questions: FormQuestion[]
  pages?: FormPage[]
  calculations?: Calculation[]
  excludeFieldId?: number | null
  anchorRef: React.RefObject<HTMLElement | null>
  /** Limite les types de références (ex. Cover : URL / contact). */
  allowedKinds?: VisibilityRefKind[]
  /** Titre optionnel au-dessus des conditions (ex. désactivation bouton). */
  title?: string
}

function labelForReference(
  condition: VisibilityCondition,
  questions: FormQuestion[],
  calculations: Calculation[],
): string {
  if (!condition.refId) return 'Sélectionner...'
  if (condition.refKind === 'field') {
    const question = questions.find((item) => String(item.id_question) === condition.refId)
    return question?.texte_question?.trim() || 'Saisissez votre question ici'
  }
  if (condition.refKind === 'url') return condition.refId
  if (condition.refKind === 'calculation') {
    return calculations.find((item) => item.id === condition.refId)?.name?.trim() || 'Calcul'
  }
  if (condition.refKind === 'datetime') {
    const labels: Record<string, string> = {
      today: "Aujourd'hui",
      yesterday: 'Hier',
      tomorrow: 'Demain',
      n7: 'Dans 7 jours',
      n30: 'Dans 30 jours',
      now: 'Heure actuelle',
    }
    return labels[condition.refId] ?? condition.refId
  }
  if (condition.refKind === 'contact') {
    const labels: Record<string, string> = {
      name: 'Nom',
      email: 'E-mail',
      phone: 'Téléphone',
      company: 'Entreprise',
    }
    return labels[condition.refId] ?? condition.refId
  }
  return 'Sélectionner...'
}

function updateNode(
  node: VisibilityNode,
  id: string,
  updater: (current: VisibilityNode) => VisibilityNode | null,
): VisibilityNode | null {
  if (node.id === id) return updater(node)
  if (node.type !== 'group') return node
  const children = node.children
    .map((child) => updateNode(child, id, updater))
    .filter((child): child is VisibilityNode => child != null)
  return { ...node, children }
}

function OperatorSelect({
  value,
  enabled,
  onChange,
}: {
  value: VisibilityOperator | ''
  enabled: boolean
  onChange: (next: VisibilityOperator) => void
}) {
  const [open, setOpen] = useState(false)
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 180 })
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const current = VISIBILITY_OPERATOR_OPTIONS.find((item) => item.value === value)

  useEffect(() => {
    if (!open) return
    function place() {
      const rect = buttonRef.current?.getBoundingClientRect()
      if (!rect) return
      const width = Math.max(rect.width, 180)
      let left = rect.left
      if (left + width > window.innerWidth - 8) {
        left = Math.max(8, window.innerWidth - width - 8)
      }
      const menuH = menuRef.current?.offsetHeight ?? 0
      const gap = 2
      let top = rect.bottom + gap
      // Si pas assez de place en bas, coller au-dessus avec la vraie hauteur du menu.
      if (menuH > 0 && top + menuH > window.innerHeight - 8) {
        top = Math.max(8, rect.top - menuH - gap)
      }
      setMenuPos({ top, left, width })
    }
    // 1er calcul (sous le bouton), puis recalcul une fois le menu mesuré.
    place()
    const raf = requestAnimationFrame(place)
    function onDoc(event: MouseEvent) {
      const target = event.target as Node
      if (buttonRef.current?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  return (
    <div className="relative w-[9.5rem] shrink-0 sm:w-[11rem]">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((currentOpen) => !currentOpen)}
        className={`flex w-full items-center justify-between gap-1 rounded-lg border bg-white px-2.5 py-2 text-left text-sm ${
          open ? 'border-[#2563eb]' : 'border-slate-200'
        }`}
      >
        <span className={`truncate ${current ? 'text-slate-800' : 'text-slate-400'}`}>
          {current?.label ?? 'Sélectionner...'}
        </span>
        <ChevronDown size={14} className="shrink-0 text-slate-400" aria-hidden />
      </button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              data-conditional-logic-builder
              className="fixed z-[220] max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
              style={{ top: menuPos.top, left: menuPos.left, width: menuPos.width }}
              onMouseDown={(event) => event.stopPropagation()}
            >
              {!enabled ? (
                <p className="px-3 py-2 text-sm text-slate-400">Aucune option</p>
              ) : (
                VISIBILITY_OPERATOR_OPTIONS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      onChange(item.value)
                      setOpen(false)
                    }}
                    className={`block w-full px-3 py-1.5 text-left text-sm ${
                      item.value === value
                        ? 'bg-[#2563eb] text-white'
                        : 'text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))
              )}
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}

function ConditionRow({
  condition,
  questions,
  pages,
  calculations,
  excludeFieldId,
  allowedKinds,
  onChange,
  onRemove,
}: {
  condition: VisibilityCondition
  questions: FormQuestion[]
  pages?: FormPage[]
  calculations: Calculation[]
  excludeFieldId?: number | null
  allowedKinds?: VisibilityRefKind[]
  onChange: (patch: Partial<VisibilityCondition>) => void
  onRemove: () => void
}) {
  const fieldBtnRef = useRef<HTMLButtonElement | null>(null)
  const valueBtnRef = useRef<HTMLButtonElement | null>(null)
  const [picker, setPicker] = useState<'field' | 'value' | null>(null)
  const hasField = Boolean(condition.refId)
  const showValue = !condition.operator || operatorNeedsValue(condition.operator)

  function applyReference(item: LogicReferenceSelection, target: 'field' | 'value') {
    if (target === 'field') {
      onChange({ refKind: item.kind, refId: item.id, operator: '' })
      return
    }
    const next = condition.value ? `${condition.value}${item.insertText}` : item.insertText
    onChange({ value: next })
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-[1.2]">
        <button
          ref={fieldBtnRef}
          type="button"
          onClick={() => setPicker((current) => (current === 'field' ? null : 'field'))}
          className={`flex w-full items-center justify-between gap-1 rounded-lg border bg-white px-2.5 py-2 text-left text-sm ${
            picker === 'field' ? 'border-[#2563eb]' : 'border-slate-200'
          }`}
        >
          <span className={`truncate ${condition.refId ? 'text-slate-800' : 'text-slate-400'}`}>
            {labelForReference(condition, questions, calculations)}
          </span>
          <ChevronDown size={14} className="shrink-0 text-slate-400" aria-hidden />
        </button>
        <LogicReferencePicker
          open={picker === 'field'}
          onClose={() => setPicker(null)}
          onSelect={(item) => applyReference(item, 'field')}
          questions={questions}
          pages={pages}
          calculations={calculations}
          excludeFieldId={excludeFieldId}
          allowedKinds={allowedKinds}
          anchorRef={fieldBtnRef}
        />
      </div>

      <OperatorSelect
        value={condition.operator}
        enabled={hasField}
        onChange={(operator) =>
          onChange({ operator, value: operatorNeedsValue(operator) ? condition.value : '' })
        }
      />

      {showValue ? (
        <div className="relative min-w-0 flex-1">
          <input
            value={condition.value}
            onChange={(event) => onChange({ value: event.target.value })}
            placeholder="value"
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 pr-8 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#2563eb]"
          />
          <button
            ref={valueBtnRef}
            type="button"
            onClick={() => setPicker((current) => (current === 'value' ? null : 'value'))}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1 text-[#2563eb] hover:bg-blue-50"
            aria-label="Insérer une référence"
          >
            <Plus size={14} strokeWidth={2.5} aria-hidden />
          </button>
          <LogicReferencePicker
            open={picker === 'value'}
            onClose={() => setPicker(null)}
            onSelect={(item) => applyReference(item, 'value')}
            questions={questions}
            pages={pages}
            calculations={calculations}
            excludeFieldId={excludeFieldId}
            allowedKinds={allowedKinds}
            anchorRef={valueBtnRef}
          />
        </div>
      ) : null}

      <button
        type="button"
        onClick={onRemove}
        className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-500"
        aria-label="Supprimer la condition"
      >
        <Trash2 size={16} strokeWidth={2} aria-hidden />
      </button>
    </div>
  )
}

function JoinSelect({
  value,
  onChange,
}: {
  value: VisibilityJoin
  onChange: (next: VisibilityJoin) => void
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as VisibilityJoin)}
      className="h-10 shrink-0 self-start rounded-lg border border-slate-200 px-2 text-sm font-medium"
    >
      <option value="and">et</option>
      <option value="or">ou</option>
    </select>
  )
}

function GroupCard({
  group,
  questions,
  pages,
  calculations,
  excludeFieldId,
  allowedKinds,
  onChange,
  onRemove,
}: {
  group: VisibilityGroup
  questions: FormQuestion[]
  pages?: FormPage[]
  calculations: Calculation[]
  excludeFieldId?: number | null
  allowedKinds?: VisibilityRefKind[]
  onChange: (next: VisibilityGroup) => void
  onRemove: () => void
}) {
  function patchChild(id: string, updater: (current: VisibilityNode) => VisibilityNode | null) {
    const next = updateNode(group, id, updater)
    if (next && next.type === 'group') onChange(next)
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-700">Ce qui suit est vrai</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onChange({ ...group, children: [...group.children, createVisibilityCondition()] })
            }
            className="text-sm font-semibold text-[#2563eb] hover:underline"
          >
            + Condition
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({ ...group, children: [...group.children, createVisibilityGroup()] })
            }
            className="text-sm font-semibold text-[#2563eb] hover:underline"
          >
            + Groupe
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-500"
            aria-label="Supprimer le groupe"
          >
            <Trash2 size={15} strokeWidth={2} aria-hidden />
          </button>
        </div>
      </div>

      {group.children.length === 0 ? (
        <div className="rounded-lg bg-slate-200/70 px-3 py-6 text-center text-sm text-slate-600">
          Appuyez sur le plus pour ajouter des conditions au groupe
        </div>
      ) : (
        <div className="flex gap-3">
          {group.children.length > 1 ? (
            <JoinSelect
              value={group.join}
              onChange={(join) => onChange({ ...group, join })}
            />
          ) : null}
          <div className="min-w-0 flex-1 space-y-3">
            {group.children.map((child) =>
              child.type === 'condition' ? (
                <ConditionRow
                  key={child.id}
                  condition={child}
                  questions={questions}
                  pages={pages}
                  calculations={calculations}
                  excludeFieldId={excludeFieldId}
                  allowedKinds={allowedKinds}
                  onChange={(patch) =>
                    patchChild(child.id, (current) =>
                      current.type === 'condition' ? { ...current, ...patch } : current,
                    )
                  }
                  onRemove={() =>
                    onChange({
                      ...group,
                      children: group.children.filter((item) => item.id !== child.id),
                    })
                  }
                />
              ) : (
                <GroupCard
                  key={child.id}
                  group={child}
                  questions={questions}
                  pages={pages}
                  calculations={calculations}
                  excludeFieldId={excludeFieldId}
                  allowedKinds={allowedKinds}
                  onChange={(next) =>
                    patchChild(child.id, () => next)
                  }
                  onRemove={() =>
                    onChange({
                      ...group,
                      children: group.children.filter((item) => item.id !== child.id),
                    })
                  }
                />
              ),
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function ConditionalLogicBuilder({
  open,
  onClose,
  logic,
  onChange,
  questions,
  pages,
  calculations = [],
  excludeFieldId = null,
  anchorRef,
  allowedKinds,
  title,
}: ConditionalLogicBuilderProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [pos, setPos] = useState({ top: 0, left: 0, width: 480 })
  const [draft, setDraft] = useState<VisibilityGroup>(() => logic ?? createVisibilityGroup())

  useEffect(() => {
    if (open) setDraft(logic ?? createVisibilityGroup())
  }, [open])

  useEffect(() => {
    if (!open) return
    function place() {
      const rect = anchorRef.current?.getBoundingClientRect()
      const width = Math.min(560, Math.max(360, window.innerWidth - 32))
      let left = (rect?.left ?? 24) - width + (rect?.width ?? 0)
      if (left < 16) left = 16
      if (left + width > window.innerWidth - 16) left = Math.max(16, window.innerWidth - width - 16)
      let top = (rect?.bottom ?? 80) + 8
      const estimatedH = 160
      if (top + estimatedH > window.innerHeight - 16) {
        top = Math.max(16, (rect?.top ?? estimatedH) - estimatedH)
      }
      setPos({ top, left, width })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchorRef, open])

  useEffect(() => {
    if (!open) return
    function onDoc(event: MouseEvent) {
      const target = event.target as Node
      if (panelRef.current?.contains(target)) return
      if (anchorRef.current?.contains(target)) return
      // Pickers / menus opérateurs (portails hors du panel).
      if (
        target instanceof Element &&
        target.closest('[data-conditional-logic-builder]')
      ) {
        return
      }
      onClose()
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    const timer = window.setTimeout(() => {
      document.addEventListener('mousedown', onDoc)
    }, 0)
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('keydown', onKey)
    }
  }, [anchorRef, onClose, open])

  const root = draft
  const hasRules = root.children.length > 0

  function commit(next: VisibilityGroup) {
    setDraft(next)
    onChange(next.children.length === 0 ? null : next)
  }

  function addCondition() {
    commit({ ...root, children: [...root.children, createVisibilityCondition()] })
  }

  function addGroup() {
    commit({ ...root, children: [...root.children, createVisibilityGroup()] })
  }

  if (!open) return null

  const body = !hasRules ? (
    <p className="px-4 py-4 text-center text-sm text-slate-500">
      Aucune condition n&apos;a encore été spécifiée.
    </p>
  ) : (
    <div className="flex gap-2 px-3 py-3">
      {root.children.length > 1 ? (
        <JoinSelect value={root.join} onChange={(join) => commit({ ...root, join })} />
      ) : null}
      <div className="min-w-0 flex-1 space-y-2">
        {root.children.map((child) =>
          child.type === 'condition' ? (
            <ConditionRow
              key={child.id}
              condition={child}
              questions={questions}
              pages={pages}
              calculations={calculations}
              excludeFieldId={excludeFieldId}
              allowedKinds={allowedKinds}
              onChange={(patch) =>
                commit({
                  ...root,
                  children: root.children.map((item) =>
                    item.id === child.id && item.type === 'condition'
                      ? { ...item, ...patch }
                      : item,
                  ),
                })
              }
              onRemove={() =>
                commit({
                  ...root,
                  children: root.children.filter((item) => item.id !== child.id),
                })
              }
            />
          ) : (
            <GroupCard
              key={child.id}
              group={child}
              questions={questions}
              pages={pages}
              calculations={calculations}
              excludeFieldId={excludeFieldId}
              allowedKinds={allowedKinds}
              onChange={(next) =>
                commit({
                  ...root,
                  children: root.children.map((item) => (item.id === child.id ? next : item)),
                })
              }
              onRemove={() =>
                commit({
                  ...root,
                  children: root.children.filter((item) => item.id !== child.id),
                })
              }
            />
          ),
        )}
      </div>
    </div>
  )

  return createPortal(
    <div
      ref={panelRef}
      data-conditional-logic-builder
      data-form-settings-panel
      data-ending-settings-panel
      className="fixed z-[90] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: '70vh' }}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Logique conditionnelle'}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      {title ? (
        <div className="border-b border-slate-100 px-4 py-3">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
        </div>
      ) : null}
      <div className="max-h-[min(50vh,420px)] overflow-y-auto">{body}</div>
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-3 py-2.5">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={addCondition}
            className="text-sm font-semibold text-[#2563eb] hover:underline"
          >
            + Ajouter une condition
          </button>
          <button
            type="button"
            onClick={addGroup}
            className="text-sm font-semibold text-[#2563eb] hover:underline"
          >
            + Ajouter un groupe de conditions
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          Fait
        </button>
      </div>
    </div>,
    document.body,
  )
}
