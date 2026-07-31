import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  addWorkspaceMember,
  createWorkspace as createWorkspaceRequest,
  deleteWorkspace as deleteWorkspaceRequest,
  getWorkspace,
  listWorkspaceMembers,
  listWorkspaces,
  removeWorkspaceMember,
  transferOwnership as transferOwnershipRequest,
  updateWorkspace as updateWorkspaceRequest,
  updateWorkspaceMemberRole,
} from '../api/workspaceApi'
import { toUserFacingErrorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import type {
  CreateWorkspacePayload,
  UpdateWorkspacePayload,
  Workspace,
  WorkspaceMember,
  WorkspaceRole,
  WorkspaceSummary,
} from './types'
import { workspaceRoleAtLeast } from './types'

const ACTIVE_WORKSPACE_KEY = 'af_active_workspace_id'

type WorkspaceContextValue = {
  workspaces: WorkspaceSummary[]
  activeWorkspaceId: number | null
  activeWorkspace: Workspace | null
  myRole: WorkspaceRole | null
  members: WorkspaceMember[]
  isLoading: boolean
  isMembersLoading: boolean
  error: string | null
  canUpdateWorkspace: boolean
  canManageMembers: boolean
  canDeleteWorkspace: boolean
  canTransferOwnership: boolean
  switchWorkspace: (workspaceId: number) => Promise<void>
  refreshWorkspaces: () => Promise<void>
  refreshMembers: () => Promise<void>
  createWorkspace: (payload: CreateWorkspacePayload) => Promise<Workspace>
  updateWorkspace: (payload: UpdateWorkspacePayload) => Promise<void>
  deleteWorkspace: () => Promise<void>
  addMember: (email: string, role?: WorkspaceRole) => Promise<void>
  updateMemberRole: (userId: number, role: WorkspaceRole) => Promise<void>
  removeMember: (userId: number) => Promise<void>
  transferOwnership: (newOwnerUserId: number) => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

function readStoredWorkspaceId(): number | null {
  try {
    const raw = localStorage.getItem(ACTIVE_WORKSPACE_KEY)
    if (!raw) {
      return null
    }
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : null
  } catch {
    return null
  }
}

function storeWorkspaceId(workspaceId: number | null): void {
  try {
    if (workspaceId == null) {
      localStorage.removeItem(ACTIVE_WORKSPACE_KEY)
    } else {
      localStorage.setItem(ACTIVE_WORKSPACE_KEY, String(workspaceId))
    }
  } catch {
    // ignore
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isBootstrapping } = useAuth()

  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([])
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<number | null>(readStoredWorkspaceId())
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null)
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isMembersLoading, setIsMembersLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const myRole = activeWorkspace?.myRole ?? null

  const loadActiveWorkspace = useCallback(async (workspaceId: number) => {
    const detail = await getWorkspace(workspaceId)
    setActiveWorkspace(detail)
    setActiveWorkspaceId(workspaceId)
    storeWorkspaceId(workspaceId)
    return detail
  }, [])

  const refreshMembers = useCallback(async () => {
    if (!activeWorkspaceId) {
      setMembers([])
      return
    }
    setIsMembersLoading(true)
    try {
      const list = await listWorkspaceMembers(activeWorkspaceId)
      setMembers(list)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
      throw err
    } finally {
      setIsMembersLoading(false)
    }
  }, [activeWorkspaceId])

  const refreshWorkspaces = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const list = await listWorkspaces()
      setWorkspaces(list)

      const storedId = readStoredWorkspaceId()
      const storedStillValid = storedId != null && list.some((w) => w.id === storedId)
      const nextId = storedStillValid ? storedId : list[0]?.id ?? null

      if (nextId == null) {
        setActiveWorkspaceId(null)
        setActiveWorkspace(null)
        setMembers([])
        storeWorkspaceId(null)
        return
      }

      await loadActiveWorkspace(nextId)
      const memberList = await listWorkspaceMembers(nextId)
      setMembers(memberList)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [loadActiveWorkspace])

  const switchWorkspace = useCallback(async (workspaceId: number) => {
    setError(null)
    setIsLoading(true)
    try {
      await loadActiveWorkspace(workspaceId)
      setIsMembersLoading(true)
      const memberList = await listWorkspaceMembers(workspaceId)
      setMembers(memberList)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
      throw err
    } finally {
      setIsLoading(false)
      setIsMembersLoading(false)
    }
  }, [loadActiveWorkspace])

  useEffect(() => {
    if (!isAuthenticated || isBootstrapping) {
      if (!isAuthenticated) {
        setWorkspaces([])
        setActiveWorkspace(null)
        setActiveWorkspaceId(null)
        setMembers([])
        storeWorkspaceId(null)
      }
      return
    }

    void refreshWorkspaces().catch(() => undefined)
  }, [isAuthenticated, isBootstrapping, refreshWorkspaces])

  const createWorkspace = useCallback(async (payload: CreateWorkspacePayload) => {
    setError(null)
    const created = await createWorkspaceRequest(payload)
    await refreshWorkspaces()
    await switchWorkspace(created.id)
    return created
  }, [refreshWorkspaces, switchWorkspace])

  const updateWorkspace = useCallback(async (payload: UpdateWorkspacePayload) => {
    if (!activeWorkspaceId) {
      return
    }
    setError(null)
    const updated = await updateWorkspaceRequest(activeWorkspaceId, payload)
    setActiveWorkspace(updated)
    setWorkspaces((current) =>
      current.map((w) =>
        w.id === updated.id
          ? {
              ...w,
              name: updated.name,
              description: updated.description,
              myRole: updated.myRole,
            }
          : w,
      ),
    )
  }, [activeWorkspaceId])

  const deleteWorkspace = useCallback(async () => {
    if (!activeWorkspaceId) {
      return
    }
    setError(null)
    await deleteWorkspaceRequest(activeWorkspaceId)
    await refreshWorkspaces()
  }, [activeWorkspaceId, refreshWorkspaces])

  const addMember = useCallback(async (email: string, role?: WorkspaceRole) => {
    if (!activeWorkspaceId) {
      return
    }
    setError(null)
    await addWorkspaceMember(activeWorkspaceId, email, role)
    await refreshMembers()
    await refreshWorkspaces()
  }, [activeWorkspaceId, refreshMembers, refreshWorkspaces])

  const updateMemberRole = useCallback(async (userId: number, role: WorkspaceRole) => {
    if (!activeWorkspaceId) {
      return
    }
    setError(null)
    await updateWorkspaceMemberRole(activeWorkspaceId, userId, role)
    await refreshMembers()
    await refreshWorkspaces()
  }, [activeWorkspaceId, refreshMembers, refreshWorkspaces])

  const removeMember = useCallback(async (userId: number) => {
    if (!activeWorkspaceId) {
      return
    }
    setError(null)
    await removeWorkspaceMember(activeWorkspaceId, userId)
    await refreshMembers()
    await refreshWorkspaces()
  }, [activeWorkspaceId, refreshMembers, refreshWorkspaces])

  const transferOwnership = useCallback(async (newOwnerUserId: number) => {
    if (!activeWorkspaceId) {
      return
    }
    setError(null)
    const updated = await transferOwnershipRequest(activeWorkspaceId, newOwnerUserId)
    setActiveWorkspace(updated)
    await refreshWorkspaces()
    await refreshMembers()
  }, [activeWorkspaceId, refreshMembers, refreshWorkspaces])

  const value = useMemo<WorkspaceContextValue>(() => ({
    workspaces,
    activeWorkspaceId,
    activeWorkspace,
    myRole,
    members,
    isLoading,
    isMembersLoading,
    error,
    canUpdateWorkspace: myRole != null && workspaceRoleAtLeast(myRole, 'ADMIN'),
    canManageMembers: myRole != null && workspaceRoleAtLeast(myRole, 'ADMIN'),
    canDeleteWorkspace: myRole === 'OWNER',
    canTransferOwnership: myRole === 'OWNER',
    switchWorkspace,
    refreshWorkspaces,
    refreshMembers,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    addMember,
    updateMemberRole,
    removeMember,
    transferOwnership,
  }), [
    workspaces,
    activeWorkspaceId,
    activeWorkspace,
    myRole,
    members,
    isLoading,
    isMembersLoading,
    error,
    switchWorkspace,
    refreshWorkspaces,
    refreshMembers,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    addMember,
    updateMemberRole,
    removeMember,
    transferOwnership,
  ])

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext)
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider')
  }
  return context
}
