import { useQuery } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '#/components/ui/sheet'
import { Popover, PopoverContent, PopoverTrigger } from '#/components/ui/popover'
import { ChevronDown, Folder } from 'lucide-react'
import { foldersQuery } from '../queries'
import { FolderPickerList } from './FolderPickerList'

export function FolderSwitcher({
  activePath, onSelect, onAddFolder,
}: {
  activePath?: string
  onSelect: (path: string) => void
  onAddFolder: () => void
}) {
  const folders = useQuery(foldersQuery).data ?? []
  const label = folders.find((folder) => folder.path === activePath)?.name ?? 'Select a folder'
  const glyphs = <><Folder aria-hidden="true" className="size-[15px]" /> {label} <ChevronDown aria-hidden="true" className="size-[13px]" /></>

  return (
    <>
      <div className="md:hidden">
        <Sheet>
          <SheetTrigger render={<Button type="button" size="sm" variant="ghost" />}>{glyphs}</SheetTrigger>
          <SheetContent side="bottom" showCloseButton={false} className="flex flex-col rounded-t-[18px] p-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
            <div aria-hidden="true" className="mx-auto -mt-3 h-1 w-9 rounded-full bg-border" />
            <SheetTitle>Folders</SheetTitle>
            <FolderPickerList folders={folders} activePath={activePath} onSelect={onSelect} onAddFolder={onAddFolder} mobile />
          </SheetContent>
        </Sheet>
      </div>
      <div className="hidden md:block">
        <Popover>
          <PopoverTrigger render={<Button type="button" size="sm" variant="ghost" />}>{glyphs}</PopoverTrigger>
          <PopoverContent align="start" side="top" className="w-[372px] bg-card p-3.5">
            <h2 className="text-lg font-semibold">Folders</h2>
            <FolderPickerList folders={folders} activePath={activePath} onSelect={onSelect} onAddFolder={onAddFolder} />
          </PopoverContent>
        </Popover>
      </div>
    </>
  )
}
