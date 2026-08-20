import { useEffect, useRef, useState } from 'react'
import { ChevronDown, RefreshCw, User, Users } from 'lucide-react'
import type { SchedulingMeetingType } from './schedulingMeta'

export const MEETING_TYPES: { id: SchedulingMeetingType; label: string; hint: string }[] = [
  { id: 'one-on-one', label: 'Tête-à-tête', hint: 'Un hôte et un invité' },
  { id: 'group', label: 'Réunion de groupe', hint: 'Un hôte, plusieurs invités' },
  { id: 'collective', label: 'Réunion collective', hint: 'Plusieurs hôtes et un invité' },
  { id: 'round-robin', label: 'Round robin', hint: 'Un hôte choisi parmi le groupe' },
]

export function MeetingTypeIcon({ type }: { type: SchedulingMeetingType }) {
  if (type === 'group') {
    return <Users size={16} className="shrink-0 text-slate-500" aria-hidden />
  }
  if (type === 'collective') {
    return <Users size={16} className="shrink-0 text-slate-500" aria-hidden />
  }
  if (type === 'round-robin') {
    return <RefreshCw size={16} className="shrink-0 text-slate-500" aria-hidden />
  }
  return <User size={16} className="shrink-0 text-slate-500" aria-hidden />
}

type MeetingTypeSelectProps = {
  value: SchedulingMeetingType
  onChange: (next: SchedulingMeetingType) => void
}

export function MeetingTypeSelect({ value, onChange }: MeetingTypeSelectProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const selected = MEETING_TYPES.find((item) => item.id === value)

  useEffect(() => {
    if (!open) return
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <span className="mb-1.5 block text-sm font-medium text-slate-800">Type d’événement</span>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-sm outline-none"
      >
        {selected ? <MeetingTypeIcon type={selected.id} /> : null}
        <span className="min-w-0 flex-1 truncate text-slate-800">
          {selected?.label ?? 'Type d’événement'}
        </span>
        <ChevronDown size={16} className="shrink-0 text-slate-400" aria-hidden />
      </button>
      {selected ? <p className="mt-1 text-xs text-slate-500">{selected.hint}</p> : null}
      {open ? (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {MEETING_TYPES.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(item.id)
                  setOpen(false)
                }}
                className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                  item.id === value ? 'bg-slate-100' : ''
                }`}
              >
                <MeetingTypeIcon type={item.id} />
                <span>
                  <span className="block text-slate-800">{item.label}</span>
                  <span className="block text-[11px] text-slate-500">{item.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
