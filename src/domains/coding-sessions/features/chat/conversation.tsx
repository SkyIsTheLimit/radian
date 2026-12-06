import { useRef, useState } from "react"
import { useChat } from "@/app/providers/use-chat"
import { Composer } from "./composer"
import { MessageScroll } from "./message-scroll"
import { SessionHeader } from "./session-header"
import { useConversationRun } from "./use-conversation-run"
import { useStickToBottom } from "./use-stick-to-bottom"

export function Conversation() {
  const { state, actions, meta } = useChat()
  const run = useConversationRun()
  const [draft, setDraft] = useState("")
  const scrollerRef = useRef<HTMLDivElement>(null)
  const pinKey = state.session.messages.map((message) => message.id + message.text).join("|")
  useStickToBottom(scrollerRef, pinKey)

  function send() {
    run.send(draft)
    setDraft("")
  }

  function steer() {
    run.steer(draft)
    setDraft("")
  }

  function followUp() {
    run.followUp(draft)
    setDraft("")
  }

  return (
    <div className="absolute inset-0">
      <SessionHeader title={state.session.title} />
      <MessageScroll scrollerRef={scrollerRef} messages={state.session.messages} />
      <Composer
        draft={draft}
        streaming={run.streaming}
        label={meta.modelLabel}
        providerId={state.session.providerId}
        modelId={state.session.modelId}
        onDraft={setDraft}
        onSend={send}
        onStop={run.stop}
        onSteer={steer}
        onFollowUp={followUp}
        onSelectModel={actions.selectModel}
      />
    </div>
  )
}
