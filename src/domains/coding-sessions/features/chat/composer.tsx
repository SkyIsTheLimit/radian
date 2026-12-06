import type { FormEvent } from "react"
import { PlusIcon } from "lucide-react"
import { Button } from "@/shared/ui/button"
import { Textarea } from "@/shared/ui/textarea"
import { ComposerControls } from "./composer-controls"
import { ModelMenu } from "./model-menu"

export function Composer({
  draft,
  streaming,
  label,
  providerId,
  modelId,
  onDraft,
  onSend,
  onStop,
  onSteer,
  onFollowUp,
  onSelectModel,
}: {
  draft: string
  streaming: boolean
  label: string
  providerId: string
  modelId: string
  onDraft: (value: string) => void
  onSend: () => void
  onStop: () => void
  onSteer: () => void
  onFollowUp: () => void
  onSelectModel: (providerId: string, modelId: string) => void
}) {
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!streaming) onSend()
  }

  return (
    <form className="fixed right-0 bottom-0 left-0 z-20 md:left-56" onSubmit={submit}>
      <div className="pointer-events-none h-8 bg-gradient-to-t from-background to-transparent" />
      <div className="bg-background px-4 pb-4">
        <div className="relative mx-auto w-full max-w-3xl">
          <Textarea
            value={draft}
            aria-label="Prompt"
            placeholder="Write a prompt"
            rows={3}
            className="max-h-48 min-h-32 resize-none overflow-y-auto pb-16"
            onChange={(event) => onDraft(event.target.value)}
          />
          <div className="absolute inset-x-2 bottom-2 flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label="Add" className="shrink-0">
              <PlusIcon data-icon="inline-start" />
            </Button>
            <ModelMenu label={label} providerId={providerId} modelId={modelId} onSelect={onSelectModel} />
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <ComposerControls
                draft={draft}
                streaming={streaming}
                onStop={onStop}
                onSteer={onSteer}
                onFollowUp={onFollowUp}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
