import ReactMarkdown from 'react-markdown'
import { Bubble, BubbleContent } from '#/components/ui/bubble'
import { Message, MessageContent } from '#/components/ui/message'

import { messageText } from '../conversation-activity'
import type { DisplayMessage } from '../conversation-activity'
export type { DisplayMessage } from '../conversation-activity'

export function ConversationMessage({ message }: { message: DisplayMessage }) {
  const text = messageText(message)
  if (message.role === 'user') {
    return (
      <Message align="end" aria-label="Your prompt">
        <MessageContent>
          <Bubble align="end" variant="muted" className="max-w-[73%]">
            <BubbleContent className="whitespace-pre-wrap text-[15px] leading-[1.45]">{text}</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    )
  }
  if (!text) return null
  return (
    <article aria-label="Pi response" className="text-[15px] leading-[1.5]">
      <div className="wrap-break-word [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-card [&_code]:px-1 [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_p+p]:mt-3 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-border [&_pre]:bg-card [&_pre]:p-3 [&_ul]:list-disc">
        <ReactMarkdown skipHtml>{text}</ReactMarkdown>
      </div>
    </article>
  )
}
