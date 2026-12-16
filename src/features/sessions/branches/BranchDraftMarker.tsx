import { Separator } from '#/components/ui/separator'
import type { BranchDraft } from './branch-model'

export function BranchDraftMarker({ kind }: { kind: BranchDraft['kind'] }) {
  return (
    <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 text-xs text-muted-foreground">
      <Separator />
      <div>
        <span className="md:hidden">{kind === 'fork' ? 'Forked' : 'Branched'}</span>
        <span className="hidden md:inline">{kind === 'fork' ? 'Forked into a new session' : 'Branched from an earlier message'}</span>
      </div>
      <Separator />
    </div>
  )
}
