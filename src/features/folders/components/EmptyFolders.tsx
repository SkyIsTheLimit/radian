import { RadianIcon } from '#/components/RadianIcon'
import { Button } from '#/components/ui/button'
import {
  Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle,
} from '#/components/ui/empty'
import { AddFolder } from './AddFolder'

export function EmptyFolders() {
  return (
    <>
      <header className="flex items-center justify-between px-6 pt-[max(1.5rem,env(safe-area-inset-top))] md:hidden">
        <h1 className="text-2xl font-semibold">Folders</h1>
        <img src="/radian.svg" width="20" height="20" alt="Radian" />
      </header>
      <div className="absolute inset-x-0 top-[45%] -translate-y-1/2 md:top-[46%]">
        <Empty className="gap-4 border-none p-3">
          <EmptyHeader className="gap-1">
            <EmptyMedia variant="icon" className="mb-3">
              <RadianIcon name="folder-large" />
            </EmptyMedia>
            <EmptyTitle>No Folders Added Yet</EmptyTitle>
            <EmptyDescription>Add a folder to start working inside of it.</EmptyDescription>
          </EmptyHeader>
          <AddFolder renderTrigger={(open) => (
            <Button size="lg" type="button" onClick={open}><RadianIcon name="plus-primary" /> Add Folder</Button>
          )} />
        </Empty>
      </div>
    </>
  )
}
