import { queryOptions } from '@tanstack/react-query'
import { browseFolder, listFolders } from '#/server/folders/folders.functions'

export const foldersQuery = queryOptions({
  queryKey: ['folders'],
  queryFn: () => listFolders(),
})

export function directoryQuery(path: string | undefined) {
  return queryOptions({
    queryKey: ['directory', path ?? 'home'],
    queryFn: () => browseFolder({ data: { path } }),
  })
}

export type Folder = Awaited<ReturnType<typeof listFolders>>[number]
