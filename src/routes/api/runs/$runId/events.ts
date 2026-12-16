import { createFileRoute } from '@tanstack/react-router'
import { subscribeToRun } from '#/server/sessions/sessions.server'
import { streamPiEvents } from '#/server/streaming/sse.server'

export const Route = createFileRoute('/api/runs/$runId/events')({
  server: {
    handlers: {
      GET: ({ params, request }) => {
        const after = Number(request.headers.get('last-event-id'))
        return streamPiEvents(
          (listener) => subscribeToRun(params.runId, Number.isSafeInteger(after) ? after : 0, listener),
          request.signal,
        )
      },
    },
  },
})
