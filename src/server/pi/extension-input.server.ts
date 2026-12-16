import { randomUUID } from 'node:crypto'
import type { AgentSession, ExtensionUIContext, ExtensionUIDialogOptions, RpcExtensionUIRequest, RpcExtensionUIResponse } from '@earendil-works/pi-coding-agent'

type Method = 'select' | 'confirm' | 'input' | 'editor'
export type PiInput = Extract<RpcExtensionUIRequest, { method: Method }>
type Request = { [K in Method]: Omit<Extract<PiInput, { method: K }>, 'type' | 'id'> }[Method]
type Pending = { runId: string; request: PiInput; complete: (response: RpcExtensionUIResponse) => void }

interface Bridge {
  pending: Map<string, Pending>
  runId: string
  publish: (request: PiInput) => void
  binding: Promise<void>
}

const bridges = new WeakMap<AgentSession, Bridge>()

export function pendingPiInputs(session: AgentSession | undefined): PiInput[] {
  const bridge = session && bridges.get(session)
  return bridge ? Array.from(bridge.pending.values(), ({ request }) => request) : []
}

export function cancelPiInputs(session: AgentSession, runId: string) {
  const pending = bridges.get(session)?.pending
  if (!pending) return
  for (const [id, entry] of pending) {
    if (entry.runId === runId) entry.complete({ type: 'extension_ui_response', id, cancelled: true })
  }
}

export function respondToPiInput(session: AgentSession, response: RpcExtensionUIResponse) {
  const pending = bridges.get(session)?.pending.get(response.id)
  if (!pending) return false
  if (!('cancelled' in response)) {
    if (pending.request.method === 'confirm') {
      if (!('confirmed' in response)) throw new Error('Confirm or decline this request.')
    } else if (!('value' in response) || (pending.request.method === 'select' && !pending.request.options.includes(response.value))) {
      throw new Error('Choose a valid response.')
    }
  }
  pending.complete(response)
  return true
}

export function bindPiInput(session: AgentSession, runId: string, publish: Bridge['publish']) {
  const current = bridges.get(session)
  if (current) {
    current.runId = runId
    current.publish = publish
    return current.binding
  }
  const pending = new Map<string, Pending>()
  const bridge: Bridge = { pending, runId, publish, binding: Promise.resolve() }
  bridges.set(session, bridge)

  function ask<T>(request: Request, opts: ExtensionUIDialogOptions | undefined, fallback: T, read: (response: RpcExtensionUIResponse) => T) {
    return new Promise<T>((resolve) => {
      if (opts?.signal?.aborted) {
        resolve(fallback)
        return
      }
      const id = randomUUID()
      const body: PiInput = { type: 'extension_ui_request', id, ...request }
      const cancel = () => complete({ type: 'extension_ui_response', id, cancelled: true })
      const timeout = opts?.timeout ? setTimeout(cancel, opts.timeout) : undefined
      function complete(response: RpcExtensionUIResponse) {
        if (!pending.delete(id)) return
        if (timeout) clearTimeout(timeout)
        opts?.signal?.removeEventListener('abort', cancel)
        resolve('cancelled' in response ? fallback : read(response))
      }
      opts?.signal?.addEventListener('abort', cancel, { once: true })
      pending.set(id, { runId: bridge.runId, request: body, complete })
      bridge.publish(body)
    })
  }

  const value = (response: RpcExtensionUIResponse) => 'value' in response ? response.value : undefined
  const uiContext: ExtensionUIContext = {
    ...session.extensionRunner.getUIContext(),
    select: (title, options, opts) => ask({ method: 'select', title, options, timeout: opts?.timeout }, opts, undefined, value),
    confirm: (title, message, opts) => ask({ method: 'confirm', title, message, timeout: opts?.timeout }, opts, false,
      (response) => 'confirmed' in response && response.confirmed),
    input: (title, placeholder, opts) => ask({ method: 'input', title, placeholder, timeout: opts?.timeout }, opts, undefined, value),
    editor: (title, prefill) => ask({ method: 'editor', title, prefill }, undefined, undefined, value),
  }
  bridge.binding = session.bindExtensions({ uiContext, mode: 'rpc' }).catch((error: unknown) => {
    cancelPiInputs(session, runId)
    bridges.delete(session)
    throw error
  })
  return bridge.binding
}
