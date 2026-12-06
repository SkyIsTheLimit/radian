import { ChatProvider } from "@/app/providers/chat-provider"
import { Conversation } from "./conversation"

export function ChatScreen() {
  return (
    <ChatProvider>
      <Conversation />
    </ChatProvider>
  )
}
