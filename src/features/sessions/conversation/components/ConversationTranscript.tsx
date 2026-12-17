import type { ReactNode } from 'react'
import { BranchDraftMarker } from '../../branches/BranchDraftMarker'
import { MessageBranchActions } from '../../branches/MessageBranchActions'
import type { BranchDraft } from '../../branches/branch-model'
import { LoaderCircle } from 'lucide-react'
import {
  MessageScroller, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from '#/components/ui/message-scroller'
import { ConversationMessage } from './ConversationMessage'
import { ConversationActivity } from './ConversationActivity'
import { groupConversation } from '../conversation-activity'
import { RunFailed } from './RunFailed'
import type { DisplayMessage } from './ConversationMessage'

export function ConversationTranscript({ messages, running, failed, draftMarker, actions, input }: {
  messages: DisplayMessage[]
  running: boolean
  failed?: boolean
  draftMarker?: BranchDraft['kind']
  input?: ReactNode
  actions?: {
    entryIds: (string | undefined)[]
    disabled: boolean
    branchDisabled: boolean
    forkDisabled: boolean
    onBranch: (entryId: string) => void
    onFork: (entryId: string) => void
  }
}) {
  const lastPrompt = messages.reduce((index, message, position) => message.role === "user" ? position : index, -1)
  return (
    <MessageScrollerProvider>
      <MessageScroller className="min-h-0 flex-1">
      <MessageScrollerViewport>
        <MessageScrollerContent className="mx-auto max-w-[808px] gap-3.5 px-6 pb-6 pt-3 md:pt-[52px]">
          {groupConversation(messages).map(item => {
            const entryId = item.type === 'message' ? actions?.entryIds[item.index] : undefined
            const content = item.type === 'message' ? <ConversationMessage message={item.message} />
              : <ConversationActivity steps={item.steps} running={running} />
            const user = item.type === 'message' && item.message.role === 'user'
            return (
              <MessageScrollerItem key={entryId ?? `${item.type}-${item.index}`} scrollAnchor={user && item.index === lastPrompt}>
                {actions && entryId
                  ? <MessageBranchActions side={user ? 'user' : 'assistant'} disabled={actions.disabled}
                      branchDisabled={actions.branchDisabled} forkDisabled={actions.forkDisabled}
                      onBranch={() => actions.onBranch(entryId)}
                      onFork={user ? () => actions.onFork(entryId) : undefined}>{content}</MessageBranchActions>
                  : content}
              </MessageScrollerItem>
            )
          })}
          {draftMarker && <MessageScrollerItem><BranchDraftMarker kind={draftMarker} /></MessageScrollerItem>}
          {failed && !running && <MessageScrollerItem><RunFailed /></MessageScrollerItem>}
          {input && <MessageScrollerItem className="flex flex-col gap-3">{input}</MessageScrollerItem>}
          {running && !input && (
            <MessageScrollerItem>
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle aria-hidden="true" className="size-3.5 motion-safe:animate-spin" /> Working…
              </p>
            </MessageScrollerItem>
          )}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
