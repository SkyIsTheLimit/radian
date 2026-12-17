import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { DialogClose, DialogDescription, DialogTitle } from '#/components/ui/dialog'
import { Check, Plus } from 'lucide-react'
import { directoryQuery, foldersQuery } from '../queries'
import type { Folder } from '../queries'
import { FolderTree } from './folder-tree'
import type { FolderTreeEntry } from './folder-tree'

export function FolderBrowser({
  onUseFolder, onNewFolder,
}: {
  onUseFolder: (path: string) => Promise<void>
  onNewFolder: (parentPath: string) => void
}) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const client = useQueryClient()
  const { data, isPending, error } = useQuery(directoryQuery(undefined))
  const registered = useQuery(foldersQuery).data ?? []
  const activePath = selectedPath ?? data?.path
  const name = activePath?.split('/').filter(Boolean).at(-1)
  const useLabel = name ? `Use ${name}` : 'Use Folder'

  function display(folder: Folder, root = false): FolderTreeEntry {
    const added = registered.some(({ path }) => path === folder.path)
    return {
      ...folder,
      suffix: root
        ? <span className="ml-auto shrink-0 rounded-full border border-border px-2 py-1 text-[10px] text-muted-foreground">WORKSPACE ROOT</span>
        : added && (
          <span className="ml-auto flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">
            <Check aria-hidden="true" className="size-[13px] opacity-65" /> ADDED
          </span>
        ),
      selectedAction: (
        <Button type="button" size="xs" variant="outline" onClick={() => onNewFolder(folder.path)} className="rounded-full md:hidden">
          <Plus aria-hidden="true" className="size-3.5" /> New
        </Button>
      ),
      children: (entries) => entries.map((entry) => display(entry)),
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between">
        <DialogTitle>Choose a Folder</DialogTitle>
        <Button type="button" size="sm" onClick={() => activePath && onNewFolder(activePath)} disabled={!activePath} className="hidden md:inline-flex">
          <Plus aria-hidden="true" className="size-4" /> New
        </Button>
      </div>
      <DialogDescription>Browse folders inside your workspace.</DialogDescription>
      <div className="min-h-36 flex-1 overflow-auto md:max-h-[45dvh]">
        {isPending && <p className="text-sm text-muted-foreground">Loading folders…</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
        {data && (
          <FolderTree
            entries={[display({ path: data.path, name: data.path.split('/').filter(Boolean).at(-1) ?? '/' }, true)]}
            selectedPath={activePath ?? null} onSelect={setSelectedPath}
            onExpand={(path) => void client.prefetchQuery(directoryQuery(path))}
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
