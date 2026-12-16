import { useRef, useState } from 'react'
import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { RadianIcon } from '#/components/RadianIcon'
import { Button } from '#/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '#/components/ui/popover'
import { imageDrafts, imageMimeTypes, maxImageBytes, maxImages } from '../attachment-draft'
import type { ImageDraft } from '../attachment-draft'

export function AttachmentPicker({
  images, onAdd, disabled,
}: {
  images: ImageDraft[]
  onAdd: (images: ImageDraft[]) => void
  disabled?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const icon = <RadianIcon name="composer-add" />
  function browse() {
    setError('')
    input.current?.click()
  }

  function add(files: File[]) {
    if (!files.length) return
    if (images.length + files.length > maxImages) {
      setError('Attach up to four images.')
      return
    }
    if (images.reduce((sum, image) => sum + image.file.size, 0) + files.reduce((sum, file) => sum + file.size, 0) > maxImageBytes) {
      setError('Images must total 5 MB or less.')
      return
    }
    if (files.some((file) => !imageMimeTypes.some((type) => type === file.type))) {
      setError('Choose a PNG, JPEG, GIF, or WebP image.')
      return
    }
    onAdd(imageDrafts(files))
  }

  return (
    <>
      <input
        ref={input} type="file" aria-label="Image attachments" hidden multiple
        accept={imageMimeTypes.join(',')}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? [])
          event.currentTarget.value = ''
          add(files)
        }}
      />
      <Button type="button" size="icon" variant="ghost" aria-label="Add attachment"
        onClick={browse} disabled={disabled} className="md:hidden">
        {icon}
      </Button>
      <Popover>
        <PopoverTrigger render={<Button type="button" size="icon" variant="ghost" aria-label="Add" className="hidden md:inline-flex" disabled={disabled} />}>
          {icon}
        </PopoverTrigger>
        <PopoverContent side="top" align="start" className="w-[232px] p-2">
          <PopoverPrimitive.Close render={<Button type="button" variant="ghost" className="w-full justify-start" />} onClick={browse}>
            Add attachment
          </PopoverPrimitive.Close>
        </PopoverContent>
      </Popover>
      {error && <span role="alert" className="absolute bottom-full left-0 rounded-md bg-card p-2 text-xs text-destructive">{error}</span>}
    </>
  )
}
