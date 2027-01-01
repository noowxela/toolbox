/** Side of the square the model reads and of the mask it returns. */
export const MODEL_SIZE = 1024

/** Above this, phone browsers start to refuse the canvas. */
export const MAX_PIXELS = 16_000_000

/** A mask that never gets this confident has no clear subject in it. */
const MIN_CONFIDENCE = 0.5

export function fitPixels(width: number, height: number, maxPixels = MAX_PIXELS): { width: number; height: number } {
  const scale = Math.min(1, Math.sqrt(maxPixels / (width * height)))
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
  }
}

/** RGBA pixels to the planar RGB input of IS-Net: divided by the image maximum, minus 0.5. */
export function toModelInput(rgba: Uint8ClampedArray): Float32Array<ArrayBuffer> {
  const pixels = rgba.length / 4
  let max = 1
  for (let i = 0; i < rgba.length; i += 1) {
    if (i % 4 !== 3 && rgba[i] > max) max = rgba[i]
  }
  const input = new Float32Array(pixels * 3)
  for (let i = 0; i < pixels; i += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      input[channel * pixels + i] = rgba[i * 4 + channel] / max - 0.5
    }
  }
  return input
}

/** Model output to RGBA pixels that carry the mask in alpha, or null when no subject stands out. */
export function toMaskPixels(mask: Float32Array): Uint8ClampedArray<ArrayBuffer> | null {
  let min = Infinity
  let max = -Infinity
  for (const value of mask) {
    if (value < min) min = value
    if (value > max) max = value
  }
  if (!(max >= MIN_CONFIDENCE) || max === min) return null
  const rgba = new Uint8ClampedArray(mask.length * 4)
  for (let i = 0; i < mask.length; i += 1) rgba[i * 4 + 3] = ((mask[i] - min) / (max - min)) * 255
  return rgba
}

export function cutoutName(original: string): string {
  const base = original.trim().replace(/\.[^.]+$/, '') || 'image'
  return `${base}-cutout.png`
}
