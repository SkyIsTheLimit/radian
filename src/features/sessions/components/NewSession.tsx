import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AgentSettings } from '#/features/settings/components/AgentSettings'
import { globalModelsQuery } from '../queries'
import { ModelSelector } from './ModelSelector'
import { AttachmentDraftList } from '../conversation/components/AttachmentDraftList'
import { AttachmentPicker } from '../conversation/components/AttachmentPicker'
import { useAttachmentHandoff } from '../conversation/attachment-handoff'
import type { ImageDraft } from '../conversation/attachment-draft'
import { Composer } from '../conversation/components/Composer'
import { MobileSessionHeader } from './MobileSessionHeader'
import { SessionFolderPicker } from './SessionFolderPicker'

export function NewSession() {
  const query = useQuery(globalModelsQuery)
  const [images, setImages] = useState<ImageDraft[]>([])
  const handoff = useAttachmentHandoff()
  const [model, setModel] = useState<{ provider: string; id: string }>()
  const catalog = query.data && { ...query.data, current: model ?? query.data.current }
  return (
    <>
      <MobileSessionHeader />
      <div className="flex flex-1 items-center justify-center px-6 pb-4 md:pt-8">
        <div className="text-center">
          <h1 className="text-xl font-semibold md:text-[28px]">New session</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Select a folder below to start a session.</p>
        </div>
      </div>
      <Composer
        draft="" onDraftChange={() => {}} onSend={() => {}}
        readOnly
        attachments={<AttachmentDraftList images={images} onRemove={(id) => setImages((current) => current.filter((image) => image.id !== id))} />}
        folder={<SessionFolderPicker
          model={model && { provider: model.provider, modelId: model.id }}
          onSessionCreated={(id) => {
            if (!images.length) return
            handoff.stage({ id, images })
            return () => handoff.clear(id)
          }}
        />}
        tools={<>
          <AttachmentPicker images={images} onAdd={(added) => setImages((current) => [...current, ...added])} />
          <ModelSelector
            catalog={catalog} loading={query.isPending} error={query.isError ? 'Could not load Pi models.' : undefined}
            onSelect={(choice, close) => {
              setModel({ provider: choice.provider, id: choice.id })
              close()
            }}
          />
          <AgentSettings />
        </>}
      />
    </>
  )
}
