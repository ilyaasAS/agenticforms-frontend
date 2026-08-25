import { UserPlus } from 'lucide-react'
import {
  addInvitedGuestFromInputs,
  guestInviteLabel,
  type InvitedGuest,
} from './guestInviteHelpers'

type GuestInvitesSectionProps = {
  interactive?: boolean
  invitedGuests: InvitedGuest[]
  inviteName: string
  inviteEmail: string
  onInviteNameChange: (value: string) => void
  onInviteEmailChange: (value: string) => void
  onInvitedGuestsChange: (guests: InvitedGuest[]) => void
  onError?: (message: string | null) => void
}

export function GuestInvitesSection({
  interactive = true,
  invitedGuests,
  inviteName,
  inviteEmail,
  onInviteNameChange,
  onInviteEmailChange,
  onInvitedGuestsChange,
  onError,
}: GuestInvitesSectionProps) {
  function handleAdd() {
    const result = addInvitedGuestFromInputs(invitedGuests, inviteName, inviteEmail)
    if (result.error) {
      onError?.(result.error)
      return
    }
    onError?.(null)
    onInvitedGuestsChange(result.guests)
    onInviteNameChange('')
    onInviteEmailChange('')
  }

  return (
    <div className="space-y-2">
      <div>
        <span className="mb-1 block text-xs font-medium text-slate-600">Ajouter des invités</span>
        <p className="mb-2 text-xs text-slate-500">
          L’e-mail est obligatoire pour envoyer l’invitation.
        </p>
        <div className="space-y-2">
          <input
            readOnly={!interactive}
            value={interactive ? inviteName : ''}
            onChange={(event) => onInviteNameChange(event.target.value)}
            placeholder="Prénom"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 caret-slate-900 outline-none placeholder:text-slate-400"
          />
          <div className="flex gap-2">
            <input
              readOnly={!interactive}
              type="email"
              value={interactive ? inviteEmail : ''}
              onChange={(event) => onInviteEmailChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  handleAdd()
                }
              }}
              placeholder="E-mail de l’invité"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 caret-slate-900 outline-none placeholder:text-slate-400"
            />
            <button
              type="button"
              disabled={!interactive}
              onClick={handleAdd}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-[#006BFF] disabled:opacity-50"
            >
              <UserPlus size={15} aria-hidden />
              Ajouter
            </button>
          </div>
        </div>
      </div>
      {invitedGuests.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {invitedGuests.map((guest) => (
            <button
              key={guest.email}
              type="button"
              disabled={!interactive}
              onClick={() =>
                onInvitedGuestsChange(invitedGuests.filter((item) => item.email !== guest.email))
              }
              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 disabled:opacity-50"
            >
              {guestInviteLabel(guest)} ×
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
