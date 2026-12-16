import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { AttachmentHandoffContext } from '../attachment-handoff'
import type { ImageDraft } from '../attachment-draft'

export function AttachmentHandoff({ children }: { children: ReactNode }) {
  const [pending, stage] = useState<{ id: string; images: ImageDraft[] }>()
  const clear = useCallback((id: string) => {
    stage((current) => current?.id === id ? undefined : current)
  }, [])

  return <AttachmentHandoffContext value={{ pending, stage, clear }}>{children}</AttachmentHandoffContext>
}
