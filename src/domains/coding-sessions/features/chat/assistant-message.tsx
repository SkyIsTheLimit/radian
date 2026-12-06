import type { AssistantMessage as AssistantTurn } from "@/domains/coding-sessions/model/session"
import { ResponseTrace } from "./response-trace"

export function AssistantMessage({ message }: { message: AssistantTurn }) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      {message.steps.length > 0 ? <ResponseTrace message={message} /> : null}
      {message.text ? <p className="w-full text-sm leading-6 break-words whitespace-pre-wrap">{message.text}</p> : null}
    </div>
  )
}
