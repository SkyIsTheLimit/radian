export const MODEL_CATALOG = [
  {
    id: "anthropic",
    label: "Anthropic",
    models: [
      { id: "claude-sonnet", label: "Claude Sonnet" },
      { id: "claude-opus", label: "Claude Opus" },
      { id: "claude-haiku", label: "Claude Haiku" },
    ],
  },
  {
    id: "openai",
    label: "OpenAI",
    models: [
      { id: "gpt", label: "GPT" },
      { id: "gpt-mini", label: "GPT mini" },
    ],
  },
  {
    id: "google",
    label: "Google",
    models: [
      { id: "gemini-pro", label: "Gemini Pro" },
      { id: "gemini-flash", label: "Gemini Flash" },
    ],
  },
] as const

export const NEW_SESSION_TITLE = "New session"

export type StepStatus = "running" | "complete"

export type TraceStep = {
  id: string
  title: string
  status: StepStatus
}

export type UserMessage = {
  id: string
  role: "user"
  text: string
  queued: boolean
}

export type AssistantStatus = "streaming" | "complete" | "stopped"

export type AssistantMessage = {
  id: string
  role: "assistant"
  text: string
  steps: TraceStep[]
  status: AssistantStatus
}

export type Message = UserMessage | AssistantMessage

export type Session = {
  title: string
  providerId: string
  modelId: string
  messages: Message[]
}

export function initialSession(): Session {
  const provider = MODEL_CATALOG[0]
  return {
    title: NEW_SESSION_TITLE,
    providerId: provider.id,
    modelId: provider.models[0].id,
    messages: [],
  }
}

export function modelLabel(session: Session): string {
  const provider = MODEL_CATALOG.find((item) => item.id === session.providerId)
  const model = provider?.models.find((item) => item.id === session.modelId)
  return model?.label ?? "Model"
}

export function selectModel(session: Session, providerId: string, modelId: string): Session {
  const provider = MODEL_CATALOG.find((item) => item.id === providerId)
  const model = provider?.models.find((item) => item.id === modelId)
  if (!provider || !model) return session
  return { ...session, providerId, modelId }
}

export function beginTurn(
  session: Session,
  ids: { userId: string; assistantId: string },
  text: string,
): Session {
  return {
    ...session,
    title: titleFromPrompt(session.title, text),
    messages: [
      ...session.messages,
      { id: ids.userId, role: "user", text, queued: false },
      emptyAssistant(ids.assistantId),
    ],
  }
}

export function queueFollowUp(session: Session, userId: string, text: string): Session {
  return {
    ...session,
    messages: [...session.messages, { id: userId, role: "user", text, queued: true }],
  }
}

export function promoteFollowUp(
  session: Session,
  assistantId: string,
): { session: Session; text: string } | null {
  const queued = session.messages.find((message) => message.role === "user" && message.queued)
  if (!queued || queued.role !== "user") return null
  return {
    text: queued.text,
    session: {
      ...session,
      messages: [
        ...session.messages.map((message) =>
          message.id === queued.id && message.role === "user" ? { ...message, queued: false } : message,
        ),
        emptyAssistant(assistantId),
      ],
    },
  }
}

export function applyStep(session: Session, assistantId: string, step: TraceStep): Session {
  return mapAssistant(session, assistantId, (message) => {
    const exists = message.steps.some((item) => item.id === step.id)
    const steps = exists
      ? message.steps.map((item) => (item.id === step.id ? step : item))
      : [...message.steps, step]
    return { ...message, steps }
  })
}

export function appendText(session: Session, assistantId: string, text: string): Session {
  return mapAssistant(session, assistantId, (message) => ({ ...message, text: message.text + text }))
}

export function completeMessage(session: Session, assistantId: string): Session {
  return mapAssistant(session, assistantId, (message) => {
    if (message.status !== "streaming") return message
    return { ...message, status: "complete", steps: finishSteps(message.steps) }
  })
}

export function stopMessage(session: Session, assistantId: string): Session {
  return mapAssistant(session, assistantId, (message) => {
    if (message.status !== "streaming") return message
    return { ...message, status: "stopped", steps: finishSteps(message.steps) }
  })
}

export function streamingAssistant(session: Session): AssistantMessage | null {
  for (let index = session.messages.length - 1; index >= 0; index -= 1) {
    const message = session.messages[index]
    if (message?.role === "assistant" && message.status === "streaming") return message
  }
  return null
}

function emptyAssistant(id: string): AssistantMessage {
  return { id, role: "assistant", text: "", steps: [], status: "streaming" }
}

function titleFromPrompt(current: string, text: string): string {
  if (current !== NEW_SESSION_TITLE) return current
  const line = text.trim().split("\n")[0] ?? ""
  if (line === "") return current
  return line.length > 48 ? `${line.slice(0, 48)}…` : line
}

function finishSteps(steps: TraceStep[]): TraceStep[] {
  return steps.map((step) => (step.status === "running" ? { ...step, status: "complete" } : step))
}

function mapAssistant(
  session: Session,
  assistantId: string,
  update: (message: AssistantMessage) => AssistantMessage,
): Session {
  return {
    ...session,
    messages: session.messages.map((message) =>
      message.role === "assistant" && message.id === assistantId ? update(message) : message,
    ),
  }
}
