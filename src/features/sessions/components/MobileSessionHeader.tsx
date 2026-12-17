import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronsUpDown, EllipsisVertical } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '#/components/ui/dropdown-menu'
import { sessionsQuery } from '../queries'

export function MobileSessionHeader({ id, folderPath, title }: { id?: string; folderPath?: string; title?: string }) {
  const sessions = useQuery(sessionsQuery).data ?? []
  const active = sessions.find((session) => session.id === id)
  return (
    <header className="flex items-center gap-2 px-6 pt-[max(1rem,env(safe-area-inset-top))] md:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="outline" className="h-11 min-w-0 flex-1 justify-between rounded-lg bg-card px-3" />}>
          <span className="truncate">{title ?? active?.title ?? 'New session'}</span>
          <ChevronsUpDown aria-hidden="true" className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-60">
          <DropdownMenuGroup>
            <DropdownMenuItem nativeButton={false} render={<Link to="/" />}>All sessions</DropdownMenuItem>
            {sessions.filter((session) => session.folderPath === folderPath && session.id !== id).map((session) => (
              <DropdownMenuItem key={session.id} nativeButton={false} render={<Link to="/sessions/$sessionId" params={{ sessionId: session.id }} />}>
                {session.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button aria-label="Session menu" type="button" variant="ghost" size="icon" />}>
          <EllipsisVertical aria-hidden="true" className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem nativeButton={false} render={<Link to="/" />}>Close</DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
