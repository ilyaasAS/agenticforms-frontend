/** Enrichissement A — contact connu (session / compte), sans API tierce. */

export type ContactEnrichment = {
  name?: string | null
  email?: string | null
  phone?: string | null
  company?: string | null
}

type ContactProfileLike = {
  email?: string | null
  fullName?: string | null
}

export function contactFromProfile(
  profile: ContactProfileLike | null | undefined,
): ContactEnrichment | undefined {
  if (!profile) return undefined
  const email = profile.email?.trim() || null
  const name = profile.fullName?.trim() || null
  if (!email && !name) return undefined
  return {
    name,
    email,
    phone: null,
    company: null,
  }
}

export function contactEnrichmentToRecord(
  contact: ContactEnrichment | undefined,
): Record<string, string | null | undefined> | undefined {
  if (!contact) return undefined
  return {
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    company: contact.company,
  }
}
