import type { PromptDelivery } from './sessions.functions'
import { randomUUID } from 'node:crypto'
import type { AgentSession, AgentSessionEvent, RpcExtensionUIResponse } from '@earendil-works/pi-coding-agent'
import { listFolders, requireRegisteredFolder } from '../folders/folders.server'
import {
  discoverPiSessions, forkPiSession, getLivePiSession, getPiBranchState, getPiConversationEntry,
  listGlobalPiModels, listPiModels, newPiSession, projectPiBranch, readPiBranchState, resumePiSession, selectPiModel, selectPiThinkingLevel,
} from '../pi/pi.server'
import { bindPiInput, cancelPiInputs, pendingPiInputs, respondToPiInput } from '../pi/extension-input.server'
import type { PiInput } from '../pi/extension-input.server'

import { validatePromptImages } from './prompt-images.server'

const opening = new Map<string, Promise<AgentSession>>()
const forking = new Map<string, Promise<unknown>>()
const drafts = new Map<string, { folderPath: string; updatedAt: string }>()

type RunListener = (json: string, index: number) => void

interface ActiveRun {
  id: string
  active: boolean
  stopping?: boolean
  finished?: Promise<void>
  events: string[]
  nextIndex: number
  listeners: Set<RunListener>
}

const runs = new Map<string, ActiveRun>()
const latestRuns = new Map<string, ActiveRun>()

export function subscribeToRun(id: string, after: number, listener: RunListener) {
  const run = runs.get(id)
  if (!run) return
  const firstIndex = run.nextIndex - run.events.length
  run.events.forEach((event, offset) => {
    const index = firstIndex + offset
    if (index > after) listener(event, index)
  })
  run.listeners.add(listener)
  return () => { run.listeners.delete(listener) }
}

async function discover() {
  return (await Promise.all(listFolders().map(async ({ path }) => {
    const entries = await discoverPiSessions(path)
    return entries.filter((entry) => entry.cwd === path)
  }))).flat().sort((left, right) => right.modified.valueOf() - left.modified.valueOf())
}

function runFailed(session: AgentSession | undefined) {
  if (!session || latestRuns.get(session.sessionId)?.active) return false
  const messages = session.messages
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i]
    if (message.role === 'assistant') return message.stopReason === 'error'
    if (message.role === 'user') return false
  }
  return false
}

export async function listSessions() {
  const saved = await discover()
  const rows = saved.map((entry) => ({
    id: entry.id,
    folderPath: entry.cwd,
    title: entry.name || entry.firstMessage.slice(0, 80) || 'New session',
    preview: entry.firstMessage.slice(0, 160),
    updatedAt: entry.modified.toISOString(),
    isStreaming: latestRuns.get(entry.id)?.active ?? false,
    runFailed: runFailed(getLivePiSession(entry.id)),
    pendingQuestion: pendingPiInputs(getLivePiSession(entry.id))[0]?.title ?? null,
  }))
  for (const row of rows) drafts.delete(row.id)
  for (const [id, draft] of drafts) {
    rows.push({
      id, ...draft, title: 'New session', preview: '',
      isStreaming: latestRuns.get(id)?.active ?? false,
      runFailed: false,
      pendingQuestion: pendingPiInputs(getLivePiSession(id))[0]?.title ?? null,
    })
  }
  return rows.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
}

export async function createSession(folderPath: string, model?: { provider: string; modelId: string }) {
  const cwd = await requireRegisteredFolder(folderPath)
  const session = await newPiSession(cwd, model)
  drafts.set(session.sessionId, { folderPath: cwd, updatedAt: new Date().toISOString() })
  return snapshot(session)
}

export async function openSession(id: string) {
  return snapshot(getLivePiSession(id) ?? await resolveSession(id))
}

async function resolveSession(id: string): Promise<AgentSession> {
  await forking.get(id)?.catch(() => undefined)
  const live = getLivePiSession(id)
  if (live) return live
  const pending = opening.get(id)
  if (pending) return pending

  const request = (async () => {
    const entry = (await discover()).find((candidate) => candidate.id === id)
    if (!entry) throw new Error('Session not found in your registered folders.')
    const cwd = await requireRegisteredFolder(entry.cwd)
    const session = await resumePiSession(entry.path, cwd)
    if (session.sessionId !== id) throw new Error('The saved session has changed.')
    return session
  })()
  opening.set(id, request)
  try {
    return await request
  } finally {
    opening.delete(id)
  }
}

function snapshot(session: AgentSession) {
  const run = latestRuns.get(session.sessionId)
  return {
    id: session.sessionId,
    folderPath: session.sessionManager.getCwd(),
    messagesJson: JSON.stringify(session.messages.filter((message) => message.role !== 'system')),
    isStreaming: run?.active ?? false,
    runFailed: runFailed(session),
    runId: run?.active ? run.id : null,
    pendingInput: pendingPiInputs(session),
    canFollowUp: !!run?.active && !run.stopping && session.isStreaming,
  }
}

