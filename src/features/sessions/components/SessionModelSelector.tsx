import { useQuery } from '@tanstack/react-query'
import { useSelectSessionModel, useSelectSessionThinkingLevel } from '../mutations'
import { sessionModelsQuery } from '../queries'
import { ModelSelector } from './ModelSelector'
import { ThinkingLevelSelector } from './ThinkingLevelSelector'

export function SessionModelSelector({ id }: { id: string }) {
  const query = useQuery(sessionModelsQuery(id))
  const selectModel = useSelectSessionModel(id)
  const selectThinking = useSelectSessionThinkingLevel(id)
  const pending = selectModel.isPending || selectThinking.isPending
  const thinking = query.data?.thinking
  return (
    <div className="flex min-w-0 items-center">
      <ModelSelector
        catalog={query.data}
        loading={query.isPending}
        error={selectModel.error?.message ?? (query.isError ? 'Could not load Pi models.' : undefined)}
        pending={pending}
        onSelect={(model, close) => selectModel.mutate({ provider: model.provider, modelId: model.id }, { onSuccess: close })}
      />
      {thinking && <ThinkingLevelSelector
        thinking={thinking} pending={pending} error={selectThinking.error?.message}
        onSelect={(level, close) => selectThinking.mutate(level, { onSuccess: close })}
      />}
    </div>
  )
}
