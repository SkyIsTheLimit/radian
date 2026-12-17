import { useId, useState } from 'react'
import { Square } from 'lucide-react'
import type { ReactNode } from 'react'
import { RadianIcon } from '#/components/RadianIcon'
import { Button } from '#/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupTextarea } from '#/components/ui/input-group'
import type { PromptDelivery } from '#/server/sessions/sessions.functions'
import { DraftDeliveryButton } from './DraftDeliveryButton'

export function Composer({
  draft, onDraftChange, onSend, onStop, running, disabled, readOnly, error, folder, tools, attachments, hasAttachments,
}: {
  draft: string
  onDraftChange: (draft: string) => void
  onSend: (delivery?: PromptDelivery) => void
  onStop?: () => void
  running?: boolean
  disabled?: boolean
  readOnly?: boolean
  error?: string
  folder: ReactNode
  tools?: ReactNode
  attachments?: ReactNode
  hasAttachments?: boolean
}) {
  const [delivery, setDelivery] = useState<PromptDelivery>('followUp')
  const hasText = Boolean(draft.trim())
  const showDelivery = Boolean(running && hasText && !hasAttachments && !disabled)
  const imageHoldNotice = useId()
  const waitingToSendImages = running && hasAttachments
  const canSend = (hasText || hasAttachments) && !disabled && !readOnly && !waitingToSendImages
  return (
    <div className="shrink-0 px-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-1">
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <form onSubmit={(event) => {
          event.preventDefault()
          if (canSend) onSend(showDelivery ? delivery : undefined)
        }}>
          <InputGroup className="min-h-[112px] flex-col items-stretch rounded-[18px] border-border bg-card">
            {attachments}
            {waitingToSendImages && (
              <p id={imageHoldNotice} role="status" className="px-3 pt-2 text-xs text-muted-foreground">
                Send this draft when the current reply ends.
              </p>
            )}
            <InputGroupTextarea
              aria-label="Prompt" aria-describedby={waitingToSendImages ? imageHoldNotice : undefined} placeholder="Let's build something cool..."
              rows={2} readOnly={readOnly} value={draft} onChange={(event) => onDraftChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && (canSend || waitingToSendImages)) {
                  event.preventDefault()
                  if (canSend) onSend(showDelivery ? delivery : undefined)
                }
              }}
              className="max-h-40 flex-1 resize-none px-3 py-2.5 text-[15px]"
            />
            <InputGroupAddon align="block-end" className="justify-end p-2">
              {tools && <div className="mr-auto flex min-w-0 items-center gap-1">{tools}</div>}
              {showDelivery ? (
                <DraftDeliveryButton delivery={delivery} onDeliveryChange={setDelivery} />
              ) : running ? (
                <Button type="button" size="icon" aria-label="Stop" className="rounded-full" onClick={onStop}>
                  <Square className="size-3 fill-current" />
                </Button>
              ) : (
                <Button type="submit" size="icon" aria-label="Send prompt" className="rounded-full" disabled={!canSend}>
                  <RadianIcon name="send" />
                </Button>
              )}
            </InputGroupAddon>
          </InputGroup>
        </form>
        {folder}
      </div>
    </div>
  )
}
