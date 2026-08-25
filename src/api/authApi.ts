import { apiRequest } from './client'
import type { AuthResponse, UserProfile } from '../auth/types'

export type Credentials = {
  email: string
  password: string
  rememberMe?: boolean
}

export function login(credentials: Credentials): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: {
      email: credentials.email,
      password: credentials.password,
      rememberMe: Boolean(credentials.rememberMe),
    },
    auth: false,
  })
}

export function register(credentials: Credentials): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/auth/register', {
    method: 'POST',
    body: credentials,
    auth: false,
  })
}

export function exchangeOAuthCode(code: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/oauth/exchange', {
    method: 'POST',
    body: { code },
    auth: false,
  })
}

export function logoutRequest(): Promise<void> {
  return apiRequest<void>('/auth/logout', {
    method: 'POST',
    auth: false,
  })
}

export function fetchMe(): Promise<UserProfile> {
  // auth: false — un 401 (session absente) ne doit pas forcer de redirect /login
  // (bootstrap homepage / Navbar). Le cookie HttpOnly est quand même envoyé.
  return apiRequest<UserProfile>('/auth/me', { auth: false })
}

export function updateProfile(payload: {
  firstName: string
  lastName: string
}): Promise<UserProfile> {
  return apiRequest<UserProfile>('/auth/me', {
    method: 'PUT',
    body: payload,
  })
}

export function unlinkOAuthProvider(provider: string): Promise<UserProfile> {
  return apiRequest<UserProfile>(`/auth/oauth/${encodeURIComponent(provider)}`, {
    method: 'DELETE',
  })
}

export function changePassword(payload: {
  currentPassword?: string
  newPassword: string
}): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/auth/change-password', {
    method: 'POST',
    body: {
      currentPassword: payload.currentPassword ?? '',
      newPassword: payload.newPassword,
    },
  })
}

export function deleteAccount(confirmEmail: string): Promise<void> {
  return apiRequest<void>('/auth/account', {
    method: 'DELETE',
    body: { confirmEmail },
  })
}

export type MessageResponse = {
  message: string
}

export function forgotPassword(email: string): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
    auth: false,
  })
}

export function resetPassword(token: string, newPassword: string): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/auth/reset-password', {
    method: 'POST',
    body: { token, newPassword },
    auth: false,
  })
}

export function verifyEmail(token: string): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/auth/verify-email', {
    method: 'POST',
    body: { token },
    auth: false,
  })
}

export function resendVerification(email: string): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/auth/resend-verification', {
    method: 'POST',
    body: { email },
    auth: false,
  })
}

