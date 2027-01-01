import { describe, expect, it } from 'vitest'
import { cutoutName, fitPixels, toMaskPixels, toModelInput } from './cutout.ts'

describe('fitPixels', () => {
  it('leaves normal photos alone', () => {
    expect(fitPixels(4000, 3000)).toEqual({ width: 4000, height: 3000 })
  })

  it('shrinks very large photos under the limit and keeps the shape', () => {
    const size = fitPixels(8064, 6048)
    expect(size.width * size.height).toBeLessThanOrEqual(16_000_000)
    expect(size.width / size.height).toBeCloseTo(8064 / 6048, 2)
  })

  it('never returns zero', () => {
    expect(fitPixels(100_000, 1, 100)).toEqual({ width: 3162, height: 1 })
  })
})

describe('toModelInput', () => {
  it('splits channels, scales by the maximum, and ignores alpha', () => {
    const input = toModelInput(new Uint8ClampedArray([200, 100, 0, 255, 0, 50, 200, 255]))
    expect(Array.from(input)).toEqual([0.5, -0.5, 0, -0.25, -0.5, 0.5])
  })

  it('handles an all-black photo', () => {
    expect(Array.from(toModelInput(new Uint8ClampedArray([0, 0, 0, 255])))).toEqual([-0.5, -0.5, -0.5])
  })
})

describe('toMaskPixels', () => {
  it('stretches the mask to the full alpha range', () => {
    const pixels = toMaskPixels(new Float32Array([0.1, 0.5, 0.9]))
    expect(pixels && [pixels[3], pixels[7], pixels[11]]).toEqual([0, 128, 255])
  })

  it('reports when nothing stands out', () => {
    expect(toMaskPixels(new Float32Array([0, 0.01, 0.2]))).toBeNull()
    expect(toMaskPixels(new Float32Array([0.8, 0.8]))).toBeNull()
  })
})

describe('cutoutName', () => {
  it('always names a PNG', () => {
    expect(cutoutName('My.Photo.JPEG')).toBe('My.Photo-cutout.png')
    expect(cutoutName('')).toBe('image-cutout.png')
  })
})
