const HEIC_PATTERN = /\.(heic|heif)$/i

export function isHeicFile(file: File): boolean {
  return HEIC_PATTERN.test(file.name) || /heic|heif/i.test(file.type)
}

/**
 * Convert iPhone HEIC/HEIF photos to JPEG in the browser so they can be
 * uploaded and displayed everywhere. Non-HEIC files pass through unchanged.
 * If conversion fails the original file is returned and the backend
 * validator will report the unsupported type.
 */
export async function toUploadableImage(file: File): Promise<File> {
  if (!isHeicFile(file)) return file
  try {
    const { default: heic2any } = await import('heic2any')
    const result = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.9,
    })
    const blob = Array.isArray(result) ? result[0] : result
    const name = `${file.name.replace(HEIC_PATTERN, '') || 'photo'}.jpg`
    return new File([blob], name, { type: 'image/jpeg' })
  } catch {
    return file
  }
}

export async function toUploadableImages(files: File[]): Promise<File[]> {
  return Promise.all(files.map(toUploadableImage))
}
