import { queryOptions } from '@tanstack/react-query'
import { listSessions, openSession } from '#/server/sessions/sessions.functions'

export const sessionsQuery = queryOptions({
  queryKey: ['sessions'],
  queryFn: () => listSessions(),
  refetchInterval: 5_000,
})

export function sessionQuery(id: string) {
  return queryOptions({
    queryKey: ['session', id],
    queryFn: () => openSession({ data: { id } }),
  })
}

export type SessionRow = Awaited<ReturnType<typeof listSessions>>[number]
export type SessionSnapshot = Awaited<ReturnType<typeof openSession>>
