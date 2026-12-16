import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Dialog, DialogContent } from '#/components/ui/dialog'
import { Sheet, SheetContent } from '#/components/ui/sheet'
import { useRegisterFolder } from '../mutations'
import type { Folder } from '../queries'
import { FolderBrowser } from './FolderBrowser'
import { NewFolderForm } from './NewFolderForm'

export function AddFolder({
  renderTrigger, onFolderAdded,
}: {
  renderTrigger: (open: () => void) => ReactNode
  onFolderAdded?: (folder: Folder) => void
}) {
  const [view, setView] = useState<'closed' | 'browsing' | { creatingIn: string }>('closed')
  const [mobile, setMobile] = useState(false)
  const register = useRegisterFolder()
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const update = () => setMobile(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const open = view !== 'closed'
  const close = (next: boolean) => { if (!next) setView('closed') }
  const content = (
    <>
      <div className={typeof view === 'object' ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}>
        <FolderBrowser
          onNewFolder={(path) => setView({ creatingIn: path })}
          onUseFolder={async (path) => {
            const folder = await register.mutateAsync(path)
            setView('closed')
            onFolderAdded?.(folder)
          }}
        />
      </div>
      {typeof view === 'object' && (
        <NewFolderForm
          parentPath={view.creatingIn}
          onCreated={() => setView('browsing')}
          onCancel={() => setView('browsing')}
        />
      )}
      {register.error && <p role="alert" className="text-xs text-destructive">{register.error.message}</p>}
    </>
  )
  return (
    <>
      {renderTrigger(() => {
        register.reset()
        setView('browsing')
      })}
      {mobile ? (
        <Sheet open={open} onOpenChange={close}>
          <SheetContent side="bottom" showCloseButton={false} className="flex min-h-[min(592px,75dvh)] flex-col rounded-t-[18px] p-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
            <div aria-hidden="true" className="mx-auto -mt-3 h-1 w-9 shrink-0 rounded-full bg-border" />
            {content}
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={open} onOpenChange={close}>
          <DialogContent showCloseButton={false} className="w-[min(560px,calc(100%-2rem))] max-w-none p-6 sm:max-w-none">
            {content}
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
