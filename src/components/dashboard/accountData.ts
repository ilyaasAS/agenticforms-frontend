export type UserProfile = {
  id: number
  firstName: string
  lastName: string
  email: string
  role: string
}

export const mockUser: UserProfile = {
  id: 1,
  firstName: 'Ilyaas',
  lastName: 'Abdoulazis',
  email: 'ilyaas@agenticforms.fr',
  role: 'Utilisateur',
}

export type NotificationSettings = {
  newResponses: boolean
  weeklySummary: boolean
  productUpdates: boolean
}

export const defaultNotificationSettings: NotificationSettings = {
  newResponses: true,
  weeklySummary: true,
  productUpdates: false,
}
