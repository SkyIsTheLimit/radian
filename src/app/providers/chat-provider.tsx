import { useMemo, useRef, useState, type ReactNode } from "react"
import {
  appendText,
  applyStep,
  beginTurn,
  completeMessage,
  initialSession,
  modelLabel,
  promoteFollowUp,
  queueFollowUp,
  selectModel,
  stopMessage,
} from "@/domains/coding-sessions/model/session"
import { ChatContext, type ChatActions, type SessionSetter } from "./chat-context"

export function ChatProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(initialSession)
  const queue = useRef<string[]>([])
  const actions = useMemo(() => buildActions(setSession, queue), [])
  return (
    <ChatContext value={{ state: { session }, actions, meta: { modelLabel: modelLabel(session) } }}>
      {children}
    </ChatContext>
  )
}

function buildActions(setSession: SessionSetter, queue: { current: string[] }): ChatActions {
  return {
    beginTurn: (ids, text) => setSession((session) => beginTurn(session, ids, text)),
    queueFollowUp: (userId, text) => {
      queue.current = [...queue.current, text]
      setSession((session) => queueFollowUp(session, userId, text))
    },
    takeFollowUp: (assistantId) => takeFollowUp(setSession, queue, assistantId),
    applyStep: (assistantId, step) => setSession((session) => applyStep(session, assistantId, step)),
    appendText: (assistantId, text) => setSession((session) => appendText(session, assistantId, text)),
    completeMessage: (assistantId) => setSession((session) => completeMessage(session, assistantId)),
    stopMessage: (assistantId) => setSession((session) => stopMessage(session, assistantId)),
    selectModel: (providerId, modelId) => setSession((session) => selectModel(session, providerId, modelId)),
  }
}

function takeFollowUp(setSession: SessionSetter, queue: { current: string[] }, assistantId: string): string | null {
  const [text, ...rest] = queue.current
  if (!text) return null
  queue.current = rest
  setSession((session) => promoteFollowUp(session, assistantId)?.session ?? session)
  return text
}
