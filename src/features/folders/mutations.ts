import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createFolder,
  registerFolder,
} from '#/server/folders/folders.functions'

export function useRegisterFolder() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (path: string) => registerFolder({ data: { path } }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['folders'] }),
  })
}

export function useCreateFolder() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (data: { parentPath: string; name: string }) => createFolder({ data }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['directory'] }),
  })
}
