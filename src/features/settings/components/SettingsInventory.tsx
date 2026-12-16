import { useQuery } from '@tanstack/react-query'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { agentSettingsQuery } from '../queries'

const categories = { skills: 'Skills', prompts: 'Prompts', extensions: 'Extensions' } as const
const scopes = { project: 'Project', global: 'Global' } as const

export function SettingsInventory({ folderPath }: { folderPath?: string }) {
  const query = useQuery(agentSettingsQuery(folderPath))
  return (
    <Tabs defaultValue="skills" className="flex min-h-0 flex-1 flex-col">
      <TabsList variant="line" className="w-full shrink-0 border-b">
        {(Object.keys(categories) as Array<keyof typeof categories>).map((kind) =>
          <TabsTrigger key={kind} value={kind} className="flex-1">{categories[kind]}</TabsTrigger>,
        )}
      </TabsList>
      {(Object.keys(categories) as Array<keyof typeof categories>).map((kind) => (
        <TabsContent key={kind} value={kind} className="min-h-0 overflow-auto pt-4">
          {query.isPending ? <p role="status" className="text-muted-foreground">Loading resources…</p>
            : query.isError ? <p role="alert" className="text-destructive">Could not inspect Pi resources.</p>
              : <div className="flex flex-col gap-4">
                {(folderPath ? ['project', 'global'] as const : ['global'] as const).map((scope) => {
                  const items = query.data[kind].filter((item) => item.scope === scope)
                  return (
                    <section key={scope}>
                      <h3 className="text-xs text-muted-foreground">{scopes[scope]}</h3>
                      <ul className="mt-1">
                        {!items.length && <li className="px-2.5 py-2 text-xs text-muted-foreground">No {kind} configured.</li>}
                        {items.map((item, index) => (
                          <li key={`${item.path}:${index}`} className="flex flex-col gap-1 px-2.5 py-2" title={item.path}>
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="truncate">{kind === 'prompts' ? '/' : ''}{item.name}</span>
                              {kind === 'extensions' && (
                                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                                  {item.status === 'loaded' ? 'Loaded' : 'Configured'}
                                </span>
                              )}
                            </div>
                            {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )
                })}
              </div>}
        </TabsContent>
      ))}
    </Tabs>
  )
}
