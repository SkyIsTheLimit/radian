import { useQuery } from '@tanstack/react-query'
import { useSelectSessionModel } from '../mutations'
import { sessionModelsQuery } from '../queries'
import { ModelSelector } from './ModelSelector'

export function SessionModelSelector({ id }: { id: string }) {
  const query = useQuery(sessionModelsQuery(id))
  const selectModel = useSelectSessionModel(id)
  return (
    <ModelSelector
      catalog={query.data}
      loading={query.isPending}
      error={selectModel.error?.message ?? (query.isError ? 'Could not load Pi models.' : undefined)}
      pending={selectModel.isPending}
      onSelect={(model, close) => selectModel.mutate({ provider: model.provider, modelId: model.id }, { onSuccess: close })}
    />
  )
}
