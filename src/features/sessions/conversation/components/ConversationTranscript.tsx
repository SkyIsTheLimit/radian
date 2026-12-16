import type { ReactNode } from 'react'
import { RadianIcon } from '#/components/RadianIcon'
import {
  MessageScroller, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from '#/components/ui/message-scroller'
import { ConversationMessage } from './ConversationMessage'
import { ConversationActivity } from './ConversationActivity'
import { groupConversation } from '../conversation-activity'
import { RunFailed } from './RunFailed'
import type { DisplayMessage } from './ConversationMessage'

export function ConversationTranscript({ messages, running, failed, input }: { messages: DisplayMessage[]; running: boolean; failed: boolean; input?: ReactNode }) {
  const lastPrompt = messages.reduce((index, message, position) => message.role === "user" ? position : index, -1)
  return (
    <MessageScrollerProvider>
      <MessageScroller className="min-h-0 flex-1">
      <MessageScrollerViewport>
        <MessageScrollerContent className="mx-auto max-w-[808px] gap-3.5 px-6 pb-6 pt-3 md:pt-[52px]">
          {groupConversation(messages).map((item) => (
            <MessageScrollerItem
              key={`${item.type}-${item.index}`}
              scrollAnchor={item.type === 'message' && item.message.role === 'user' && item.index === lastPrompt}
            >
              {item.type === 'message'
                ? <ConversationMessage message={item.message} />
                : <ConversationActivity steps={item.steps} running={running} />}
            </MessageScrollerItem>
          ))}
          {failed && !running && <MessageScrollerItem><RunFailed /></MessageScrollerItem>}
          {input && <MessageScrollerItem className="flex flex-col gap-3">{input}</MessageScrollerItem>}
          {running && !input && (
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
