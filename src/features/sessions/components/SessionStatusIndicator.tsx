import { RadianIcon } from '#/components/RadianIcon'
import type { SessionRow } from '../queries'
import { sessionStatus } from '../session-status'

export function SessionStatusIndicator({ session, sidebar }: { session: SessionRow; sidebar?: boolean }) {
  const status = sessionStatus(session)
  if (status === 'Idle') return null
  const icon = status === 'Failed' ? (sidebar ? 'failed-sidebar' : 'failed')
    : status === 'Needs input' ? (sidebar ? 'needs-input-sidebar' : 'needs-input')
    : 'running'
  return (
    <span className="inline-flex shrink-0 items-center">
      <RadianIcon name={icon} />
      <span className="sr-only">{status === 'Failed' ? 'Run failed' : status}</span>
    </span>
  )
}
