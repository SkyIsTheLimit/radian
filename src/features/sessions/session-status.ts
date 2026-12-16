import type { SessionRow } from './queries'

export function sessionStatus(session: SessionRow) {
  return session.isStreaming ? 'Running' : 'Idle'
}
