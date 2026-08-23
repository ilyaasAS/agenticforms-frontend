import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Calendar, ChevronDown, HelpCircle, Mail, PenLine, Radio, Settings, SlidersHorizontal, User, Users, X } from 'lucide-react'
import { NativeAvatarModal, NativeAvatarPreview } from './NativeAvatarModal'
import { LocationTypeSelect } from './LocationTypeSelect'
import { MeetingTypeSelect } from './MeetingTypeSelect'
import { CollectiveHostsSection, RoundRobinHostsSection } from './HostsPanel'
import { calendarConnectedMembers } from './schedulingMembers'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import { TemplateReferenceButton } from '../logic/TemplateReferenceButton'
import { LogicReferencePicker } from '../logic/LogicReferencePicker'
import { tokenDisplayLabel } from '../logic/templateTokenPills'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'
import { useAuth } from '../../../auth/AuthContext'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import {
  NATIVE_BUFFER_OPTIONS,
  NATIVE_DURATIONS,
  NATIVE_INCREMENT_OPTIONS,
  schedulingHostLabel,
  type NativeBookTiming,
  type SchedulingMeta,
} from './schedulingMeta'
import { parseAvailabilitySchedules } from './schedulingAvailability'
import type { SchedulingSettingsTab } from './SchedulingSettingsModal'
import { ElementsPanel } from '../elements/ElementsPanel'
import { GoogleCalendarLogo } from '../../brand/brandLogos'
import { BOOKING_PAGE_FIELD_SECTIONS, type CatalogElement } from '../elements/elementCatalog'

type NativeSchedulingSettingsPanelProps = {
  meta: SchedulingMeta
  organizerLabel: string
  calendarEmail?: string
  onChange: (patch: Partial<SchedulingMeta>) => void
  onOpenSchedulingSettings: (tab: SchedulingSettingsTab) => void
  onClose?: () => void
  /** Panneau fixé à gauche (calendrier natif) — pas de bouton fermer */
  docked?: boolean
  activeTab?: 'event' | 'booking'
  onTabChange?: (tab: 'event' | 'booking') => void
  prefillOptions?: { id: string; label: string }[]
  formId?: number
  onInsertBookingField?: (element: CatalogElement) => void
}

