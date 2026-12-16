import type { SessionRow } from './queries'

export function sessionStatus(session: SessionRow) {
  if (session.isStreaming) return 'Running'
  return session.runFailed ? 'Failed' : 'Idle'
}
