import { useQuery } from '@tanstack/react-query'
import { sessionsQuery } from '../queries'
import type { SessionRow } from '../queries'
import { SessionActivityItem } from './SessionActivityItem'

export function SessionActivity() {
  const { data, isPending, error } = useQuery(sessionsQuery)
  if (isPending) return <p className="text-sm text-muted-foreground">Loading sessions…</p>
  if (error) return <p role="alert" className="text-sm text-destructive">{error.message}</p>
  if (!data.length) return <p className="text-sm text-muted-foreground">No sessions yet.</p>

  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  const groups: Record<string, SessionRow[]> = {}
  for (const session of data) {
    const date = new Date(session.updatedAt).toDateString()
    const key = date === today.toDateString() ? 'Today'
      : date === yesterday.toDateString() ? 'Yesterday' : 'A few days ago'
    ;(groups[key] ??= []).push(session)
  }
  return (
    <div className="flex flex-col gap-8">
      {Object.entries(groups).map(([label, sessions]) => (
        <section key={label} aria-label={label} className="flex flex-col gap-4">
          <h2 className="text-[13px] font-normal text-muted-foreground">{label}</h2>
          <div className="flex flex-col gap-8">
            {sessions.map((session) => <SessionActivityItem key={session.id} session={session} />)}
          </div>
        </section>
      ))}
    </div>
  )
}
