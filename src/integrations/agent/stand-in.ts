export type StandInKind = "reply" | "steer"

export type StandInStep = {
  id: string
  title: string
  status: "running" | "complete"
}

export type StandInEvent = { type: "step"; step: StandInStep } | { type: "text"; text: string }

export type StandInRequest = {
  prompt: string
  modelLabel: string
  kind: StandInKind
  signal: AbortSignal
  runKey: string
  wait?: (ms: number, signal: AbortSignal) => Promise<void>
}

const STEP_MS = 550
const LINE_MS = 220
const LINE_COUNT = 32

export async function* streamStandIn(request: StandInRequest): AsyncGenerator<StandInEvent> {
  const wait = request.wait ?? pause
  const steps = request.kind === "steer" ? steerSteps(request.runKey) : replySteps(request.runKey, request.modelLabel)
  for (const step of steps) {
    if (request.signal.aborted) return
    yield { type: "step", step: { id: step.id, title: step.running, status: "running" } }
    await wait(STEP_MS, request.signal)
    if (request.signal.aborted) return
    yield { type: "step", step: { id: step.id, title: step.done, status: "complete" } }
  }
  for (const line of replyLines(request)) {
    if (request.signal.aborted) return
    yield { type: "text", text: `${line}\n` }
    await wait(LINE_MS, request.signal)
  }
}

function replySteps(runKey: string, modelLabel: string) {
  return [
    { id: `${runKey}-read`, running: "Reading the prompt", done: "Read the prompt" },
    { id: `${runKey}-local`, running: "Checking the local stand-in", done: "Checked the local stand-in" },
    { id: `${runKey}-compose`, running: `Composing with ${modelLabel}`, done: `Composed with ${modelLabel}` },
  ]
}

function steerSteps(runKey: string) {
  return [
    { id: `${runKey}-steer`, running: "Steering this run", done: "Steered this run" },
    { id: `${runKey}-compose`, running: "Composing the steered reply", done: "Composed the steered reply" },
  ]
}

function replyLines(request: StandInRequest): string[] {
  const passage =
    request.kind === "steer"
      ? `Steering this run toward “${request.prompt}”. The local stand-in continues the same reply in this browser. No tailnet agent is connected. The selected model label is ${request.modelLabel}. The rest of this reply follows that steer. Stop still ends the run and keeps what has already streamed. Another steer can change it again. A follow up waits until this run finishes.`
      : `The local stand-in is streaming this reply in the browser. No tailnet agent is connected. The selected model label is ${request.modelLabel}. You asked: ${request.prompt}. Stop ends this run and keeps what has already streamed. Steer changes the rest of this run. Follow up waits and runs after this one finishes. The trace above is this stand-in, not a connected agent. This reply stays on screen so the thread can scroll behind the header and the composer.`
  const lines = passage.split(/(?<=\.)\s+/).filter((line) => line !== "")
  const pad = [
    "The local stand-in is still streaming, with no tailnet agent connected.",
    "Stop, steer, and follow up stay available while this run is open.",
    "The thread can scroll behind the header and the composer.",
  ]
  while (lines.length < LINE_COUNT) {
    const line = pad[lines.length % pad.length]
    if (line) lines.push(line)
  }
  return lines
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve()
      return
    }
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer)
        resolve()
      },
      { once: true },
    )
  })
}
