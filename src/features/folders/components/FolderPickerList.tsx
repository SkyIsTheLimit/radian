import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { RadianIcon } from '#/components/RadianIcon'
import type { Folder } from '../queries'

export function FolderPickerList({
  folders, activePath, onSelect, onAddFolder,
}: {
  folders: Folder[]
  activePath?: string
  onSelect: (path: string) => void
  onAddFolder: () => void
}) {
  const [search, setSearch] = useState('')
  const normalized = search.trim().toLocaleLowerCase()
  const visible = folders.filter((folder) => folder.path.toLocaleLowerCase().includes(normalized))
  return (
    <div className="flex min-h-0 flex-col gap-2">
      <Input aria-label="Search folders" placeholder="Search Folders..." value={search} onChange={(event) => setSearch(event.target.value)} />
      <ul className="flex max-h-[45dvh] flex-col gap-1 overflow-auto">
        {visible.map((folder) => (
          <li key={folder.path}>
            <Button type="button" variant="ghost" className="h-auto min-h-11 w-full justify-start" onClick={() => onSelect(folder.path)}>
              <span className="flex min-w-0 flex-1 flex-col items-start py-1 text-left">
                <span className="max-w-full truncate">{folder.name}</span>
                <span className="max-w-full truncate text-xs text-muted-foreground">{folder.path}</span>
              </span>
              {folder.path === activePath && <RadianIcon name="check" />}
            </Button>
          </li>
        ))}
      </ul>
      <Button type="button" variant="outline" className="w-full" onClick={onAddFolder}>
        <RadianIcon name="plus" /> Add Folder
      </Button>
    </div>
  )
}
