import type { listSessionBranches } from '#/server/sessions/sessions.functions'
import type { DisplayMessage } from '../conversation/components/ConversationMessage'

export type BranchSnapshot = Awaited<ReturnType<typeof listSessionBranches>>
export type BranchDestination = { id: string; label: string; active: boolean }
export type BranchDraft = { text: string; kind: 'branch' | 'fork' }

export function findBranchDestinations(snapshot: BranchSnapshot): BranchDestination[] {
  // Project native Pi parent links through tool and metadata entries, not transcript offsets.
  const ancestors = new Map<string, string | null>()
  const tips = new Set<string>()
  const firstChild = new Map<string | null, string>()
  const conversationIds: string[] = []
  for (const entry of snapshot.entries) {
    const parent = entry.parentId ? (ancestors.get(entry.parentId) ?? null) : null
    if (entry.role === 'user' || entry.role === 'assistant') {
      ancestors.set(entry.id, entry.id)
      conversationIds.push(entry.id)
      if (!firstChild.has(parent)) firstChild.set(parent, entry.id)
      if (parent) tips.delete(parent)
      tips.add(entry.id)
    } else {
      ancestors.set(entry.id, parent)
    }
  }
  const active = snapshot.activeLeafId ? ancestors.get(snapshot.activeLeafId) : null
  const hasAlternatives = tips.size > 1 || (active && !tips.has(active)) || (!active && tips.size > 0)
  if (!hasAlternatives) return []
  let main = firstChild.get(null)
  while (main && firstChild.has(main)) main = firstChild.get(main)
  let index = 0
  return conversationIds.filter(id => tips.has(id) || id === active).map(id => ({
    id,
    label: id === main ? 'Main' : tips.has(id) ? `Branch ${++index}` : 'Branch point',
    active: id === active,
  })).sort((left, right) => Number(right.id === main) - Number(left.id === main))
}

export function getMessageEntryIds(messages: DisplayMessage[], branch: BranchSnapshot | undefined) {
  if (!branch) return []
  const saved = JSON.parse(branch.messagesJson) as DisplayMessage[]
  // Match native IDs to saved messages only. An in-flight SSE message may not have
  // a Pi entry yet. If identity is ambiguous, withhold the corresponding action.
  const byKey = new Map<string, string | null>()
  for (const [index, message] of saved.entries()) {
    if (message.role !== 'user' && message.role !== 'assistant') continue
    const key = `${message.role}:${message.timestamp}`
    byKey.set(key, byKey.has(key) ? null : branch.messageEntryIds[index])
  }
  return messages.map(message => byKey.get(`${message.role}:${message.timestamp}`) ?? undefined)
}
