import { XIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import type { ImageDraft } from '../attachment-draft'

export function AttachmentDraftList({ images, onRemove }: {
  images: ImageDraft[]
  onRemove: (id: string) => void
}) {
  if (!images.length) return null
  return (
    <ul aria-label="Draft attachments" className="flex min-w-0 flex-wrap gap-1.5 px-3 pt-3">
      {images.map((image) => (
        <li key={image.id} className="flex min-w-0 items-center gap-1.5 rounded-md border border-border bg-background px-2 py-0.5 text-xs">
          <span className="max-w-44 truncate" title={image.file.name}>{image.file.name}</span>
          <Button type="button" size="icon-xs" variant="ghost" aria-label={`Remove ${image.file.name}`} onClick={() => onRemove(image.id)}>
            <XIcon />
          </Button>
        </li>
      ))}
    </ul>
  )
}
