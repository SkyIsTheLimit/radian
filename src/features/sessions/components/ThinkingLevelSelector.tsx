import { useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '#/components/ui/popover'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '#/components/ui/sheet'
import type { SessionModelCatalog } from '../queries'

type Thinking = NonNullable<SessionModelCatalog['thinking']>
type Level = Thinking['current']

function label(level: Level) {
  return level === 'xhigh' ? 'Extra high' : level.charAt(0).toUpperCase() + level.slice(1)
}

export function ThinkingLevelSelector({ thinking, pending, error, onSelect }: {
  thinking: Thinking
  pending: boolean
  error?: string
  onSelect: (level: Level, close: () => void) => void
}) {
  const [surface, setSurface] = useState<'popover' | 'sheet' | null>(null)
  const current = label(thinking.current)
  if (thinking.available.length < 2) {
    return <span className="px-1.5 text-xs text-muted-foreground" title="This model has no adjustable thinking level">{current}</span>
  }
  const choices = (
    <div className="grid gap-1">
      {thinking.available.map((level) => (
        <Button key={level} type="button" variant="ghost" className="h-11 justify-between aria-pressed:bg-muted md:h-8"
          aria-pressed={thinking.current === level} disabled={pending}
          onClick={() => onSelect(level, () => setSurface(null))}>
          {label(level)}
          {thinking.current === level && <Check aria-hidden="true" />}
        </Button>
      ))}
      {error && <p role="alert" className="px-2 text-sm text-destructive">{error}</p>}
    </div>
  )

  return (
    <>
      <div className="shrink-0 md:hidden">
        <Sheet open={surface === 'sheet'} onOpenChange={(open) => setSurface(open ? 'sheet' : null)}>
          <SheetTrigger render={<Button type="button" variant="ghost" size="sm"
            aria-label={`Thinking level: ${current}`} className="h-11 px-1.5 text-muted-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground" />}>{current}</SheetTrigger>
          <SheetContent side="bottom" initialFocus={false} showCloseButton={false}
            className="max-h-[75dvh] gap-3 overflow-y-auto rounded-t-[18px] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div aria-hidden="true" className="mx-auto -mt-3 h-1 w-9 shrink-0 rounded-full bg-border" />
            <SheetTitle>Thinking level</SheetTitle>
            {surface === 'sheet' && choices}
          </SheetContent>
        </Sheet>
      </div>
      <div className="hidden md:block">
        <Popover open={surface === 'popover'} onOpenChange={(open) => setSurface(open ? 'popover' : null)}>
          <PopoverTrigger render={<Button type="button" variant="ghost" size="sm"
            aria-label={`Thinking level: ${current}`} className="px-1.5 text-muted-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground" />}>{current}</PopoverTrigger>
          <PopoverContent side="top" align="start" sideOffset={8} className="w-52">
            <PopoverTitle className="px-2 text-xs text-muted-foreground">Thinking level</PopoverTitle>
            {surface === 'popover' && choices}
          </PopoverContent>
        </Popover>
      </div>
    </>
  )
}
