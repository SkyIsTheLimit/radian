import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronUpIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '#/components/ui/popover'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '#/components/ui/sheet'
import { useSelectSessionModel } from '../mutations'
import { sessionModelsQuery } from '../queries'
import { ModelPicker } from './ModelPicker'

export function SessionModelSelector({ id }: { id: string }) {
  const [surface, setSurface] = useState<'popover' | 'sheet' | null>(null)
  const query = useQuery(sessionModelsQuery(id))
  const selectModel = useSelectSessionModel(id)
  const current = query.data?.current
  const modelName = query.data?.models.find((model) => model.provider === current?.provider && model.id === current.id)?.name
  const trigger = (
    <>
      <span className="truncate">{modelName ?? 'Select model'}</span>
      <ChevronUpIcon data-icon="inline-end" />
    </>
  )
  const content = (
    <ModelPicker
      catalog={query.data} loading={query.isPending} error={selectModel.error?.message ?? (query.isError ? 'Could not load Pi models.' : undefined)}
      pending={selectModel.isPending}
      onSelect={(model) => selectModel.mutate({ provider: model.provider, modelId: model.id }, {
        onSuccess: () => setSurface(null),
      })}
    />
  )

  return (
    <>
      <div className="min-w-0 md:hidden">
        <Sheet open={surface === 'sheet'} onOpenChange={(open) => {
          if (open) selectModel.reset()
          setSurface(open ? 'sheet' : null)
        }}>
          <SheetTrigger render={<Button type="button" aria-label="Choose model" variant="ghost" size="sm" className="max-w-full" />}>{trigger}</SheetTrigger>
          <SheetContent initialFocus={false} side="bottom" className="data-[side=bottom]:h-[min(334px,70dvh)] has-[[data-model-picker-view=provider]]:data-[side=bottom]:h-[min(292px,70dvh)] has-[[data-model-picker-view=search]]:data-[side=bottom]:h-[min(376px,75dvh)] rounded-t-[18px] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]" showCloseButton={false}>
            <div aria-hidden="true" className="mx-auto -mt-3 h-1 w-9 shrink-0 rounded-full bg-border" />
            <SheetTitle className="sr-only">Select model</SheetTitle>
            {surface === 'sheet' && content}
          </SheetContent>
        </Sheet>
      </div>
      <div className="hidden md:block">
        <Popover open={surface === 'popover'} onOpenChange={(open) => {
          if (open) selectModel.reset()
          setSurface(open ? 'popover' : null)
        }}>
          <PopoverTrigger render={<Button type="button" aria-label="Choose model" variant="ghost" size="sm" />}>{trigger}</PopoverTrigger>
          <PopoverContent initialFocus={(openType) => openType === 'keyboard'} side="top" align="start" sideOffset={8} className="max-h-[min(440px,65dvh)] w-[360px] rounded-xl px-3.5 py-3">
            <PopoverTitle className="sr-only">Select model</PopoverTitle>
            {surface === 'popover' && content}
          </PopoverContent>
        </Popover>
      </div>
    </>
  )
}
