import { ChevronRightIcon, GitBranchIcon, InfoIcon, LoaderCircleIcon } from 'lucide-react'
import { RadianIcon } from '#/components/RadianIcon'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '#/components/ui/collapsible'
import type { BranchDestination } from './branch-model'

export function BranchFileTree({ destinations, pending, error, busy, previewId, onSelect }: {
  destinations: BranchDestination[]
  pending: boolean
  busy: boolean
  error?: string
  previewId: string | null
  onSelect: (id: string) => void
}) {
  if (pending) return <LoaderCircleIcon role="status" aria-label="Loading branches" className="size-4 motion-safe:animate-spin" />
  if (error) return <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>

  return (
    <div className="flex flex-col gap-3">
      {busy && <Alert role="status">
        <InfoIcon />
        <AlertDescription>You can switch branches once the current reply finishes.</AlertDescription>
      </Alert>}
      {destinations.length ? <Collapsible defaultOpen>
        <CollapsibleTrigger render={<Button variant="ghost" type="button" size="sm" className="w-full justify-start" />}>
          <ChevronRightIcon className="group-data-panel-open/button:rotate-90" />
          <RadianIcon name="folder-tree" />
          Main
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="ml-4 flex flex-col gap-1">
            {destinations.map(destination => (
              <li key={destination.id}>
                <Button
                  type="button"
                  variant={previewId === destination.id ? 'secondary' : 'ghost'}
                  size="sm"
                  className="w-full justify-start"
                  disabled={busy}
                  aria-current={destination.active ? 'true' : undefined}
                  onClick={() => onSelect(destination.id)}
                >
                  <GitBranchIcon data-icon="inline-start" />{destination.label}
                  {destination.active && <span className="ml-auto text-xs text-muted-foreground">Current</span>}
                </Button>
              </li>
            ))}
          </ul>
        </CollapsibleContent>
      </Collapsible> : <p className="text-sm text-muted-foreground">No branches yet.</p>}
    </div>
  )
}
