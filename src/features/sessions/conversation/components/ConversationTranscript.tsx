import { RadianIcon } from '#/components/RadianIcon'
import {
  MessageScroller, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from '#/components/ui/message-scroller'
import { ConversationMessage } from './ConversationMessage'
import { RunFailed } from './RunFailed'
import type { DisplayMessage } from './ConversationMessage'

export function ConversationTranscript({ messages, running, failed }: { messages: DisplayMessage[]; running: boolean; failed: boolean }) {
  const lastPrompt = messages.reduce((index, message, position) => message.role === "user" ? position : index, -1)
  return (
    <MessageScrollerProvider>
      <MessageScroller className="min-h-0 flex-1">
      <MessageScrollerViewport>
        <MessageScrollerContent className="mx-auto max-w-[808px] gap-3.5 px-6 pb-6 pt-3 md:pt-[52px]">
          {messages.map((message, index) => (
            <MessageScrollerItem
              key={`${message.role}-${message.timestamp}-${index}`}
              scrollAnchor={message.role === 'user' && index === lastPrompt}
            >
              <ConversationMessage message={message} />
            </MessageScrollerItem>
          ))}
          {failed && !running && <MessageScrollerItem><RunFailed /></MessageScrollerItem>}
          {running && (
            <MessageScrollerItem>
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <RadianIcon name="spinner" className="motion-safe:animate-spin" /> Working…
              </p>
            </MessageScrollerItem>
          )}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
