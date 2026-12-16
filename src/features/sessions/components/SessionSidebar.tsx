import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { RadianIcon } from '#/components/RadianIcon'
import { AddFolder } from '#/features/folders/components/add-folder'
import { foldersQuery } from '#/features/folders/queries'
import { useCreateSession } from '../mutations'
import { sessionQuery, sessionsQuery } from '../queries'
import { FolderSessions } from './FolderSessions'

export function SessionSidebar() {
  const navigate = useNavigate()
  const params = useParams({ strict: false })
  const id = 'sessionId' in params && typeof params.sessionId === 'string' ? params.sessionId : ''
  const activeSession = useQuery({ ...sessionQuery(id), enabled: !!id }).data
  const folders = useQuery(foldersQuery).data ?? []
  const sessions = useQuery(sessionsQuery).data ?? []
  const create = useCreateSession()

  function newSession() {
    if (!activeSession) {
      void navigate({ to: '/sessions/new' })
      return
    }
    create.mutate(activeSession.folderPath, {
      onSuccess: (session) => void navigate({
        to: '/sessions/$sessionId', params: { sessionId: session.id },
      }),
    })
  }

  return (
    <aside className="hidden h-dvh w-[266px] shrink-0 flex-col border-r border-border bg-card px-4 pb-5 pt-5 md:flex">
      <Link
        to="/"
        activeOptions={{ exact: true }}
        activeProps={{ className: folders.length ? 'bg-background text-foreground' : undefined }}
        className="group/overview flex h-[34px] items-center gap-2 rounded-[7px] px-2.5 text-sm text-muted-foreground hover:bg-background hover:text-foreground"
      >
        <RadianIcon name="home" className={folders.length ? "group-aria-[current=page]/overview:hidden" : undefined} />
        {folders.length > 0 && <RadianIcon name="home-active" className="hidden group-aria-[current=page]/overview:block" />}
        Overview
      </Link>
      <div className="mt-5 flex items-center justify-between px-2.5">
        <h2 className="text-xs text-muted-foreground">Folders</h2>
        <AddFolder renderTrigger={(open) => (
          <Button type="button" size="icon-sm" variant="ghost" onClick={open} aria-label="Add folder">
            <RadianIcon name="plus" />
          </Button>
        )} />
      </div>
      <div className="ml-2.5 mt-5">
        <Button type="button" variant="outline" disabled={create.isPending} onClick={newSession}>
          <RadianIcon name="plus" /> New session
        </Button>
      </div>
      {create.error && <p role="alert" className="mt-2 text-xs text-destructive">{create.error.message}</p>}
      <nav aria-label="Folders and sessions" className="mt-2 flex min-h-0 flex-1 flex-col gap-2 overflow-auto">
        {!folders.length && <p className="text-[13px] text-muted-foreground">No folders added</p>}
        {folders.map((folder) => (
          <FolderSessions key={folder.path} folder={folder} sessions={sessions.filter((session) => session.folderPath === folder.path)} />
        ))}
      </nav>
      <img src="/favicon.svg" alt="Radian" width="20" height="20" className="ml-2.5 mt-3" />
    </aside>
  )
}
