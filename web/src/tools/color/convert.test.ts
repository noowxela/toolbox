import { describe, expect, it } from 'vitest'
import { examples, formats, hslToRgb, parseColor, readableOn, rgbToHsl, toArgbHex, toHex, toHsl, toRgb, toRgba, type Rgba } from './convert.ts'

const ok = (input: string): Rgba => {
  const r = parseColor(input)
  if (!r.ok) throw new Error(`expected ${input} to parse: ${r.error}`)
  return r.color
}
const err = (input: string): string => {
  const r = parseColor(input)
  if (r.ok) throw new Error(`expected ${input} to fail`)
  return r.error
}

describe('color parsing', () => {
  it('reads 3- and 6-digit hex with or without #', () => {
    expect(ok('#FF6429')).toEqual({ r: 255, g: 100, b: 41, a: 1 })
    expect(ok('ff6429')).toEqual({ r: 255, g: 100, b: 41, a: 1 })
    expect(ok('#0f8')).toEqual({ r: 0, g: 255, b: 136, a: 1 })
    expect(ok('  #abc  ')).toEqual({ r: 170, g: 187, b: 204, a: 1 })
  })

  it('reads 8-digit hex as ARGB and says so', () => {
    const r = parseColor('#80FF6429')
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.format).toBe('argb')
    expect(r.color).toEqual({ r: 255, g: 100, b: 41, a: 0.502 })
    expect(r.note).toMatch(/ARGB/)
    expect(ok('0xFFFF0000')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    expect(ok('#00000000').a).toBe(0)
  })

  it('reads rgb() and rgba(), commas or spaces, percentages, slash alpha', () => {
    expect(ok('rgb(255, 100, 41)')).toEqual({ r: 255, g: 100, b: 41, a: 1 })
    expect(ok('RGB(255,100,41)')).toEqual({ r: 255, g: 100, b: 41, a: 1 })
    expect(ok('rgba(255, 100, 41, 0.5)')).toEqual({ r: 255, g: 100, b: 41, a: 0.5 })
    expect(ok('rgb(255 100 41 / 50%)')).toEqual({ r: 255, g: 100, b: 41, a: 0.5 })
    expect(ok('rgb(100%, 0%, 50%)')).toEqual({ r: 255, g: 0, b: 128, a: 1 })
    expect(ok('rgba(0, 0, 0, .25);')).toEqual({ r: 0, g: 0, b: 0, a: 0.25 })
  })

  it('reads hsl() and hsla()', () => {
    expect(ok('hsl(0, 100%, 50%)')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    expect(ok('hsl(120deg 100% 25%)')).toEqual({ r: 0, g: 128, b: 0, a: 1 })
    expect(ok('hsla(240, 100%, 50%, 0.3)')).toEqual({ r: 0, g: 0, b: 255, a: 0.3 })
    expect(ok('hsl(-120, 100%, 50%)')).toEqual({ r: 0, g: 0, b: 255, a: 1 })
  })

  it('explains what is wrong, inline', () => {
    expect(err('')).toMatch(/Enter a color/)
    expect(err('#12')).toMatch(/3, 6, or 8 digits/)
    expect(err('#1234')).toMatch(/ambiguous/)
    expect(err('#12345')).toMatch(/has 5/)
    expect(err('#GGGGGG')).toMatch(/Not a color/)
    expect(err('rgb(256, 0, 0)')).toMatch(/Red goes from 0 to 255/)
    expect(err('rgb(1, 2)')).toMatch(/needs 3 values/)
    expect(err('rgba(1, 2, 3, 2)')).toMatch(/Alpha goes from 0 to 1/)
    expect(err('rgb(a, 2, 3)')).toMatch(/Red "a"/)
    expect(err('hsl(10, 120%, 50%)')).toMatch(/Saturation goes from 0% to 100%/)
    expect(err('hsl(10%, 50%, 50%)')).toMatch(/Hue/)
    expect(err('blue')).toMatch(/Not a color/)
  })

  it('every example parses', () => {
    for (const e of examples) expect(parseColor(e).ok).toBe(true)
  })
})

describe('color output', () => {
  const c: Rgba = { r: 255, g: 100, b: 41, a: 1 }
  const half: Rgba = { r: 255, g: 100, b: 41, a: 0.5 }

  it('formats HEX, RGB, RGBA, ARGB, HSL', () => {
    expect(toHex(c)).toBe('#FF6429')
    expect(toRgb(c)).toBe('rgb(255, 100, 41)')
    expect(toRgba(c)).toBe('rgba(255, 100, 41, 1)')
    expect(toArgbHex(c)).toBe('#FFFF6429')
    expect(toArgbHex(half)).toBe('#80FF6429')
    expect(toHsl(c)).toBe('hsl(16.5, 100%, 58%)')
    expect(toHsl(half)).toBe('hsla(16.5, 100%, 58%, 0.5)')
    expect(formats(c).map((f) => f.id)).toEqual(['hex', 'rgb', 'rgba', 'argb', 'hsl'])
  })

  it('round-trips through HSL and ARGB', () => {
    for (const hex of ['#FF6429', '#222432', '#00FF88', '#808080', '#000000', '#FFFFFF', '#123456']) {
      const col = ok(hex)
      const hsl = rgbToHsl(col)
      expect(toHex({ ...hslToRgb(hsl.h, hsl.s, hsl.l), a: 1 })).toBe(hex)
      expect(toHex(ok(toArgbHex(col)))).toBe(hex)
      expect(toHex(ok(toHsl(col)))).toBe(hex)
    }
  })

  it('picks readable text for the swatch', () => {
    expect(readableOn({ r: 255, g: 255, b: 255, a: 1 })).toBe('#000000')
    expect(readableOn({ r: 34, g: 36, b: 50, a: 1 })).toBe('#FFFFFF')
  })
})
