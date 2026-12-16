import { SettingsIcon } from 'lucide-react'
import { RadianIcon } from '#/components/RadianIcon'
import { Button } from '#/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '#/components/ui/dialog'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '#/components/ui/sheet'
import { SettingsInventory } from './SettingsInventory'

export function AgentSettings({ folderPath }: { folderPath?: string }) {
  const name = folderPath?.split(/[\\/]/).filter(Boolean).at(-1) ?? folderPath
  const folder = folderPath && (
    <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      <RadianIcon name="folder-tree" className="shrink-0" />
      <span className="truncate">{name}</span>
    </span>
  )

  return (
    <>
      <div className="md:hidden">
        <Sheet>
          <SheetTrigger render={<Button type="button" aria-label="Settings" variant="outline" size="icon-sm" />}>
            <SettingsIcon />
          </SheetTrigger>
          <SheetContent side="bottom" showCloseButton={false} className="data-[side=bottom]:h-[min(470px,85dvh)] rounded-t-[18px] p-6">
            <div aria-hidden="true" className="mx-auto -mt-3 mb-2 h-1 w-9 shrink-0 rounded-full bg-border" />
            <header className="flex shrink-0 items-center justify-between gap-3 pb-2">
              <SheetTitle className="text-xl font-semibold">Settings</SheetTitle>{folder}
            </header>
            <SettingsInventory folderPath={folderPath} />
          </SheetContent>
        </Sheet>
      </div>
      <div className="hidden md:block">
        <Dialog>
          <DialogTrigger render={<Button type="button" aria-label="Settings" variant="outline" size="icon-sm" />}>
            <SettingsIcon />
          </DialogTrigger>
          <DialogContent className="flex h-[min(452px,85dvh)] max-w-[580px] flex-col rounded-2xl px-[22px] py-5 sm:max-w-[580px]">
            <header className="flex shrink-0 items-center justify-between gap-3 pb-2 pr-9">
              <DialogTitle className="text-xl font-semibold">Settings</DialogTitle>{folder}
            </header>
            <SettingsInventory folderPath={folderPath} />
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}
