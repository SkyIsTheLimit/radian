import { Link } from '@tanstack/react-router'
import { ChevronRight, FolderIcon } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '#/components/ui/collapsible'
import type { Folder } from '#/features/folders/queries'
import { SessionStatusIndicator } from './SessionStatusIndicator'
import type { SessionRow } from '../queries'

export function FolderSessions({ folder, sessions }: { folder: Folder; sessions: SessionRow[] }) {
  return (
    <Collapsible defaultOpen className="group/folder flex flex-col gap-1">
      <CollapsibleTrigger className="group/trigger flex h-8 min-w-0 items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-muted">
        <ChevronRight aria-hidden="true" className="size-[13px] group-data-[panel-open]/trigger:rotate-90" />
        <FolderIcon aria-hidden="true" className="size-[15px]" />
        <span className="truncate">{folder.name}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-1 pl-3">
        {sessions.map((session) => (
          <Link
            key={session.id}
            to="/sessions/$sessionId"
            params={{ sessionId: session.id }}
            activeProps={{ className: 'bg-background text-foreground', 'aria-current': 'page' }}
            className="group/trigger flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground hover:bg-background hover:text-foreground"
          >
            <SessionStatusIndicator session={session} sidebar />
            <span className="truncate">{session.title}</span>
          </Link>
        ))}
      </CollapsibleContent>
    </Collapsible>
  )
}
