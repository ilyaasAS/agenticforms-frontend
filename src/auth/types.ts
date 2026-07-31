export type AuthUser = {
  id: number
  email: string
  role: string
  fullName?: string | null
  createdAt?: string
  passwordEnabled?: boolean
  linkedProviders?: string[]
}

export type AuthResponse = {
  user: {
    id: number
    email: string
    role: string
    fullName?: string | null
  }
}

export type UserProfile = {
  id: number
  email: string
  role: string
  fullName?: string | null
  createdAt: string
  passwordEnabled: boolean
  linkedProviders: string[]
}

export type ApiErrorBody = {
  status?: number
  code?: string
  error?: string
  message?: string
  fields?: Record<string, string>
}

export class ApiError extends Error {
  readonly status: number
  readonly body: ApiErrorBody | null

  constructor(status: number, message: string, body: ApiErrorBody | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}
