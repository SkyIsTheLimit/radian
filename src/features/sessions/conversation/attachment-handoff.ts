import { createContext, useContext } from 'react'
import type { ImageDraft } from './attachment-draft'

type DraftHandoff = { id: string; images: ImageDraft[] }

export const AttachmentHandoffContext = createContext<{
  pending: DraftHandoff | undefined
  stage: (draft: DraftHandoff) => void
  clear: (id: string) => void
} | null>(null)

export function useAttachmentHandoff() {
  const handoff = useContext(AttachmentHandoffContext)
  if (!handoff) throw new Error('Image drafts require an attachment handoff provider.')
  return handoff
}
