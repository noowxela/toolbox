/** Puts a cutout on a solid color. */
export async function paintBackground(cutout: Blob, color: string): Promise<Blob> {
  const bitmap = await createImageBitmap(cutout)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not prepare a canvas.')
    context.fillStyle = color
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode that image.'))), 'image/png')
    })
  } finally {
    bitmap.close()
  }
}
