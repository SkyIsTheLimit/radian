import { createServerFn } from '@tanstack/react-start'
import * as sessions from './sessions.server'

function validId(input: { id: string }) {
  if (typeof input.id !== 'string' || !input.id) throw new Error('Invalid session.')
  return input
}

export const listSessions = createServerFn({ method: 'GET' })
  .handler(() => sessions.listSessions())

export const createSession = createServerFn({ method: 'POST' })
  .validator((input: { folderPath: string }) => {
    if (typeof input.folderPath !== 'string') throw new Error('Invalid folder.')
    return input
  })
  .handler(({ data }) => sessions.createSession(data.folderPath))

export const openSession = createServerFn({ method: 'POST' })
  .validator(validId)
  .handler(({ data }) => sessions.openSession(data.id))

export const sendPrompt = createServerFn({ method: 'POST' })
  .validator((input: { id: string; prompt: string }) => {
    validId(input)
    if (typeof input.prompt !== 'string' || !input.prompt.trim()) throw new Error('Enter a prompt.')
    return input
  })
  .handler(({ data }) => sessions.sendPrompt(data.id, data.prompt))

export const stopRun = createServerFn({ method: 'POST' })
  .validator(validId)
  .handler(({ data }) => sessions.stopRun(data.id))
