import { useEffect, useState } from 'react'
import type { AgentSessionEvent, RpcExtensionUIRequest } from '@earendil-works/pi-coding-agent'
import { useQueryClient } from '@tanstack/react-query'
import { sessionModelsQuery, sessionQuery, sessionsQuery } from '../../queries'
import { sessionBranchesQuery } from '../../branches/branch-queries'

type LiveMessage = Extract<AgentSessionEvent, { type: 'message_end' }>['message']
type RunState = { id: string; messages: LiveMessage[] }

function updateMessages(messages: LiveMessage[], message: LiveMessage) {
  const index = messages.findIndex((saved) => saved.role === message.role && saved.timestamp === message.timestamp)
  if (index < 0) return [...messages, message]
  return messages.map((saved, position) => position === index ? message : saved)
}

export function useRunEvents(sessionId: string, runId: string | null | undefined) {
  const client = useQueryClient()
  const [live, setLive] = useState<RunState>()
  useEffect(() => {
    if (!runId) return
    const source = new EventSource(`/api/runs/${encodeURIComponent(runId)}/events`)
    source.onmessage = ({ data }: MessageEvent<string>) => {
      const event: AgentSessionEvent | RpcExtensionUIRequest = JSON.parse(data)
      if (event.type === 'extension_ui_request') {
        void client.invalidateQueries({ queryKey: sessionQuery(sessionId).queryKey })
        void client.invalidateQueries({ queryKey: sessionsQuery.queryKey })
      }
      if (event.type === 'message_start' || event.type === 'message_update' || event.type === 'message_end') {
        const message = event.message
        setLive((prior) => ({
          id: runId,
          messages: updateMessages(prior?.id === runId ? prior.messages : [], message),
        }))
      }
      if (event.type === 'agent_settled') {
        source.close()
        void client.invalidateQueries({ queryKey: sessionQuery(sessionId).queryKey })
        void client.invalidateQueries({ queryKey: sessionsQuery.queryKey })
        void client.invalidateQueries({ queryKey: sessionBranchesQuery(sessionId).queryKey })
        void client.invalidateQueries({ queryKey: sessionModelsQuery(sessionId).queryKey })
      }
    }
    source.onerror = () => {
      // If the host restarted, its saved Pi snapshot can clear the stale live run ID.
      void client.invalidateQueries({ queryKey: sessionQuery(sessionId).queryKey })
    }
    return () => source.close()
  }, [client, runId, sessionId])
  return runId && live?.id === runId ? live.messages : []
}
