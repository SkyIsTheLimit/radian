const minute = 60_000
const hour = 60 * minute
const day = 24 * hour

export function formatSessionTime(timestamp: string) {
  const age = Math.max(0, Date.now() - Date.parse(timestamp))
  const relative = new Intl.RelativeTimeFormat('en', { numeric: 'always' })
  if (age < minute) return 'A few seconds ago'
  if (age < hour) return relative.format(-Math.floor(age / minute), 'minute')
  if (age < day) return relative.format(-Math.floor(age / hour), 'hour')
  return relative.format(-Math.floor(age / day), 'day')
}
