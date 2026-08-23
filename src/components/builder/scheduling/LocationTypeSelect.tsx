import { useEffect, useRef, useState } from 'react'
import { ChevronDown, HelpCircle, Lock, MapPin, PhoneIncoming, PhoneOutgoing, SquarePen, X } from 'lucide-react'
import { GoogleMeetLogo, MicrosoftTeamsLogo, ZoomLogo } from '../../brand/brandLogos'
import { NATIVE_LOCATION_OPTIONS, type NativeLocationType } from './schedulingMeta'

export function LocationTypeIcon({ type }: { type: NativeLocationType }) {
  switch (type) {
    case 'in_person':
      return <MapPin size={16} className="shrink-0 text-[#2563eb]" fill="currentColor" aria-hidden />
    case 'invitee_phone':
      return <PhoneOutgoing size={16} className="shrink-0 text-[#2563eb]" aria-hidden />
    case 'organizer_phone':
      return <PhoneIncoming size={16} className="shrink-0 text-[#2563eb]" aria-hidden />
    case 'zoom':
      return <ZoomLogo className="h-4 w-4 shrink-0" />
    case 'teams':
      return <MicrosoftTeamsLogo className="h-4 w-4 shrink-0" />
    case 'google_meet':
      return <GoogleMeetLogo className="h-4 w-4 shrink-0" />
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
