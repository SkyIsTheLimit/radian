import { ArrowUpIcon, CircleStopIcon, ListPlusIcon, NavigationIcon } from "lucide-react"
import { Button } from "@/shared/ui/button"

export function ComposerControls({
  draft,
  streaming,
  onStop,
  onSteer,
  onFollowUp,
}: {
  draft: string
  streaming: boolean
  onStop: () => void
  onSteer: () => void
  onFollowUp: () => void
}) {
  const text = draft.trim()
  if (streaming && text) {
    return (
      <>
        <Button type="button" size="icon" variant="outline" aria-label="Steer" onClick={onSteer}>
          <NavigationIcon data-icon="inline-start" />
        </Button>
        <Button type="button" size="icon" variant="outline" aria-label="Follow up" onClick={onFollowUp}>
          <ListPlusIcon data-icon="inline-start" />
        </Button>
      </>
    )
  }
  if (streaming) {
    return (
      <Button type="button" size="icon" aria-label="Stop" onClick={onStop}>
        <CircleStopIcon data-icon="inline-start" />
      </Button>
    )
  }
  return (
    <Button type="submit" size="icon" aria-label="Send" disabled={text === ""}>
      <ArrowUpIcon data-icon="inline-start" />
    </Button>
  )
}
