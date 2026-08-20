export type InvitedGuest = {
  name: string
  email: string
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function guestInviteLabel(guest: InvitedGuest): string {
  return guest.name.trim() ? `${guest.name.trim()} (${guest.email})` : guest.email
}

export function mergeInvitedGuests(current: InvitedGuest[], guest: InvitedGuest): InvitedGuest[] {
  if (current.some((item) => item.email === guest.email)) return current
  return [...current, guest]
}

export function resolveInvitedGuestsForBooking(
  invitedGuests: InvitedGuest[],
  inviteName: string,
  inviteEmail: string,
): { guests: InvitedGuest[]; error: string | null } {
  const pendingName = inviteName.trim()
  const pendingEmail = inviteEmail.trim().toLowerCase()
  if (!pendingName && !pendingEmail) {
    return { guests: invitedGuests, error: null }
  }
  if (pendingName && !pendingEmail) {
    return {
      guests: invitedGuests,
      error: 'Indiquez l’e-mail de l’invité pour envoyer l’invitation.',
    }
  }
  if (!isValidEmail(pendingEmail)) {
    return { guests: invitedGuests, error: 'E-mail invité invalide.' }
  }
  const pendingGuest: InvitedGuest = {
    name: pendingName,
    email: pendingEmail,
  }
  return {
    guests: mergeInvitedGuests(invitedGuests, pendingGuest),
    error: null,
  }
}

export function guestInvitesPayload(guests: InvitedGuest[]) {
  return guests.map((guest) => ({
    email: guest.email,
    ...(guest.name.trim() ? { name: guest.name.trim() } : {}),
  }))
}

export function addInvitedGuestFromInputs(
  invitedGuests: InvitedGuest[],
  inviteName: string,
  inviteEmail: string,
): { guests: InvitedGuest[]; error: string | null } {
  const name = inviteName.trim()
  const email = inviteEmail.trim().toLowerCase()
  if (!email) {
    return { guests: invitedGuests, error: 'Indiquez l’e-mail de l’invité.' }
  }
  if (!isValidEmail(email)) {
    return { guests: invitedGuests, error: 'E-mail invité invalide.' }
  }
  return {
    guests: mergeInvitedGuests(invitedGuests, { name, email }),
    error: null,
  }
}
