import type { WorkspaceMember } from '../../../workspace/types'

type SchedulingHostFilter = {
  requireCalendar?: boolean
  excludeUserId?: number
}

export function schedulingHostMembers(
  members: WorkspaceMember[],
  options: SchedulingHostFilter = {},
): WorkspaceMember[] {
  return members.filter((member) => {
    if (options.requireCalendar && !member.calendarConnected) return false
    if (options.excludeUserId != null && member.userId === options.excludeUserId) return false
    return true
  })
}

export function calendarConnectedMembers(members: WorkspaceMember[]): WorkspaceMember[] {
  return schedulingHostMembers(members, { requireCalendar: true })
}
