import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { DialogClose, DialogDescription, DialogTitle } from '#/components/ui/dialog'
import { RadianIcon } from '#/components/RadianIcon'
import { directoryQuery, foldersQuery } from '../queries'
import { FolderTree } from './FolderTree'

export function FolderBrowser({
  onUseFolder, onNewFolder,
}: {
  onUseFolder: (path: string) => Promise<void>
  onNewFolder: (parentPath: string) => void
}) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const { data, isPending, error } = useQuery(directoryQuery(undefined))
  const registered = useQuery(foldersQuery).data ?? []
  const activePath = selectedPath ?? data?.path
  const name = activePath?.split('/').filter(Boolean).at(-1)
  const useLabel = name ? `Use ${name}` : 'Use Folder'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between">
        <DialogTitle>Choose a Folder</DialogTitle>
        <Button type="button" size="sm" onClick={() => activePath && onNewFolder(activePath)} disabled={!activePath} className="hidden md:inline-flex">
          <RadianIcon name="plus-primary" /> New
        </Button>
      </div>
      <DialogDescription>Browse folders inside your workspace.</DialogDescription>
      <div className="min-h-36 flex-1 overflow-auto md:max-h-[45dvh]">
        {isPending && <p className="text-sm text-muted-foreground">Loading folders…</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
        {data && (
          <FolderTree
            entries={[{ path: data.path, name: data.path.split('/').filter(Boolean).at(-1) ?? '/' }]}
            selectedPath={activePath ?? null} onSelect={setSelectedPath}
            registeredPaths={new Set(registered.map(({ path }) => path))}
            onNewFolder={() => activePath && onNewFolder(activePath)}
          />
        )}
      </div>
      <div className="flex flex-col gap-2 md:flex-row-reverse">
        <Button type="button" disabled={!activePath} onClick={() => activePath && void onUseFolder(activePath).catch(() => {})} className="md:hidden">
          {useLabel}
        </Button>
        <Button type="button" variant="outline" disabled={!activePath} onClick={() => activePath && void onUseFolder(activePath).catch(() => {})} className="hidden md:inline-flex">
          {useLabel}
        </Button>
        <DialogClose render={<Button type="button" variant="outline" className="md:hidden" />}>Back</DialogClose>
        <DialogClose render={<Button type="button" variant="ghost" className="hidden md:inline-flex" />}>Back</DialogClose>
      </div>
    </div>
  )
}