export async function sendPrompt(id: string, prompt: string, attachments?: unknown, delivery: PromptDelivery = 'followUp') {
  const images = validatePromptImages(attachments)
  if (!prompt.trim() && !images.length) throw new Error('Enter a prompt.')
  const session = await resolveSession(id)
  let current = latestRuns.get(id)
  if (current && !current.active) {
    await current.finished
    current = latestRuns.get(id)
  }
  if (images.length) {
    if (current?.active || session.isStreaming) throw new Error('Send images once Pi finishes the current reply.')
    if (!session.model?.input.includes('image')) throw new Error('Choose a model that supports images.')
  }
  if (current?.active) {
    if (!session.isStreaming || current.stopping) {
      throw new Error('Answer or stop the current request before sending another prompt.')
    }
    if (delivery === 'steer') await session.steer(prompt)
    else await session.prompt(prompt, { streamingBehavior: 'followUp' })
    return { accepted: true as const, runId: current.id }
  }

  if (delivery === 'steer') throw new Error('Pi has finished. Send this draft as a new prompt.')

  const run: ActiveRun = { id: randomUUID(), active: true, events: [], nextIndex: 1, listeners: new Set() }
  if (current) runs.delete(current.id)
  runs.set(run.id, run)
  latestRuns.set(id, run)

  function publish(event: AgentSessionEvent | PiInput) {
    // Pi settles only after its steering/follow-up queues and pre-settle work drain.
    if (event.type === 'agent_settled') run.active = false
    let json: string
    try {
      json = JSON.stringify(event)
    } catch {
      // Extension-defined data can be non-JSON. It must not interrupt Pi.
      return
    }
    const index = run.nextIndex++
    run.events.push(json)
    // Reconnect catches the recent tail; the session snapshot remains the history source.
    if (run.events.length > 512) run.events.shift()
    for (const listener of run.listeners) listener(json, index)
  }
  const unsubscribe = session.subscribe(publish)
  const settle = () => {
    run.active = false
    unsubscribe()
  }

  // Binding/startup hooks can ask before Pi's SDK prompt acknowledgement exists.
  return new Promise<{ accepted: true; runId: string | null }>((resolve, reject) => {
    run.finished = (async () => {
      try {
        await bindPiInput(session, run.id, (request) => {
          if (!run.active || run.stopping) {
            cancelPiInputs(session, run.id)
            return
          }
          publish(request)
          resolve({ accepted: true, runId: run.id })
        })
        if (!run.stopping) await session.prompt(prompt, {
          streamingBehavior: 'followUp',
          ...(images.length ? { images } : {}),
          preflightResult: (disposition) => resolve({ accepted: true, runId: disposition === 'started' ? run.id : null }),
        })
        resolve({ accepted: true, runId: null })
      } catch (error) {
        reject(error)
      } finally {
        cancelPiInputs(session, run.id)
        settle()
      }
    })()
  })
}

export async function stopRun(id: string) {
  const session = getLivePiSession(id) ?? await resolveSession(id)
  const run = latestRuns.get(id)
  if (!run?.active) return { pending: [] }
  run.stopping = true
  const pending = session.clearQueue()
  const abort = session.abort()
  cancelPiInputs(session, run.id)
  await abort
  await run.finished
  return { pending: [...pending.steering, ...pending.followUp] }
}

export async function answerInput(id: string, response: RpcExtensionUIResponse) {
  // A Pi hook can ask for input during a fork. Reply to the old live session
  // without waiting for that same fork to settle.
  const session = getLivePiSession(id)
  return { accepted: !!session && respondToPiInput(session, response) }
}


export async function listSessionModels(id: string) {
  return listPiModels(await resolveSession(id))
}

export async function selectSessionModel(id: string, provider: string, modelId: string) {
  return selectPiModel(await resolveSession(id), provider, modelId)
}

export async function selectSessionThinkingLevel(id: string, level: string) {
  return selectPiThinkingLevel(await resolveSession(id), level)
}

export function listGlobalModels() {
  return listGlobalPiModels()
}

async function readBranchState(id: string) {
  const live = getLivePiSession(id)
  if (live) return getPiBranchState(live)
  const entry = (await discover()).find((candidate) => candidate.id === id)
  if (!entry) throw new Error('Session not found in your registered folders.')
  const cwd = await requireRegisteredFolder(entry.cwd)
  return readPiBranchState(entry.path, id, cwd)
}

export async function listSessionBranches(id: string) {
  const { entries, leafId } = await readBranchState(id)
  return {
    id,
    activeLeafId: leafId,
    entries: entries.map((entry) => ({
      id: entry.id,
      parentId: entry.parentId,
      type: entry.type,
      role: entry.type === 'message' ? entry.message.role : null,
      timestamp: entry.timestamp,
    })),
    ...projectPiBranch(entries, leafId),
  }
}

export async function previewSessionBranch(id: string, entryId: string) {
  const { entries, leafId } = await readBranchState(id)
  const entry = getPiConversationEntry(entries, entryId)
  return {
    id,
    entryId,
    activeLeafId: leafId,
    ...projectPiBranch(entries, entry.id),
  }
}

export async function continueSessionBranch(id: string, entryId: string) {
  const session = await resolveSession(id)
  getPiConversationEntry(session.sessionManager.getEntries(), entryId)
  const result = await session.navigateTree(entryId)
  if (result.cancelled) return { cancelled: true as const }
  return {
    cancelled: false as const,
    session: snapshot(session),
    activeLeafId: session.sessionManager.getLeafId(),
    draft: result.editorText ?? null,
  }
}

export async function forkSession(id: string, entryId: string) {
  const source = await resolveSession(id)
  if (forking.has(id)) throw new Error('This session is already being forked.')
  if (pendingPiInputs(source).length) throw new Error('Answer or stop the current input request before forking.')
  const request = forkPiSession(source, entryId)
  forking.set(id, request)
  try {
    const result = await request
    if (result.cancelled) return result
    const { session, isPersisted, draft } = result
    if (!isPersisted) {
      drafts.set(session.sessionId, { folderPath: session.sessionManager.getCwd(), updatedAt: new Date().toISOString() })
    }
    return { cancelled: false as const, session: snapshot(session), isPersisted, draft }
  } finally {
    forking.delete(id)
  }
}
