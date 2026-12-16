import { Link } from '@tanstack/react-router'
import { RadianIcon } from '#/components/RadianIcon'
import { formatSessionTime } from '../format-session-time'
import { sessionStatus } from '../session-status'
import type { SessionRow } from '../queries'

export function SessionActivityItem({ session }: { session: SessionRow }) {
  const folderName = session.folderPath.split('/').filter(Boolean).at(-1) ?? '/'
  return (
    <Link
      to="/sessions/$sessionId"
      params={{ sessionId: session.id }}
      className="flex min-w-0 flex-col gap-1.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex items-center gap-2 text-[15px] font-semibold leading-5">
        {sessionStatus(session) === 'Running' && <RadianIcon name="running" />}
        <span className="truncate">{session.title}</span>
      </span>
      {session.preview && <span className="truncate text-sm text-muted-foreground">{session.preview}</span>}
      <span className="flex items-center gap-2 text-[13px] text-muted-foreground">
        {formatSessionTime(session.updatedAt)} <span aria-hidden="true">·</span>
        <RadianIcon name="folder-small" /> {folderName}
      </span>
    </Link>
  )
}
