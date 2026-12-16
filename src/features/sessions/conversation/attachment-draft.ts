import type { PromptImage } from '#/server/sessions/sessions.functions'

export type ImageDraft = { id: string; file: File }

export const imageMimeTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'] as const
export const maxImageBytes = 5 * 1024 * 1024
export const maxImages = 4

let nextImageId = 0

export function imageDrafts(files: File[]): ImageDraft[] {
  return files.map((file) => ({ id: String(++nextImageId), file }))
}

export function promptImages(drafts: ImageDraft[]): Promise<PromptImage[]> {
  return Promise.all(drafts.map(({ file }) => new Promise<PromptImage>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('This image couldn’t be read.'))
    reader.onload = () => {
      const data = typeof reader.result === 'string' ? reader.result.split(',', 2)[1] : undefined
      if (!data) {
        reject(new Error('This image couldn’t be read.'))
        return
      }
      resolve({ type: 'image', mimeType: file.type, data })
    }
    reader.readAsDataURL(file)
  })))
}
