import { apiRequest } from './client'

export type ContactPayload = {
  name: string
  email: string
  subject: string
  message: string
}

export type MessageResponse = {
  message: string
}

export type ContactMessage = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  createdAt: string
  status: 'NEW' | 'READ' | 'ARCHIVED' | string
}

/** Envoie un message Contact — persisté en MongoDB côté API. */
export function submitContact(payload: ContactPayload): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/v1/public/contact', {
    method: 'POST',
    body: payload,
    auth: false,
  })
}

export function listContactMessages(): Promise<ContactMessage[]> {
  return apiRequest<ContactMessage[]>('/v1/admin/contact-messages')
}

export function getContactMessage(id: string): Promise<ContactMessage> {
  return apiRequest<ContactMessage>(`/v1/admin/contact-messages/${id}`)
}

export function updateContactMessageStatus(
  id: string,
  status: 'NEW' | 'READ' | 'ARCHIVED',
): Promise<ContactMessage> {
  return apiRequest<ContactMessage>(`/v1/admin/contact-messages/${id}`, {
    method: 'PATCH',
    body: { status },
  })
}

export function replyToContactMessage(id: string, body: string): Promise<ContactMessage> {
  return apiRequest<ContactMessage>(`/v1/admin/contact-messages/${id}/reply`, {
    method: 'POST',
    body: { body },
  })
}

export function deleteContactMessage(id: string): Promise<void> {
  return apiRequest<void>(`/v1/admin/contact-messages/${id}`, { method: 'DELETE' })
}
