import { createFileRoute } from "@tanstack/react-router"
import { ChatScreen } from "@/domains/coding-sessions/features/chat"

export const Route = createFileRoute("/chat")({
  ssr: false,
  component: ChatScreen,
})
