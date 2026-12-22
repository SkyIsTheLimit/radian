import { queryOptions } from '@tanstack/react-query'
import { listGlobalModels, listSessionModels, listSessions, openSession } from '#/server/sessions/sessions.functions'

export const sessionsQuery = queryOptions({
  queryKey: ['sessions'],
  queryFn: () => listSessions(),
  refetchInterval: 5_000,
})

export function sessionQuery(id: string) {
  return queryOptions({
    queryKey: ['session', id],
    queryFn: () => openSession({ data: { id } }),
    refetchInterval: (query) => query.state.data?.pendingInput.length ? 1_000 : false,
  })
}

export type SessionRow = Awaited<ReturnType<typeof listSessions>>[number]
export type SessionSnapshot = Awaited<ReturnType<typeof openSession>>

export function sessionModelsQuery(id: string) {
  return queryOptions({
    queryKey: ['session-models', id],
    queryFn: () => listSessionModels({ data: { id } }),
  })
}

export type SessionModelCatalog = Awaited<ReturnType<typeof listSessionModels>>

export type ModelCatalog = Pick<SessionModelCatalog, 'models' | 'current'>

export const globalModelsQuery = queryOptions({
  queryKey: ['global-models'], queryFn: () => listGlobalModels(),
})
