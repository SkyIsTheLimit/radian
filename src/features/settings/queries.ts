import { queryOptions } from '@tanstack/react-query'
import { inspectAgentSettings } from '#/server/folders/folders.functions'

export function agentSettingsQuery(folderPath?: string) {
  return queryOptions({
    queryKey: ['agent-settings', folderPath],
    queryFn: () => inspectAgentSettings({ data: { folderPath } }),
  })
}
