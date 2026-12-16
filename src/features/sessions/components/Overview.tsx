import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { RadianIcon } from '#/components/RadianIcon'
import { Button } from '#/components/ui/button'
import { EmptyFolders } from '#/features/folders/components/EmptyFolders'
import { foldersQuery } from '#/features/folders/queries'
import { SessionActivity } from './SessionActivity'

export function Overview() {
  const folders = useQuery(foldersQuery)
  if (folders.isPending) return <p className="p-6 text-sm text-muted-foreground">Loading folders…</p>
  if (folders.error) return <p role="alert" className="p-6 text-sm text-destructive">{folders.error.message}</p>
  if (!folders.data.length) return <EmptyFolders />

  return (
    <div className="h-full overflow-y-auto px-6 pb-8 pt-[max(1.5rem,env(safe-area-inset-top))] md:pt-[105px]">
      <div className="mx-auto flex max-w-[760px] flex-col gap-10 md:gap-[18px]">
        <header className="flex items-center justify-between md:block">
          <h1 className="text-2xl font-semibold md:hidden">Sessions</h1>
          <Button nativeButton={false} render={<Link to="/sessions/new" />} className="md:hidden"><RadianIcon name="plus-primary" /> New</Button>
          <h1 className="hidden text-[28px] font-semibold md:block">Recent activity</h1>
          <p className="mt-3 hidden text-sm text-muted-foreground md:block">Pick up a session from any folder.</p>
        </header>
        <SessionActivity />
      </div>
    </div>
  )
}
