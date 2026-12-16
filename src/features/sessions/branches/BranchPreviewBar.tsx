import { LoaderCircleIcon } from 'lucide-react'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'

export function BranchPreviewBar({ pending, applying, error, onContinue, onDismiss }: {
  pending: boolean
  applying: boolean
  error?: string
  onContinue?: () => void
  onDismiss: () => void
}) {
  return (
    <section aria-label="Branch preview" className="mx-auto flex w-full max-w-[808px] shrink-0 flex-col gap-2 px-6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          {pending && <LoaderCircleIcon className="size-4 motion-safe:animate-spin" role="status" aria-label="Loading branch preview" />}
          Branch preview
        </h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onDismiss} disabled={applying}>Dismiss</Button>
          <Button size="sm" onClick={onContinue} disabled={!onContinue || applying}>Continue here</Button>
        </div>
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </section>
  )
}
