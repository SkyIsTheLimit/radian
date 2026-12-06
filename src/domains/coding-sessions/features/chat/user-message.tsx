import { Badge } from "@/shared/ui/badge"
import type { UserMessage as UserTurn } from "@/domains/coding-sessions/model/session"

export function UserMessage({ message }: { message: UserTurn }) {
  return (
    <div className="flex flex-col items-end gap-2">
      {message.queued ? <Badge variant="secondary">Queued</Badge> : null}
      <p className="max-w-[min(100%,28rem)] rounded-2xl bg-primary px-4 py-3 text-sm leading-6 break-words text-primary-foreground">
        {message.text}
      </p>
    </div>
  )
}
