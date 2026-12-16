import { queryOptions } from '@tanstack/react-query'
import { listSessionBranches, previewSessionBranch } from '#/server/sessions/sessions.functions'

export const branchDraftKey = (id: string) => ['branch-draft', id] as const

export function sessionBranchesQuery(id: string) {
  return queryOptions({
    queryKey: ['session-branches', id],
    queryFn: () => listSessionBranches({ data: { id } }),
  })
}

export function branchPreviewQuery(id: string, entryId: string | null) {
  return queryOptions({
    queryKey: ['session-branch-preview', id, entryId],
    queryFn: () => previewSessionBranch({ data: { id, entryId: entryId! } }),
    enabled: Boolean(entryId),
  })
}
