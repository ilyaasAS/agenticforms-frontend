export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER'

export type WorkspaceSummary = {
  id: number
  name: string
  slug: string
  description: string | null
  myRole: WorkspaceRole
  createdAt: string
}

export type Workspace = {
  id: number
  name: string
  slug: string
  description: string | null
  ownerId: number
  myRole: WorkspaceRole
  createdAt: string
  updatedAt: string
}

export type WorkspaceMember = {
  id: number
  userId: number
  email: string
  fullName: string | null
  role: WorkspaceRole
  joinedAt: string
  calendarConnected: boolean
}

export type CreateWorkspacePayload = {
  name: string
  description?: string
}

export type UpdateWorkspacePayload = {
  name?: string
  description?: string
}

const ROLE_LEVEL: Record<WorkspaceRole, number> = {
  MEMBER: 0,
  ADMIN: 1,
  OWNER: 2,
}

export function workspaceRoleAtLeast(role: WorkspaceRole, minimum: WorkspaceRole): boolean {
  return ROLE_LEVEL[role] >= ROLE_LEVEL[minimum]
}

export function workspaceRoleLabel(role: WorkspaceRole): string {
  switch (role) {
    case 'OWNER':
      return 'Propriétaire'
    case 'ADMIN':
      return 'Administrateur'
    case 'MEMBER':
      return 'Membre'
    default:
      return role
  }
}
