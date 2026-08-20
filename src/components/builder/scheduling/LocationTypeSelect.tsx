import { useEffect, useRef, useState } from 'react'
import { ChevronDown, HelpCircle, Lock, MapPin, PhoneIncoming, PhoneOutgoing, SquarePen, X } from 'lucide-react'
import { NATIVE_LOCATION_OPTIONS, type NativeLocationType } from './schedulingMeta'

function ZoomLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden>
      <rect width="24" height="24" rx="5" fill="#2D8CFF" />
      <path
        fill="#fff"
        d="M6.2 8.8h6.4c.7 0 1.3.6 1.3 1.3v4.8H7.8c-.9 0-1.6-.7-1.6-1.6V8.8zm8.4 1.3 3.6-1.8v7.4l-3.6-1.8v-3.8z"
      />
    </svg>
  )
}

function TeamsLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden>
      <rect width="24" height="24" rx="5" fill="#5059C9" />
      <circle cx="16.2" cy="7.6" r="2.1" fill="#7B83EB" />
      <path fill="#7B83EB" d="M14.2 11.2c1.8 0 3.3 1.1 3.3 2.8v2.4h-4.6v-5.2h1.3z" />
      <path fill="#fff" d="M5.4 6.8h7.4v10.4H9V11H5.4z" />
    </svg>
  )
}

function GoogleMeetLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden>
      <path fill="#00832d" d="M17 12.2V8.4L21 6v12l-4-2.4v-3.4z" />
      <path fill="#0066da" d="M3 8.2h10.4A1.8 1.8 0 0 1 15.2 10v8.2H4.8A1.8 1.8 0 0 1 3 16.4V8.2z" />
      <path fill="#e94235" d="M3 8.2 7.2 5h8.4L17 8.4H3z" />
      <path fill="#ffba00" d="M15.2 10v8.2H8.8L15.2 10z" />
    </svg>
  )
}

export function LocationTypeIcon({ type }: { type: NativeLocationType }) {
  switch (type) {
    case 'in_person':
      return <MapPin size={16} className="shrink-0 text-[#2563eb]" fill="currentColor" aria-hidden />
    case 'invitee_phone':
      return <PhoneOutgoing size={16} className="shrink-0 text-[#2563eb]" aria-hidden />
    case 'organizer_phone':
      return <PhoneIncoming size={16} className="shrink-0 text-[#2563eb]" aria-hidden />
    case 'zoom':
      return <ZoomLogo />
    case 'teams':
      return <TeamsLogo />
    case 'google_meet':
      return <GoogleMeetLogo />
    case 'custom':
      return <SquarePen size={16} className="shrink-0 text-slate-500" aria-hidden />
    default:
      return null
  }
}

type LocationTypeSelectProps = {
  value: NativeLocationType
  onChange: (next: NativeLocationType) => void
  hideLabel?: boolean
}

export function LocationTypeSelect({ value, onChange, hideLabel = false }: LocationTypeSelectProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const selected = NATIVE_LOCATION_OPTIONS.find((item) => item.id === value)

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
      {hideLabel ? null : (
        <span className="mb-1.5 flex items-center gap-1 text-sm font-medium text-slate-800">
          Lieu de réunion
          <HelpCircle size={13} className="text-slate-400" aria-hidden />
        </span>
      )}
      <div className="flex items-center rounded-lg border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left text-sm outline-none"
        >
          {selected ? (
            <>
              <LocationTypeIcon type={selected.id} />
              <span className="min-w-0 flex-1 truncate text-slate-800">{selected.label}</span>
            </>
          ) : (
            <span className="min-w-0 flex-1 text-slate-400">Ajouter un lieu de réunion</span>
          )}
        </button>
        {selected ? (
          <button
            type="button"
            aria-label="Effacer le lieu"
            onClick={() => {
              onChange('')
              setOpen(false)
            }}
            className="flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={12} />
          </button>
        ) : null}
        <button
          type="button"
          aria-label="Ouvrir la liste des lieux"
          onClick={() => setOpen((current) => !current)}
          className="px-2 py-2.5 text-slate-400 hover:text-slate-600"
        >
          <ChevronDown size={16} aria-hidden />
        </button>
      </div>
      {open ? (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {NATIVE_LOCATION_OPTIONS.map((item) => {
            const comingSoon = item.id === 'zoom' || item.id === 'teams'
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={comingSoon}
                  onClick={() => {
                    if (comingSoon) return
                    onChange(item.id)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm ${
                    comingSoon
                      ? 'cursor-not-allowed text-slate-400'
                      : `hover:bg-slate-50 ${item.id === value ? 'bg-slate-100' : ''}`
                  }`}
                >
                  <LocationTypeIcon type={item.id} />
                  <span className={comingSoon ? 'text-slate-500' : 'text-slate-800'}>{item.label}</span>
                  {comingSoon ? (
                    <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                      <Lock size={11} aria-hidden />
                      Bientôt disponible
                    </span>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
