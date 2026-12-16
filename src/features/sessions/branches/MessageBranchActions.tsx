import { useState } from 'react'
import type { ReactNode } from 'react'
import { GitBranchIcon, GitForkIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '#/components/ui/popover'

export function MessageBranchActions({ children, side, disabled, branchDisabled, onBranch, onFork }: {
  children: ReactNode
  side: 'user' | 'assistant'
  disabled: boolean
  branchDisabled: boolean
  onBranch: () => void
  onFork?: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger nativeButton={false} disabled={disabled}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a, button, summary')) event.preventBaseUIHandler()
          if (window.getSelection()?.toString()) event.preventBaseUIHandler()
        }}
        render={<div
          role="button" tabIndex={0} aria-label={side === 'user' ? 'Prompt actions' : 'Response actions'}
          className="w-full cursor-pointer rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring"
        />}>
        {children}
      </PopoverTrigger>
      <PopoverContent align={side === 'user' ? 'end' : 'start'} side="bottom" className="w-auto flex-row p-1">
        {onFork && <Button type="button" variant="ghost" size="sm" onClick={() => { setOpen(false); onFork() }} disabled={disabled}>
          <GitForkIcon data-icon="inline-start" />Fork
        </Button>}
        <Button type="button" variant="ghost" size="sm" onClick={() => { setOpen(false); onBranch() }} disabled={disabled || branchDisabled}>
          <GitBranchIcon data-icon="inline-start" />Branch
        </Button>
      </PopoverContent>
    </Popover>
  )
}
