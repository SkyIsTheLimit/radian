import type { RpcExtensionUIResponse } from '@earendil-works/pi-coding-agent'
import { createServerFn } from '@tanstack/react-start'
import * as sessions from './sessions.server'

function validId(input: { id: string }) {
  if (typeof input.id !== 'string' || !input.id) throw new Error('Invalid session.')
  return input
}

export const listSessions = createServerFn({ method: 'GET' })
  .handler(() => sessions.listSessions())

export const createSession = createServerFn({ method: 'POST' })
  .validator((input: { folderPath: string; model?: { provider: string; modelId: string } }) => {
    if (typeof input?.folderPath !== 'string') throw new Error('Invalid folder.')
    if (input.model !== undefined && (typeof input.model?.provider !== 'string' || !input.model.provider.trim()
      || typeof input.model?.modelId !== 'string' || !input.model.modelId.trim())) throw new Error('Invalid model.')
    return input
  })
  .handler(({ data }) => sessions.createSession(data.folderPath, data.model))

export const openSession = createServerFn({ method: 'POST' })
  .validator(validId)
  .handler(({ data }) => sessions.openSession(data.id))

export type PromptDelivery = 'steer' | 'followUp'

export type PromptImage = { type: 'image'; mimeType: string; data: string }

export const answerInput = createServerFn({ method: 'POST' })
  .validator((input: { id: string; response: RpcExtensionUIResponse }) => {
    validId(input)
    const response = input.response
    if (!response || response.type !== 'extension_ui_response' || typeof response.id !== 'string') {
      throw new Error('Invalid response.')
    }
    const fields = Number('cancelled' in response) + Number('confirmed' in response) + Number('value' in response)
    if (fields !== 1 || ('cancelled' in response && response.cancelled !== true)
      || ('confirmed' in response && typeof response.confirmed !== 'boolean')
      || ('value' in response && typeof response.value !== 'string')) throw new Error('Invalid response.')
    return input
  })
  .handler(({ data }) => sessions.answerInput(data.id, data.response))

export const sendPrompt = createServerFn({ method: 'POST' })
  .validator((input: { id: string; prompt: string; images?: PromptImage[]; delivery?: PromptDelivery }) => {
    validId(input)
    if (typeof input.prompt !== 'string') throw new Error('Invalid prompt.')
    if (input.delivery !== undefined && input.delivery !== 'steer' && input.delivery !== 'followUp') {
      throw new Error('Invalid prompt delivery.')
    }
    return input
  })
  .handler(({ data }) => sessions.sendPrompt(data.id, data.prompt, data.images, data.delivery))

export const stopRun = createServerFn({ method: 'POST' })
  .validator(validId)
  .handler(({ data }) => sessions.stopRun(data.id))


export const listSessionModels = createServerFn({ method: 'GET' })
  .validator(validId)
  .handler(({ data }) => sessions.listSessionModels(data.id))

export const selectSessionModel = createServerFn({ method: 'POST' })
  .validator((input: { id: string; provider: string; modelId: string }) => {
    validId(input)
    if (typeof input.provider !== 'string' || !input.provider.trim()
      || typeof input.modelId !== 'string' || !input.modelId.trim()) throw new Error('Invalid model.')
    return input
  })
  .handler(({ data }) => sessions.selectSessionModel(data.id, data.provider, data.modelId))

export const selectSessionThinkingLevel = createServerFn({ method: 'POST' })
  .validator((input: { id: string; level: string }) => {
    validId(input)
    if (typeof input.level !== 'string' || !input.level) throw new Error('Invalid thinking level.')
    return input
  })
  .handler(({ data }) => sessions.selectSessionThinkingLevel(data.id, data.level))

export const listGlobalModels = createServerFn({ method: 'GET' })
  .handler(() => sessions.listGlobalModels())

function validEntry(input: { id: string; entryId: string }) {
  validId(input)
  if (typeof input.entryId !== 'string' || !input.entryId) throw new Error('Invalid conversation entry.')
  return input
}

export const listSessionBranches = createServerFn({ method: 'GET' })
  .validator(validId)
  .handler(({ data }) => sessions.listSessionBranches(data.id))

export const previewSessionBranch = createServerFn({ method: 'GET' })
  .validator(validEntry)
  .handler(({ data }) => sessions.previewSessionBranch(data.id, data.entryId))

export const continueSessionBranch = createServerFn({ method: 'POST' })
  .validator(validEntry)
  .handler(({ data }) => sessions.continueSessionBranch(data.id, data.entryId))

export const forkSession = createServerFn({ method: 'POST' })
  .validator(validEntry)
  .handler(({ data }) => sessions.forkSession(data.id, data.entryId))
