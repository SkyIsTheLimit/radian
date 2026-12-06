import { createContext, type Dispatch, type SetStateAction } from "react"
import type { Session, TraceStep } from "@/domains/coding-sessions/model/session"

export type ChatActions = {
  beginTurn: (ids: { userId: string; assistantId: string }, text: string) => void
  queueFollowUp: (userId: string, text: string) => void
  takeFollowUp: (assistantId: string) => string | null
  applyStep: (assistantId: string, step: TraceStep) => void
  appendText: (assistantId: string, text: string) => void
  completeMessage: (assistantId: string) => void
  stopMessage: (assistantId: string) => void
  selectModel: (providerId: string, modelId: string) => void
}

export type ChatContextValue = {
  state: { session: Session }
  actions: ChatActions
  meta: { modelLabel: string }
}

export const ChatContext = createContext<ChatContextValue | null>(null)

export type SessionSetter = Dispatch<SetStateAction<Session>>
