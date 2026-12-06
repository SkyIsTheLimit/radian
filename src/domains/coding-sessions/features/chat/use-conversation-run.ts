import { useEffect, useRef } from "react"
import { useChat } from "@/app/providers/use-chat"
import { streamStandIn, type StandInKind } from "@/integrations/agent/stand-in"

export function useConversationRun() {
  const { actions, meta, state } = useChat()
  const token = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const activeRef = useRef<string | null>(null)
  const modelRef = useRef(meta.modelLabel)
  const streaming = state.session.messages.some((message) => message.role === "assistant" && message.status === "streaming")

  useEffect(() => {
    modelRef.current = meta.modelLabel
  }, [meta.modelLabel])

  async function streamInto(assistantId: string, prompt: string, kind: StandInKind) {
    const mine = ++token.current
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    activeRef.current = assistantId
    for await (const event of streamStandIn({
      prompt,
      modelLabel: modelRef.current,
      kind,
      signal: controller.signal,
      runKey: `${assistantId}:${mine}`,
    })) {
      if (token.current !== mine) return
      if (event.type === "step") actions.applyStep(assistantId, event.step)
      else actions.appendText(assistantId, event.text)
    }
    if (token.current !== mine || controller.signal.aborted) return
    actions.completeMessage(assistantId)
    const nextId = crypto.randomUUID()
    const next = actions.takeFollowUp(nextId)
    if (!next) {
      activeRef.current = null
      return
    }
    await streamInto(nextId, next, "reply")
  }

  function send(text: string) {
    const trimmed = text.trim()
    if (!trimmed || activeRef.current) return
    const assistantId = crypto.randomUUID()
    actions.beginTurn({ userId: crypto.randomUUID(), assistantId }, trimmed)
    void streamInto(assistantId, trimmed, "reply")
  }

  function steer(text: string) {
    const trimmed = text.trim()
    const assistantId = activeRef.current
    if (!trimmed || !assistantId) return
    void streamInto(assistantId, trimmed, "steer")
  }

  function followUp(text: string) {
    const trimmed = text.trim()
    if (!trimmed || !activeRef.current) return
    actions.queueFollowUp(crypto.randomUUID(), trimmed)
  }

  function stop() {
    const assistantId = activeRef.current
    token.current += 1
    abortRef.current?.abort()
    activeRef.current = null
    if (assistantId) actions.stopMessage(assistantId)
  }

  return { streaming, send, steer, followUp, stop }
}
