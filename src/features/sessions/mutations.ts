import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createSession, sendPrompt, stopRun } from '#/server/sessions/sessions.functions'
import { sessionQuery, sessionsQuery } from './queries'

export function useCreateSession() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (folderPath: string) => createSession({ data: { folderPath } }),
    onSuccess: (snapshot) => {
      client.setQueryData(sessionQuery(snapshot.id).queryKey, snapshot)
      return client.invalidateQueries({ queryKey: sessionsQuery.queryKey })
    },
  })
}

export function useSendPrompt(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (prompt: string) => sendPrompt({ data: { id, prompt } }),
    onSuccess: (result) => {
      if (result.runId) {
        client.setQueryData(sessionQuery(id).queryKey, (snapshot) => (
          snapshot && { ...snapshot, runId: result.runId, isStreaming: true }
        ))
      } else {
        void client.invalidateQueries({ queryKey: sessionQuery(id).queryKey })
      }
      void client.invalidateQueries({ queryKey: sessionsQuery.queryKey })
    },
  })
}

export function useStopRun(id: string) {
  return useMutation({ mutationFn: () => stopRun({ data: { id } }) })
}
