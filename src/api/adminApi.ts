import { apiRequest } from './client'

export type AdminUser = {
  id: number
  email: string
  fullName: string | null
  role: 'ROLE_USER' | 'ROLE_ADMIN' | string
  blocked: boolean
  emailVerified: boolean
  createdAt: string
}

export type AdminForm = {
  id: number
  title: string
  status: string
  blocked: boolean
  workspaceId: number | null
  workspaceName: string | null
  ownerId: number | null
  ownerEmail: string | null
  ownerName: string | null
  createdAt: string
  updatedAt: string
}

export function listAdminUsers(): Promise<AdminUser[]> {
  return apiRequest<AdminUser[]>('/v1/admin/users')
}

export function createAdminUser(payload: {
  email: string
  password: string
  firstName?: string
  lastName?: string
  role: 'ROLE_USER' | 'ROLE_ADMIN'
}): Promise<AdminUser> {
  return apiRequest<AdminUser>('/v1/admin/users', {
    method: 'POST',
    body: payload,
  })
}

export function updateAdminUser(
  id: number,
  payload: { role?: 'ROLE_USER' | 'ROLE_ADMIN'; blocked?: boolean },
): Promise<AdminUser> {
  return apiRequest<AdminUser>(`/v1/admin/users/${id}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteAdminUser(id: number): Promise<void> {
  return apiRequest<void>(`/v1/admin/users/${id}`, { method: 'DELETE' })
}

export function listAdminForms(): Promise<AdminForm[]> {
  return apiRequest<AdminForm[]>('/v1/admin/forms')
}

export function setAdminFormBlocked(id: number, blocked: boolean): Promise<AdminForm> {
  return apiRequest<AdminForm>(`/v1/admin/forms/${id}`, {
    method: 'PATCH',
    body: { blocked },
  })
}

export function deleteAdminForm(id: number): Promise<void> {
  return apiRequest<void>(`/v1/admin/forms/${id}`, { method: 'DELETE' })
}
