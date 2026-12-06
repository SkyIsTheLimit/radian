import { use } from "react"
import { ChatContext } from "./chat-context"

export function useChat() {
  const value = use(ChatContext)
  if (!value) throw new Error("useChat must be used within ChatProvider")
  return value
}