function Toggle({
  checked,
  onChange,
  label,
  description,
  hint,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  description?: string
  hint?: string
}) {
  return (
    <label className="flex items-start justify-between gap-3 py-2">
      <span>
        <span className="flex items-center gap-1 text-sm font-medium text-slate-800">
          {label}
          {hint ? (
            <span className="inline-flex text-slate-400" title={hint}>
              <HelpCircle size={13} aria-label={hint} />
            </span>
          ) : null}
        </span>
        {description ? (
          <span className="mt-0.5 block text-xs text-slate-500">{description}</span>
        ) : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-[#006BFF]' : 'bg-slate-200'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </button>
    </label>
  )
}

function Section({
  title,
  open,
  onToggle,
  icon,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  icon?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="border-b border-slate-100">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          {icon}
          {title}
        </span>
        <ChevronDown
          size={16}
          className={`text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? <div className="space-y-3 pb-4">{children}</div> : null}
    </section>
  )
}


function SettingCard({
  title,
  description,
  checked,
  onChange,
  children,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (value: boolean) => void
  children?: ReactNode
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <Toggle checked={checked} onChange={onChange} label={title} description={description} />
      {checked && children ? <div className="pb-1">{children}</div> : null}
    </div>
  )
}

function PrefillReferenceSelect({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (token: string) => void
}) {
  const { questions, form } = useFormEditor()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)

  let display = 'Sélectionner…'
  if (value.trim()) {
    if (/^\d+$/.test(value.trim())) {
      display =
        questions.find((item) => String(item.id_question) === value.trim())?.texte_question?.trim() ||
        value
    } else {
      const inner = value.replace(/^\{\{\s*/, '').replace(/\s*\}\}$/, '')
      display = tokenDisplayLabel(inner, {
        questions,
        calculations: form.calculations,
      })
    }
  }

  return (
    <div className="mt-3 block">
      <span className="mb-1.5 flex items-center gap-1 text-sm font-medium text-slate-800">
        {label}
        <HelpCircle size={13} className="text-slate-400" aria-hidden />
      </span>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-sm outline-none hover:border-slate-300"
      >
        <span className={value.trim() ? 'truncate text-slate-800' : 'text-slate-400'}>{display}</span>
        <ChevronDown size={16} className="shrink-0 text-slate-400" aria-hidden />
      </button>
      <LogicReferencePicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(item) => onChange(item.insertText)}
        questions={questions}
        pages={form.pages}
        calculations={form.calculations}
        anchorRef={buttonRef}
      />
    </div>
  )
}

function PlanificationGlyph() {
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#e8f0fe] text-[#1a73e8]">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
        <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M4 9h16M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export function NativeSchedulingSettingsPanel({
  meta,
  organizerLabel,
  calendarEmail,
  onChange,
  onOpenSchedulingSettings,
  onClose,
  docked = false,
  activeTab: controlledTab,
  onTabChange,
  formId,
  onInsertBookingField,
}: NativeSchedulingSettingsPanelProps) {
  const { questions, form } = useFormEditor()
  const { user } = useAuth()
  const { members, isMembersLoading, refreshMembers } = useWorkspace()
  const hostMembers = calendarConnectedMembers(members)
  const bookDescRef = useRef<HTMLTextAreaElement | null>(null)
  const [internalTab, setInternalTab] = useState<'event' | 'booking'>('event')
  const tab = controlledTab ?? internalTab
  function setTab(next: 'event' | 'booking') {
    if (onTabChange) onTabChange(next)
    else setInternalTab(next)
  }
  const [openGeneral, setOpenGeneral] = useState(true)
  const [openOrganizer, setOpenOrganizer] = useState(true)
  const [openAvailability, setOpenAvailability] = useState(false)
  const [openNotifications, setOpenNotifications] = useState(false)
  const [openAdvanced, setOpenAdvanced] = useState(false)
  const [openBookingAdvanced, setOpenBookingAdvanced] = useState(true)
  const availabilitySchedules = parseAvailabilitySchedules(meta.availabilitySchedules)
  const [openDisplay, setOpenDisplay] = useState(true)
  const [openGuests, setOpenGuests] = useState(true)
  const [descModalOpen, setDescModalOpen] = useState(false)
  const [descDraft, setDescDraft] = useState(meta.bookingDescription)
  const [bookDescModalOpen, setBookDescModalOpen] = useState(false)
  const [bookDescDraft, setBookDescDraft] = useState(meta.bookingDescription)
  const [avatarModalOpen, setAvatarModalOpen] = useState(false)

  function applyOrganizer(userId: string) {
    const member = members.find((item) => String(item.userId) === userId)
    if (!member) return
    onChange({
      organizer: schedulingHostLabel(member.fullName, member.email),
      organizerId: String(member.userId),
      additionalHostId:
        meta.additionalHostId === String(member.userId) ? '' : meta.additionalHostId,
    })
  }
  const avatarLabel =
    meta.avatarMode === 'custom' && meta.avatarCustomName.trim()
      ? meta.avatarCustomName.trim()
      : organizerLabel || 'Organisateur'
  const organizerDisplayLabel = avatarLabel

  const selectedOrganizerId = (() => {
    if (meta.organizerId && members.some((member) => String(member.userId) === meta.organizerId)) {
      return meta.organizerId
    }
    const byName = members.find(
      (member) => schedulingHostLabel(member.fullName, member.email) === meta.organizer.trim(),
    )
    if (byName) return String(byName.userId)
    const self = members.find((member) => member.userId === user?.id)
    if (self) return String(self.userId)
    return members[0] ? String(members[0].userId) : ''
  })()

  useEffect(() => {
    if (members.length === 0) return
    const alreadySet =
      Boolean(meta.organizerId) &&
      Boolean(meta.organizer.trim()) &&
      members.some((member) => String(member.userId) === meta.organizerId)
    if (alreadySet) return
    const selected = members.find((member) => String(member.userId) === selectedOrganizerId)
    if (!selected) return
    onChange({
      organizer: schedulingHostLabel(selected.fullName, selected.email),
      organizerId: String(selected.userId),
    })
  }, [
    members,
    meta.organizer,
    meta.organizerId,
    onChange,
    selectedOrganizerId,
  ])

  return (
    <aside
      data-form-settings-panel
      className={`relative flex h-full flex-col bg-white ${
        docked ? 'w-full' : 'w-[340px] shrink-0 border-l border-slate-200'
      }`}
    >
      <header className="border-b border-slate-100 px-4 py-3">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <PlanificationGlyph />
            <p className="text-sm font-semibold text-slate-900">Planification</p>
          </div>
          {!docked && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={16} />
            </button>
          ) : null}
        </div>
        <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab('event')}
            className={`flex-1 rounded-md px-2 py-1.5 ${
              tab === 'event' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            Paramètres de l’événement
          </button>
          <button
            type="button"
            onClick={() => setTab('booking')}
            className={`flex-1 rounded-md px-2 py-1.5 ${
              tab === 'booking' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            Page de réservation
          </button>
        </div>
      </header>

      {tab === 'booking' ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
          <Section title="Affichage" open={openDisplay} onToggle={() => setOpenDisplay((v) => !v)}>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-800">Avatar</span>
              <button
                type="button"
                onClick={() => setAvatarModalOpen(true)}
                className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-left hover:bg-slate-50"
              >
                <NativeAvatarPreview
                  customMode={meta.avatarMode === 'custom'}
                  imageUrl={meta.avatarImageUrl}
                />
                <span className="min-w-0 flex-1 truncate text-sm text-slate-500">
                  {avatarLabel}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-[#1a73e8]">
                  <PenLine size={13} aria-hidden />
                  Personnaliser
                </span>
              </button>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-800">Description</span>
              <button
                type="button"
                onClick={() => {
                  setBookDescDraft(meta.bookingDescription)
                  setBookDescModalOpen(true)
                }}
                className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm text-[#1a73e8] hover:bg-slate-50"
              >
                <span className="text-slate-400" aria-hidden>
                  ≡
                </span>
                {meta.bookingDescription.trim() ? 'Modifier la description' : 'Ajouter une description'}
              </button>
            </div>

            <SettingsReferenceField
              label="Texte du bouton de réservation"
              value={meta.bookingButtonText}
              onChange={(value) => onChange({ bookingButtonText: value })}
              placeholder="Réserver"
              live
            />
          </Section>

          <section className="border-b border-slate-100 pb-4">
            <p className="py-3 text-sm font-semibold text-slate-900">Champs</p>
            <ElementsPanel
              embedded
              excludePageFeatures
              elementSections={BOOKING_PAGE_FIELD_SECTIONS}
              onInsert={(element) => onInsertBookingField?.(element)}
            />
          </section>

          <Section title="Invités" open={openGuests} onToggle={() => setOpenGuests((v) => !v)}>
            <Toggle
              checked={meta.allowGuests}
              onChange={(value) => onChange({ allowGuests: value })}
              label="Autoriser l’invitation d’invités ?"
            />
          </Section>

          <section className="border-b border-slate-100">
            <button
              type="button"
              onClick={() => setOpenBookingAdvanced((v) => !v)}
              className="flex w-full items-center justify-between py-3 text-left"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Settings size={15} className="text-slate-400" aria-hidden />
                Avancé
              </span>
              <ChevronDown
                size={16}
                className={`text-slate-400 transition ${openBookingAdvanced ? 'rotate-180' : ''}`}
              />
            </button>
            {openBookingAdvanced ? (
              <div className="space-y-3 pb-4">
                <div className="rounded-xl border border-slate-200 px-3 py-3">
                  <Toggle
                    checked={meta.prefillEnabled}
                    onChange={(value) => onChange({ prefillEnabled: value })}
                    label="Pré-remplir les champs"
                    description="À partir des saisies précédentes"
                  />
                  <PrefillReferenceSelect
                    label="E-mail du répondant"
                    value={meta.prefillEmail}
                    onChange={(token) => onChange({ prefillEmail: token })}
                  />
                  <PrefillReferenceSelect
                    label="Nom du répondant"
                    value={meta.prefillName}
                    onChange={(token) => onChange({ prefillName: token })}
                  />
                </div>
              </div>
            ) : null}
          </section>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-2">
          <Section
            title="Général"
            icon={<Settings size={15} className="text-slate-400" aria-hidden />}
            open={openGeneral}
            onToggle={() => setOpenGeneral((v) => !v)}
          >
            <MeetingTypeSelect
              value={meta.meetingType}
              onChange={(meetingType) => onChange({ meetingType })}
            />

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">Titre</span>
              <input
                value={meta.eventName}
                onChange={(event) => onChange({ eventName: event.target.value })}
                placeholder="Réunion de 30 min"
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">Durée</span>
              <select
                value={meta.durationLabel}
                onChange={(event) => {
                  const next = event.target.value
                  const patch: Partial<SchedulingMeta> = { durationLabel: next }
                  const oldMinutes = meta.durationLabel.match(/(\d+)/)?.[1]
                  const newMinutes = next.match(/(\d+)/)?.[1]
                  if (oldMinutes && newMinutes) {
                    const defaultTitle = `${oldMinutes} min meeting`
                    if (!meta.eventName.trim() || meta.eventName.trim() === defaultTitle) {
                      patch.eventName = `${newMinutes} min meeting`
                    }
                  }
                  onChange(patch)
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
              >
                {NATIVE_DURATIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            {meta.meetingType !== 'round-robin' ? (
              <>
                <LocationTypeSelect
                  value={meta.locationType}
                  onChange={(locationType) =>
                    onChange({
                      locationType,
                      location:
                        locationType === 'custom' || locationType === 'in_person'
                          ? meta.location
                          : '',
                    })
                  }
                />

                {meta.locationType === 'in_person' ? (
                  <SettingsReferenceField
                    label="Adresse"
                    value={meta.location}
                    onChange={(value) => onChange({ location: value })}
                    placeholder="ex. 123 rue de la Paix"
                    live
                  />
                ) : null}

                {meta.locationType === 'custom' ? (
                  <SettingsReferenceField
                    label="Texte du lieu"
                    value={meta.location}
                    onChange={(value) => onChange({ location: value })}
                    placeholder="Texte du lieu"
                    live
                  />
                ) : null}
              </>
            ) : null}
          </Section>

          {meta.meetingType === 'group' ? (
            <Section
              title="Paramètres de groupe"
              icon={<Radio size={15} className="text-slate-400" aria-hidden />}
              open={openOrganizer}
              onToggle={() => setOpenOrganizer((v) => !v)}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Organisateur de réunion
                </span>
                <select
                  value={selectedOrganizerId}
                  onChange={(event) => applyOrganizer(event.target.value)}
                  disabled={isMembersLoading || hostMembers.length === 0}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
                >
                  {hostMembers.length === 0 ? (
                    <option value="">
                      {isMembersLoading ? 'Chargement…' : 'Aucun calendrier connecté'}
                    </option>
                  ) : (
                    hostMembers.map((member) => (
                      <option key={member.userId} value={String(member.userId)}>
                        {schedulingHostLabel(member.fullName, member.email)}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <p className="text-xs text-slate-500">
                Seuls les membres avec Google Calendar connecté peuvent être hôtes.{' '}
                <Link to="/dashboard/team" className="underline hover:text-slate-700">
                  Gérer l’équipe
                </Link>
                .
              </p>

              <label className="block">
                <span className="mb-1.5 flex items-center gap-1 text-sm font-medium text-slate-800">
                  Nombre maximal de participants par événement
                  <span
                    className="inline-flex text-slate-400"
                    title="Nombre de personnes pouvant réserver le même créneau"
                  >
                    <HelpCircle
                      size={13}
                      aria-label="Nombre de personnes pouvant réserver le même créneau"
                    />
                  </span>
                </span>
                <input
                  type="number"
                  min={1}
                  value={meta.maxParticipants}
                  onChange={(event) =>
                    onChange({
                      maxParticipants: Math.max(1, Number(event.target.value) || 1),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
                />
              </label>

              <Toggle
                checked={meta.showRemainingSpots}
                onChange={(value) => onChange({ showRemainingSpots: value })}
                label="Afficher les places restantes ?"
                hint="Affiche combien de places restent sur la page de réservation"
              />
            </Section>
          ) : meta.meetingType === 'collective' ? (
            <Section
              title="Organisateur et hôtes"
              icon={<Users size={15} className="text-slate-400" aria-hidden />}
              open={openOrganizer}
              onToggle={() => setOpenOrganizer((v) => !v)}
            >
              <CollectiveHostsSection
                members={members}
                isMembersLoading={isMembersLoading}
                organizerLabel={organizerLabel}
                selectedOrganizerId={selectedOrganizerId}
                additionalHostId={meta.additionalHostId}
                onChangeOrganizer={applyOrganizer}
                onChangeAdditionalHost={(userId) => {
                  const member = members.find((item) => String(item.userId) === userId)
                  onChange({
                    additionalHostId: userId,
                    hosts: member ? schedulingHostLabel(member.fullName, member.email) : '',
                  })
                }}
                onRefreshMembers={() => {
                  void refreshMembers()
                }}
              />
            </Section>
          ) : meta.meetingType === 'round-robin' ? (
            <Section
              title="Participants"
              icon={<Users size={15} className="text-slate-400" aria-hidden />}
              open={openOrganizer}
              onToggle={() => setOpenOrganizer((v) => !v)}
            >
              <RoundRobinHostsSection
                meta={meta}
                members={members}
                organizerLabel={organizerLabel}
                onChange={onChange}
                onRefreshMembers={() => {
                  void refreshMembers()
                }}
              />
            </Section>
          ) : (
            <Section
              title="Organisateur"
              icon={<User size={15} className="text-slate-400" aria-hidden />}
              open={openOrganizer}
              onToggle={() => setOpenOrganizer((v) => !v)}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Organisateur de la réunion
                </span>
                <select
                  value={selectedOrganizerId}
                  onChange={(event) => applyOrganizer(event.target.value)}
                  disabled={isMembersLoading || hostMembers.length === 0}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
                >
                  {hostMembers.length === 0 ? (
                    <option value="">
                      {isMembersLoading ? 'Chargement…' : 'Aucun calendrier connecté'}
                    </option>
                  ) : (
                    hostMembers.map((member) => (
                      <option key={member.userId} value={String(member.userId)}>
                        {schedulingHostLabel(member.fullName, member.email)}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <p className="text-xs text-slate-500">
                Seuls les membres avec Google Calendar connecté peuvent être hôtes.{' '}
                <Link to="/dashboard/team" className="underline hover:text-slate-700">
                  Gérer l’équipe
                </Link>
                .
              </p>
            </Section>
          )}

          <Section
            title="Disponibilité"
            icon={<Calendar size={15} className="text-slate-400" aria-hidden />}
            open={openAvailability}
            onToggle={() => setOpenAvailability((v) => !v)}
          >
            {meta.meetingType === 'one-on-one' || meta.meetingType === 'group' ? (
              <div className="flex gap-2">
                <select
                  value={
                    availabilitySchedules.some((item) => item.id === meta.availabilitySchedule)
                      ? meta.availabilitySchedule
                      : availabilitySchedules.find((item) => item.isDefault)?.id ??
                        availabilitySchedules[0]?.id
                  }
                  onChange={(event) => onChange({ availabilitySchedule: event.target.value })}
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
                >
                  {availabilitySchedules.map((schedule) => (
                    <option key={schedule.id} value={schedule.id}>
                      {schedule.name}
                      {schedule.isDefault ? ' (par défaut)' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onOpenSchedulingSettings('availability')}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <PenLine size={14} aria-hidden />
                  Modifier
                </button>
              </div>
            ) : (
              <p className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-600">
                Chaque participant peut modifier sa disponibilité par défaut utilisée{' '}
                <button
                  type="button"
                  onClick={() => onOpenSchedulingSettings('availability')}
                  className="underline hover:text-slate-800"
                >
                  ici
                </button>
                .
              </p>
            )}

            {meta.meetingType !== 'round-robin' ? (
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-slate-800">
                    Calendrier de {organizerDisplayLabel || 'l’organisateur'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenSchedulingSettings('calendars')}
                    className="text-xs font-medium text-[#006BFF] hover:underline"
                  >
                    {meta.calendarConnected ? 'Changer' : 'Connecter'}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  {meta.calendarConnected ? <GoogleCalendarLogo className="h-4 w-4" /> : null}
                  <span>{calendarEmail ?? 'Aucun calendrier connecté'}</span>
                </div>
              </div>
            ) : null}

            <SettingCard
              title="Limiter les réservations futures"
              description="Par jours ou plage de dates"
              checked={meta.limitFutureBookings}
              onChange={(value) => onChange({ limitFutureBookings: value })}
            >
              <select
                value={meta.limitFutureMode}
                onChange={(event) =>
                  onChange({
                    limitFutureMode: event.target.value as SchedulingMeta['limitFutureMode'],
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
              >
                <option value="days">Jours dans le futur</option>
                <option value="range">Plage de dates</option>
              </select>
              {meta.limitFutureMode === 'days' ? (
                <input
                  type="number"
                  min={1}
                  value={meta.limitFutureDays}
                  onChange={(event) =>
                    onChange({ limitFutureDays: Number(event.target.value) || 60 })
                  }
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
                />
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={meta.limitFutureStart}
                    onChange={(event) => onChange({ limitFutureStart: event.target.value })}
                    className="rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none"
                  />
                  <input
                    type="date"
                    value={meta.limitFutureEnd}
                    onChange={(event) => onChange({ limitFutureEnd: event.target.value })}
                    className="rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none"
                  />
                </div>
              )}
            </SettingCard>

            <SettingCard
              title="Préavis minimum"
              description="Exiger un délai avant la réservation"
              checked={meta.minNoticeEnabled}
              onChange={(value) => onChange({ minNoticeEnabled: value })}
            >
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={meta.minNoticeHours}
                  onChange={(event) =>
                    onChange({ minNoticeHours: Number(event.target.value) || 4 })
                  }
                  className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
                />
                <span className="text-sm text-slate-600">Heures</span>
              </div>
            </SettingCard>

            {meta.meetingType === 'one-on-one' ? (
              <SettingCard
                title="Limite d’événements par jour"
                description="Limiter le nombre d’événements par jour"
                checked={meta.dailyEventLimitEnabled}
                onChange={(value) => onChange({ dailyEventLimitEnabled: value })}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={meta.dailyEventLimit}
                    onChange={(event) =>
                      onChange({ dailyEventLimit: Number(event.target.value) || 1 })
                    }
                    className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
                  />
                  <span className="text-sm text-slate-600">Événements</span>
                </div>
              </SettingCard>
            ) : null}

            <SettingCard
              title="Temps tampon"
              description="Avant ou après les réservations"
              checked={meta.bufferEnabled}
              onChange={(value) => onChange({ bufferEnabled: value })}
            >
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={meta.bufferBefore}
                  onChange={(event) => onChange({ bufferBefore: event.target.value })}
                  className="rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none"
                >
                  {NATIVE_BUFFER_OPTIONS.map((item) => (
                    <option key={`before-${item}`} value={item}>
                      Avant : {item}
                    </option>
                  ))}
                </select>
                <select
                  value={meta.bufferAfter}
                  onChange={(event) => onChange({ bufferAfter: event.target.value })}
                  className="rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none"
                >
                  {NATIVE_BUFFER_OPTIONS.map((item) => (
                    <option key={`after-${item}`} value={item}>
                      Après : {item}
                    </option>
                  ))}
                </select>
              </div>
            </SettingCard>
          </Section>

          <Section
            title="Notifications"
            icon={<Mail size={15} className="text-slate-400" aria-hidden />}
            open={openNotifications}
            onToggle={() => setOpenNotifications((v) => !v)}
          >
            <Toggle
              checked={meta.reminderEmailEnabled}
              onChange={(value) => onChange({ reminderEmailEnabled: value })}
              label="E-mail de rappel"
              description="Envoyer un rappel automatique à l’invité"
            />
            {meta.reminderEmailEnabled ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={meta.reminderMinutes}
                  onChange={(event) =>
                    onChange({ reminderMinutes: Number(event.target.value) || 30 })
                  }
                  className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
                />
                <span className="text-sm text-slate-600">Minutes</span>
              </div>
            ) : null}
            <Toggle
              checked={meta.calendarInviteEnabled}
              onChange={(value) => onChange({ calendarInviteEnabled: value })}
              label="Invitations Google Calendar"
              description="Google Calendar enverra les invitations par e-mail"
            />
          </Section>

          <Section
            title="Avancé"
            icon={<SlidersHorizontal size={15} className="text-slate-400" aria-hidden />}
            open={openAdvanced}
            onToggle={() => setOpenAdvanced((v) => !v)}
          >
            <Toggle
              checked={meta.customizeGoogleEvent}
              onChange={(value) => onChange({ customizeGoogleEvent: value })}
              label="Personnaliser l’événement Google Calendar"
            />
            {meta.customizeGoogleEvent ? (
              <>
                <input
                  value={meta.googleEventTitle}
                  onChange={(event) => onChange({ googleEventTitle: event.target.value })}
                  placeholder="Titre de l’événement"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setDescDraft(meta.googleEventDescription)
                    setDescModalOpen(true)
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm text-slate-600 hover:bg-slate-50"
                >
                  {meta.googleEventDescription.trim() ? 'Modifier la description' : 'Ajouter une description'}
                </button>
              </>
            ) : null}

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">
                Incréments de début
              </span>
              <select
                value={meta.startTimeIncrement}
                onChange={(event) => onChange({ startTimeIncrement: event.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
              >
                {NATIVE_INCREMENT_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item === 'custom' ? 'Personnalisé' : `${item} mins`}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">
                Lien de partage
              </span>
              {formId ? (
                <div
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 break-all cursor-pointer hover:bg-slate-100 transition"
                  onClick={() => {
                    const url = `${window.location.origin}/t/${formId}`
                    navigator.clipboard.writeText(url).catch(() => {})
                  }}
                  title="Cliquer pour copier"
                >
                  <span className="flex-1">{`${window.location.origin}/t/${formId}`}</span>
                  <svg className="h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 italic">
                  Enregistrez le formulaire pour obtenir le lien
                </div>
              )}
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">
                Réserver l’événement
              </span>
              <select
                value={meta.bookOn}
                onChange={(event) =>
                  onChange({ bookOn: event.target.value as NativeBookTiming })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
              >
                <option value="immediately">Immédiatement</option>
                <option value="on_submit">À la soumission du formulaire</option>
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Créer l’événement calendrier quand la page courante est terminée.
              </p>
            </label>
          </Section>
        </div>
      )}

      {bookDescModalOpen
        ? createPortal(
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
                <div className="mb-1 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-slate-900">Définir la description</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Surlignez le texte pour le formater ou ajouter des liens.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBookDescModalOpen(false)}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Fermer"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="relative mt-4">
                  <textarea
                    ref={bookDescRef}
                    value={bookDescDraft}
                    onChange={(event) => setBookDescDraft(event.target.value)}
                    rows={6}
                    className="w-full rounded-xl border border-slate-200 py-3 pr-12 pl-3 text-sm outline-none focus:border-[#2563eb]"
                  />
                  <div className="absolute top-3 right-2">
                    <TemplateReferenceButton
                      onInsert={(token) => {
                        const el = bookDescRef.current
                        const value = bookDescDraft
                        if (!el) {
                          setBookDescDraft(`${value}${token}`)
                          return
                        }
                        const start = el.selectionStart ?? value.length
                        const end = el.selectionEnd ?? value.length
                        const next = `${value.slice(0, start)}${token}${value.slice(end)}`
                        setBookDescDraft(next)
                        requestAnimationFrame(() => {
                          el.focus()
                          const caret = start + token.length
                          el.setSelectionRange(caret, caret)
                        })
                      }}
                      questions={questions}
                      pages={form.pages}
                      calculations={form.calculations}
                    />
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ bookingDescription: bookDescDraft })
                      setBookDescModalOpen(false)
                    }}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                  >
                    Terminé
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {descModalOpen ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/25 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">Description</p>
              <button
                type="button"
                onClick={() => setDescModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <textarea
              value={descDraft}
              onChange={(event) => setDescDraft(event.target.value)}
              rows={5}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
            />
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onChange({ googleEventDescription: descDraft })
                  setDescModalOpen(false)
                }}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
              >
                Terminé
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <NativeAvatarModal
        open={avatarModalOpen}
        organizerLabel={organizerLabel}
        mode={meta.avatarMode}
        customName={meta.avatarCustomName}
        imageUrl={meta.avatarImageUrl}
        onClose={() => setAvatarModalOpen(false)}
        onSave={(next) => {
          onChange({
            avatarMode: next.mode,
            avatarCustomName: next.customName,
            avatarImageUrl: next.imageUrl,
          })
          setAvatarModalOpen(false)
        }}
      />
    </aside>
  )
}
