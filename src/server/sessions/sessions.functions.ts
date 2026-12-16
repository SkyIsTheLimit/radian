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

export type PromptImage = { type: 'image'; mimeType: string; data: string }

export const sendPrompt = createServerFn({ method: 'POST' })
  .validator((input: { id: string; prompt: string; images?: PromptImage[] }) => {
    validId(input)
    if (typeof input.prompt !== 'string') throw new Error('Invalid prompt.')
    return input
  })
  .handler(({ data }) => sessions.sendPrompt(data.id, data.prompt, data.images))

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

export const listGlobalModels = createServerFn({ method: 'GET' })
  .handler(() => sessions.listGlobalModels())
