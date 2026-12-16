import type { ReactNode } from 'react'
import { GitBranchIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '#/components/ui/sheet'

export function BranchControls({ hasBranches, desktopOpen, mobileOpen, onDesktopToggle, onMobileToggle, children }: {
  hasBranches: boolean
  desktopOpen: boolean
  mobileOpen: boolean
  onDesktopToggle: () => void
  onMobileToggle: (open: boolean) => void
  children: ReactNode
}) {
  const variant = hasBranches ? 'outline' : 'ghost'
  return (
    <>
      <div className="hidden lg:block">
        <Button
          aria-label="View branches" aria-controls={desktopOpen ? 'session-branches' : undefined}
          aria-expanded={desktopOpen} variant={variant} size="icon-sm" type="button" onClick={onDesktopToggle}
        >
          <GitBranchIcon />
        </Button>
      </div>
      <div className="lg:hidden">
        <Sheet open={mobileOpen} onOpenChange={onMobileToggle}>
          <SheetTrigger render={<Button aria-label="View branches" variant={variant} size="icon-sm" type="button" />}>
            <GitBranchIcon />
          </SheetTrigger>
          <SheetContent side="bottom" className="lg:hidden min-h-58 max-h-[60dvh] overflow-y-auto rounded-t-2xl pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div aria-hidden className="mx-auto mt-3 h-1 w-9 rounded-full bg-border" />
            <SheetHeader className="px-6 py-0">
              <SheetTitle>Branches</SheetTitle>
            </SheetHeader>
            <div className="px-6">{children}</div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  )
}
