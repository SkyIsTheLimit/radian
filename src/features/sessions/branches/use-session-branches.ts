import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { continueSessionBranch, forkSession } from '#/server/sessions/sessions.functions'
import { sessionModelsQuery, sessionQuery, sessionsQuery } from '../queries'
import { branchDraftKey, branchPreviewQuery, sessionBranchesQuery } from './branch-queries'
import type { BranchDraft } from './branch-model'

export function useSessionBranches(id: string, onBranch: (text: string | null) => void) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const branches = useQuery(sessionBranchesQuery(id))
  const [desktopOpen, setDesktopOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [entryId, setEntryId] = useState<string | null>(null)
  const preview = useQuery(branchPreviewQuery(id, entryId))

  function syncSession() {
    void client.invalidateQueries({ queryKey: sessionBranchesQuery(id).queryKey })
    void client.invalidateQueries({ queryKey: sessionsQuery.queryKey })
  }

  const change = useMutation({
    mutationFn: async ({ action, entryId }: { action: 'branch' | 'fork'; entryId: string }) => {
      if (action === 'branch') return { action, result: await continueSessionBranch({ data: { id, entryId } }) }
      return { action, result: await forkSession({ data: { id, entryId } }) }
    },
    onSuccess: async ({ action, result }) => {
      if (result.cancelled) return
      setEntryId(null)
      if (action === 'branch') {
        client.setQueryData(sessionQuery(id).queryKey, result.session)
        void client.invalidateQueries({ queryKey: sessionModelsQuery(id).queryKey })
        onBranch(result.draft)
        setDesktopOpen(true)
        setMobileOpen(false)
      } else {
        client.setQueryData(sessionQuery(result.session.id).queryKey, result.session)
        client.setQueryData<BranchDraft>(branchDraftKey(result.session.id), { kind: 'fork', text: result.draft ?? '' })
        void client.invalidateQueries({ queryKey: sessionQuery(id).queryKey })
        await navigate({ to: '/sessions/$sessionId', params: { sessionId: result.session.id } })
      }
      syncSession()
    },
  })

  return {
    branches, preview, entryId, desktopOpen, mobileOpen, change,
    toggleDesktop: () => setDesktopOpen(open => !open),
    setMobileOpen,
    startPreview: (target: string) => {
      change.reset()
      setEntryId(target)
      setMobileOpen(false)
    },
    dismissPreview: () => {
      change.reset()
      setEntryId(null)
    },
  }
}
