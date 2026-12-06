import type { RefObject } from "react"
import type { Message } from "@/domains/coding-sessions/model/session"
import { AssistantMessage } from "./assistant-message"
import { EmptyThread } from "./empty-thread"
import { UserMessage } from "./user-message"

export function MessageScroll({
  scrollerRef,
  messages,
}: {
  scrollerRef: RefObject<HTMLDivElement | null>
  messages: Message[]
}) {
  return (
    <div ref={scrollerRef} className="absolute inset-0 overflow-x-hidden overflow-y-auto">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-16 pb-56">
        {messages.length === 0 ? <EmptyThread /> : null}
        {messages.map((message) =>
          message.role === "user" ? (
            <UserMessage key={message.id} message={message} />
          ) : (
            <AssistantMessage key={message.id} message={message} />
          ),
        )}
      </div>
    </div>
  )
}
