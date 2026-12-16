import { useState } from 'react'
import { ArrowLeftIcon, CheckIcon, ChevronRightIcon, SearchIcon, XIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '#/components/ui/input-group'
import type { SessionModelCatalog } from '../queries'

type Model = SessionModelCatalog['models'][number]

export function ModelPicker({ catalog, loading, error, pending, onSelect }: {
  catalog?: SessionModelCatalog
  loading: boolean
  error?: string
  pending: boolean
  onSelect: (model: Model) => void
}) {
  const [provider, setProvider] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const term = search.trim().toLowerCase()
  const models = catalog?.models ?? []
  const providers = [...new Map(models.map((model) => [model.provider, model.providerLabel]))]
    .sort(([, left], [, right]) => left.localeCompare(right))
  const matches = models.filter((model) =>
    (!provider || model.provider === provider)
      && (!term || `${model.name} ${model.id} ${model.providerLabel}`.toLowerCase().includes(term)),
  )
  const browsingProviders = !provider && !term
  const groups = providers.filter(([id]) => matches.some((model) => model.provider === id))

  return (
    <div data-model-picker-view={term ? 'search' : provider ? 'provider' : 'providers'} className="flex min-h-0 flex-1 flex-col gap-2">
      {provider ? (
        <Button type="button" variant="ghost" className="w-fit justify-start" onClick={() => {
          setProvider(null)
          setSearch('')
        }} aria-label="Back to providers">
          <ArrowLeftIcon data-icon="inline-start" />{providers.find(([id]) => id === provider)?.[1]}
        </Button>
      ) : <p className="px-1 py-1.5 text-lg font-semibold">Select model</p>}
      <InputGroup className="shrink-0">
        <InputGroupAddon><SearchIcon /></InputGroupAddon>
        <InputGroupInput aria-label="Search models" placeholder="Search models..." value={search} onChange={(event) => setSearch(event.target.value)} />
        {search && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton type="button" size="icon-xs" aria-label="Clear search" onClick={() => setSearch('')}>
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {loading ? <p role="status" className="text-xs text-muted-foreground">Loading models…</p> : (
        <div className="flex min-h-0 flex-col gap-1 overflow-auto">
          {browsingProviders && providers.length > 0 ? (
            <>
              <p className="text-xs text-muted-foreground">Choose a provider</p>
              {providers.map(([id, label]) => (
                <Button type="button" key={id} variant="ghost" className="w-full justify-between" onClick={() => setProvider(id)}>
                  {label}<ChevronRightIcon data-icon="inline-end" />
                </Button>
              ))}
            </>
          ) : groups.map(([id, label]) => (
            <div key={id} className="flex flex-col gap-0.5">
              {!provider && <p className="px-2.5 pt-1 text-xs text-muted-foreground">{label}</p>}
              {matches.filter((model) => model.provider === id).map((model) => {
                const selected = catalog?.current?.provider === id && catalog.current.id === model.id
                return (
                  <Button type="button" key={model.id} variant="ghost" aria-pressed={selected} disabled={pending}
                    className="w-full justify-between" onClick={() => onSelect(model)}>
                    <span className="truncate">{model.name}</span>
                    {selected && <CheckIcon data-icon="inline-end" />}
                  </Button>
                )
              })}
            </div>
          ))}
          {!matches.length && catalog && <p className="px-2.5 py-2 text-xs text-muted-foreground">{term ? 'No matching models.' : 'No models available in Pi.'}</p>}
        </div>
      )}
    </div>
  )
}
