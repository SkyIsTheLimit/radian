import { createServerFn } from '@tanstack/react-start'
import * as folders from './folders.server'

export const listFolders = createServerFn({ method: 'GET' })
  .handler(() => folders.listFolders())

export const browseFolder = createServerFn({ method: 'GET' })
  .validator((input: { path?: string }) => {
    if (input.path !== undefined && typeof input.path !== 'string') throw new Error('Invalid folder path.')
    return input
  })
  .handler(({ data }) => folders.browseFolder(data.path))

export const registerFolder = createServerFn({ method: 'POST' })
  .validator((input: { path: string }) => {
    if (typeof input.path !== 'string') throw new Error('Invalid folder path.')
    return input
  })
  .handler(({ data }) => folders.registerFolder(data.path))

export const createFolder = createServerFn({ method: 'POST' })
  .validator((input: { parentPath: string; name: string }) => {
    if (typeof input.parentPath !== 'string' || typeof input.name !== 'string') throw new Error('Invalid folder.')
    return input
  })
  .handler(({ data }) => folders.createFolder(data.parentPath, data.name))


export const inspectAgentSettings = createServerFn({ method: 'GET' })
  .validator((input: { folderPath?: string }) => {
    if (input?.folderPath !== undefined && typeof input.folderPath !== 'string') throw new Error('Invalid folder.')
    return input ?? {}
  })
  .handler(({ data }) => folders.inspectAgentSettings(data.folderPath))
