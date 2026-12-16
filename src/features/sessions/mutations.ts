import { promptImages } from './conversation/attachment-draft'
import type { ImageDraft } from './conversation/attachment-draft'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createSession, selectSessionModel, sendPrompt, stopRun } from '#/server/sessions/sessions.functions'
import { sessionModelsQuery, sessionQuery, sessionsQuery } from './queries'

export function useCreateSession(model?: { provider: string; modelId: string }) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (folderPath: string) => createSession({ data: { folderPath, model } }),
    onSuccess: (snapshot) => {
      client.setQueryData(sessionQuery(snapshot.id).queryKey, snapshot)
      return client.invalidateQueries({ queryKey: sessionsQuery.queryKey })
    },
  })
}

export function useSendPrompt(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: string | { prompt: string; images: ImageDraft[] }) => sendPrompt({
      data: { id, ...(typeof input === 'string'
        ? { prompt: input }
        : { prompt: input.prompt, images: await promptImages(input.images) }) },
    }),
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

export function useSelectSessionModel(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ provider, modelId }: { provider: string; modelId: string }) =>
      selectSessionModel({ data: { id, provider, modelId } }),
    onSuccess: (catalog) => {
      client.setQueryData(sessionModelsQuery(id).queryKey, catalog)
    },
  })
}
