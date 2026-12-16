const maxBytes = 5 * 1024 * 1024
const maxImages = 4

const signatures = {
  'image/png': (data: Buffer) => data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/jpeg': (data: Buffer) => data[0] === 255 && data[1] === 216 && data[2] === 255,
  'image/gif': (data: Buffer) => ['GIF87a', 'GIF89a'].some((header) => data.subarray(0, 6).equals(Buffer.from(header))),
  'image/webp': (data: Buffer) => data.subarray(0, 4).equals(Buffer.from('RIFF')) && data.subarray(8, 12).equals(Buffer.from('WEBP')),
} as const

export function validatePromptImages(images: unknown) {
  if (images === undefined) return []
  if (!Array.isArray(images) || images.length > maxImages) throw new Error('Attach up to four images.')
  let bytesRemaining = maxBytes
  return images.map((raw: unknown) => {
    if (typeof raw !== 'object' || raw === null) throw new Error('Invalid image.')
    const image = raw as Record<string, unknown>
    const { data, mimeType } = image
    if (image.type !== 'image' || typeof data !== 'string' || typeof mimeType !== 'string'
      || !Object.hasOwn(signatures, mimeType)) {
      throw new Error('Choose a PNG, JPEG, GIF, or WebP image.')
    }
    if (!data.length || data.length > 4 * Math.ceil(bytesRemaining / 3)) throw new Error('Images must total 5 MB or less.')
    const bytes = Buffer.from(data, 'base64')
    if (bytes.length > bytesRemaining) throw new Error('Images must total 5 MB or less.')
    if (bytes.toString('base64') !== data || !signatures[mimeType as keyof typeof signatures](bytes)) {
      throw new Error('The attachment does not match its image type.')
    }
    bytesRemaining -= bytes.length
    return { type: 'image' as const, mimeType, data }
  })
}
