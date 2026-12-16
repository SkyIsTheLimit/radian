export type ConversationPart = {
  type: string
  text?: string
  thinking?: string
  mimeType?: string
  data?: string
  id?: string
  name?: string
  arguments?: Record<string, unknown>
}

export type DisplayMessage = {
  role: string
  timestamp: number
  content?: string | ConversationPart[]
  toolCallId?: string
  toolName?: string
  isError?: boolean
  text?: string
}

export type ActivityStep = {
  label: string
  icon: 'activity-file' | 'activity-terminal' | 'activity-reasoning'
  detail?: string
  output?: string
  failed?: boolean
  pending?: boolean
}

type ConversationItem =
  | { type: 'message'; index: number; message: DisplayMessage }
  | { type: 'activity'; index: number; steps: ActivityStep[] }

export function messageText(message: DisplayMessage) {
  const { content, text } = message
  if (typeof content === 'string') return content
  return content?.filter((part) => part.type === 'text')
    .map((part) => part.text ?? '').join('') ?? text ?? ''
}

export function groupConversation(messages: DisplayMessage[]) {
  const pendingCalls = new Map<string, ConversationPart>()
  const results = new Map<ConversationPart, DisplayMessage>()
  const matchedResults = new Set<DisplayMessage>()
  for (const message of messages) {
    if (message.role === 'assistant' && Array.isArray(message.content)) {
      for (const part of message.content) {
        if (part.type === 'toolCall' && part.id) pendingCalls.set(part.id, part)
      }
    }
    if (message.role === 'toolResult' && message.toolCallId) {
      const call = pendingCalls.get(message.toolCallId)
      if (call) {
        results.set(call, message)
        matchedResults.add(message)
        pendingCalls.delete(message.toolCallId)
      }
    }
  }

  const items: ConversationItem[] = []
  let group: Extract<ConversationItem, { type: 'activity' }> | undefined
  function append(index: number, step: ActivityStep) {
    if (!group) {
      group = { type: 'activity', index, steps: [] }
      items.push(group)
    }
    group.steps.push(step)
  }

  for (const [index, message] of messages.entries()) {
    if (message.role === 'toolResult') {
      if (!matchedResults.has(message)) {
        append(index, toolStep(message.toolName ?? 'Tool result', undefined, message))
      }
      continue
    }
    const parts = Array.isArray(message.content) ? message.content : []
    if (message.role !== 'assistant' || messageText(message)) {
      group = undefined
      items.push({ type: 'message', index, message })
    }
    if (message.role === 'assistant') {
      for (const part of parts) {
        if (part.type === 'thinking' && part.thinking?.trim()) {
          append(index, { label: 'Thinking', icon: 'activity-reasoning', detail: part.thinking })
        }
        if (part.type === 'toolCall') {
          append(index, toolStep(part.name ?? 'Tool', part.arguments, results.get(part)))
        }
      }
    }
  }
  return items
}

function toolStep(name: string, args: ConversationPart['arguments'], result?: DisplayMessage): ActivityStep {
  const command = typeof args?.command === 'string' ? args.command : undefined
  const file = typeof args?.path === 'string' ? args.path
    : typeof args?.file_path === 'string' ? args.file_path : undefined
  const context = command ?? file
  return {
    label: context ? `${name} · ${context}` : name,
    icon: command ? 'activity-terminal' : 'activity-file',
    output: result && messageText(result),
    failed: result?.isError,
    pending: !result,
  }
}
