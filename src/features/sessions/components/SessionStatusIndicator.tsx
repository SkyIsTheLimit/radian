import { Circle } from 'lucide-react'
import { cn } from '#/lib/utils'
import type { SessionRow } from '../queries'
import { sessionStatus } from '../session-status'

export function SessionStatusIndicator({ session, sidebar }: { session: SessionRow; sidebar?: boolean }) {
  const status = sessionStatus(session)
  if (status === 'Idle') return null

  const compact = sidebar && status !== 'Running'
  const color = status === 'Failed' ? (compact ? 'text-[#f5636b]' : 'text-destructive')
    : status === 'Needs input' ? (compact ? 'text-[#f7b54d]' : 'text-[#fabf24]')
    : 'text-[#22c55e]'

  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center', compact ? 'size-1.5' : 'size-4', color)}>
      <Circle aria-hidden="true" size={compact ? 7 : 8.5} fill="currentColor" strokeWidth={0} className="shrink-0" />
      <span className="sr-only">{status === 'Failed' ? 'Run failed' : status}</span>
    </span>
  )
}
