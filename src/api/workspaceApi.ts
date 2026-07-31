import { apiRequest } from './client'
import type {
  CreateWorkspacePayload,
  UpdateWorkspacePayload,
  Workspace,
  WorkspaceMember,
  WorkspaceRole,
  WorkspaceSummary,
} from '../workspace/types'

export function listWorkspaces(): Promise<WorkspaceSummary[]> {
  return apiRequest<WorkspaceSummary[]>('/v1/workspaces')
}

export function createWorkspace(payload: CreateWorkspacePayload): Promise<Workspace> {
  return apiRequest<Workspace>('/v1/workspaces', {
    method: 'POST',
    body: payload,
  })
}

export function getWorkspace(workspaceId: number): Promise<Workspace> {
  return apiRequest<Workspace>(`/v1/workspaces/${workspaceId}`)
}

export function updateWorkspace(
  workspaceId: number,
  payload: UpdateWorkspacePayload,
): Promise<Workspace> {
  return apiRequest<Workspace>(`/v1/workspaces/${workspaceId}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteWorkspace(workspaceId: number): Promise<void> {
  return apiRequest<void>(`/v1/workspaces/${workspaceId}`, {
    method: 'DELETE',
  })
}

export function transferOwnership(
  workspaceId: number,
  newOwnerUserId: number,
): Promise<Workspace> {
  return apiRequest<Workspace>(`/v1/workspaces/${workspaceId}/transfer-ownership`, {
    method: 'POST',
    body: { newOwnerUserId },
  })
}

export function listWorkspaceMembers(workspaceId: number): Promise<WorkspaceMember[]> {
  return apiRequest<WorkspaceMember[]>(`/v1/workspaces/${workspaceId}/members`)
}

export function addWorkspaceMember(
  workspaceId: number,
  email: string,
  role?: WorkspaceRole,
): Promise<WorkspaceMember> {
  return apiRequest<WorkspaceMember>(`/v1/workspaces/${workspaceId}/members`, {
    method: 'POST',
    body: { email, role },
  })
}

export function updateWorkspaceMemberRole(
  workspaceId: number,
  userId: number,
  role: WorkspaceRole,
): Promise<WorkspaceMember> {
  return apiRequest<WorkspaceMember>(`/v1/workspaces/${workspaceId}/members/${userId}`, {
    method: 'PATCH',
    body: { role },
  })
}

export function removeWorkspaceMember(workspaceId: number, userId: number): Promise<void> {
  return apiRequest<void>(`/v1/workspaces/${workspaceId}/members/${userId}`, {
    method: 'DELETE',
  })
}
