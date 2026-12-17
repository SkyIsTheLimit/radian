import { useState } from 'react'
import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { SheetClose } from '#/components/ui/sheet'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Check, Plus } from 'lucide-react'
import type { Folder } from '../queries'

export function FolderPickerList({
  folders, activePath, onSelect, onAddFolder, mobile,
}: {
  folders: Folder[]
  activePath?: string
  onSelect: (path: string) => void
  onAddFolder: () => void
  mobile?: boolean
}) {
  const [search, setSearch] = useState('')
  const Close = mobile ? SheetClose : PopoverPrimitive.Close
  const normalized = search.trim().toLocaleLowerCase()
  const visible = folders.filter((folder) => folder.path.toLocaleLowerCase().includes(normalized))
  return (
    <div className="flex min-h-0 flex-col gap-2">
      <Input aria-label="Search folders" placeholder="Search Folders..." value={search} onChange={(event) => setSearch(event.target.value)} />
      <ul className="flex max-h-[45dvh] flex-col gap-1 overflow-auto">
        {visible.map((folder) => (
          <li key={folder.path}>
            <Close render={<Button type="button" variant="ghost" className="h-auto min-h-11 w-full justify-start" />} onClick={() => onSelect(folder.path)}>
              <span className="flex min-w-0 flex-1 flex-col items-start py-1 text-left">
                <span className="max-w-full truncate">{folder.name}</span>
                <span className="max-w-full truncate text-xs text-muted-foreground">{folder.path}</span>
              </span>
              {folder.path === activePath && <Check aria-hidden="true" className="size-[13px] opacity-65" />}
            </Close>
          </li>
        ))}
      </ul>
      <Close render={<Button type="button" variant="outline" className="w-full" />} onClick={onAddFolder}>
        <Plus aria-hidden="true" className="size-3.5" /> Add Folder
      </Close>
    </div>
  )
}
