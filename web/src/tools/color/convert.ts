// Color conversion for #/color. Runs in the browser, no dependencies.
// Reads HEX (#rgb, #rrggbb, and 8-digit hex as ARGB #aarrggbb), rgb() / rgba(), hsl() / hsla().
// An 8-digit hex is read as ARGB (Android / .NET order), not CSS #rrggbbaa; the result says so.

export type Rgba = { r: number; g: number; b: number; a: number }

export type InputFormat = 'hex' | 'argb' | 'rgb' | 'rgba' | 'hsl' | 'hsla'

export type ParseResult =
  | { ok: true; color: Rgba; format: InputFormat; note?: string }
  | { ok: false; error: string }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const round = (n: number, digits = 0) => {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

export function parseColor(input: string): ParseResult {
  const raw = input.trim()
  if (!raw) return { ok: false, error: 'Enter a color, for example #FF6429 or rgb(255, 100, 41).' }

  const hex = /^(?:#|0x)?([0-9a-f]+)$/i.exec(raw)
  if (hex && (raw.startsWith('#') || raw.toLowerCase().startsWith('0x') || /^[0-9a-f]{3}$|^[0-9a-f]{6}$|^[0-9a-f]{8}$/i.test(raw))) {
    return parseHex(hex[1])
  }

  const fn = /^(rgba?|hsla?)\s*\(\s*([^)]*)\)\s*;?$/i.exec(raw)
  if (fn) {
    const name = fn[1].toLowerCase() as 'rgb' | 'rgba' | 'hsl' | 'hsla'
    const parts = splitArgs(fn[2])
    if (!parts) return { ok: false, error: `Could not read the values inside ${name}( ).` }
    return name.startsWith('rgb') ? parseRgb(name as 'rgb' | 'rgba', parts) : parseHsl(name as 'hsl' | 'hsla', parts)
  }

  return { ok: false, error: 'Not a color this tool reads. Use HEX (#FF6429), ARGB (#80FF6429), rgb(), rgba(), hsl(), or hsla().' }
}

function parseHex(digits: string): ParseResult {
  const d = digits.toUpperCase()
  if (d.length === 3) {
    const [r, g, b] = [...d].map((c) => parseInt(c + c, 16))
    return { ok: true, color: { r, g, b, a: 1 }, format: 'hex' }
  }
  if (d.length === 6) {
    return { ok: true, color: { r: parseInt(d.slice(0, 2), 16), g: parseInt(d.slice(2, 4), 16), b: parseInt(d.slice(4, 6), 16), a: 1 }, format: 'hex' }
  }
  if (d.length === 8) {
    const a = parseInt(d.slice(0, 2), 16)
    return {
      ok: true,
      color: { r: parseInt(d.slice(2, 4), 16), g: parseInt(d.slice(4, 6), 16), b: parseInt(d.slice(6, 8), 16), a: round(a / 255, 3) },
      format: 'argb',
      note: `Read as ARGB: alpha ${d.slice(0, 2)} first, then red, green, blue (not CSS #RRGGBBAA).`,
    }
  }
  if (d.length === 4) return { ok: false, error: 'A 4-digit hex is ambiguous. Use 3, 6, or 8 digits (8 digits are read as ARGB).' }
  return { ok: false, error: `A hex color has 3, 6, or 8 digits; this one has ${d.length}.` }
}

// "255, 100, 41" | "255 100 41 / 0.5" -> ["255","100","41","0.5"]
function splitArgs(s: string): string[] | null {
  const t = s.trim()
  if (!t) return null
  const slash = t.split('/')
  if (slash.length > 2) return null
  const main = slash[0].trim().split(/\s*,\s*|\s+/).filter(Boolean)
  if (slash.length === 2) {
    const alpha = slash[1].trim()
    if (!alpha || t.includes(',')) return null
    main.push(alpha)
  }
  return main
}

function num(s: string): number | null {
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)%?$/.test(s)) return null
  return parseFloat(s)
}

function alphaOf(s: string | undefined): number | string {
  if (s === undefined) return 1
  const n = num(s)
  if (n === null) return `Alpha "${s}" is not a number.`
  const a = s.endsWith('%') ? n / 100 : n
  if (a < 0 || a > 1) return 'Alpha goes from 0 to 1 (or 0% to 100%).'
  return a
}

function parseRgb(name: 'rgb' | 'rgba', parts: string[]): ParseResult {
  if (parts.length < 3 || parts.length > 4) return { ok: false, error: `${name}( ) needs 3 values (red, green, blue) and an optional alpha.` }
  const ch: number[] = []
  for (const [i, p] of parts.slice(0, 3).entries()) {
    const n = num(p)
    if (n === null) return { ok: false, error: `${['Red', 'Green', 'Blue'][i]} "${p}" is not a number.` }
    const v = p.endsWith('%') ? (n / 100) * 255 : n
    if (v < 0 || v > 255) return { ok: false, error: `${['Red', 'Green', 'Blue'][i]} goes from 0 to 255 (or 0% to 100%).` }
    ch.push(Math.round(v))
  }
  const a = alphaOf(parts[3])
  if (typeof a === 'string') return { ok: false, error: a }
  return { ok: true, color: { r: ch[0], g: ch[1], b: ch[2], a }, format: parts.length === 4 ? 'rgba' : 'rgb' }
}

function parseHsl(name: 'hsl' | 'hsla', parts: string[]): ParseResult {
  if (parts.length < 3 || parts.length > 4) return { ok: false, error: `${name}( ) needs hue, saturation, and lightness, and an optional alpha.` }
  const hRaw = parts[0].replace(/deg$/i, '')
  const h = num(hRaw)
  if (h === null || hRaw.endsWith('%')) return { ok: false, error: `Hue "${parts[0]}" should be a number of degrees.` }
  const sl: number[] = []
  for (const [i, p] of parts.slice(1, 3).entries()) {
    const n = num(p)
    if (n === null) return { ok: false, error: `${i ? 'Lightness' : 'Saturation'} "${p}" is not a number.` }
    if (n < 0 || n > 100) return { ok: false, error: `${i ? 'Lightness' : 'Saturation'} goes from 0% to 100%.` }
    sl.push(n)
  }
  const a = alphaOf(parts[3])
  if (typeof a === 'string') return { ok: false, error: a }
  const { r, g, b } = hslToRgb(h, sl[0], sl[1])
  return { ok: true, color: { r, g, b, a }, format: parts.length === 4 ? 'hsla' : 'hsl' }
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hh = (((h % 360) + 360) % 360) / 360
  const ss = clamp(s, 0, 100) / 100
  const ll = clamp(l, 0, 100) / 100
  if (ss === 0) {
    const v = Math.round(ll * 255)
    return { r: v, g: v, b: v }
  }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss
  const p = 2 * ll - q
  const f = (t: number) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  return { r: Math.round(f(hh + 1 / 3) * 255), g: Math.round(f(hh) * 255), b: Math.round(f(hh - 1 / 3) * 255) }
}

export function rgbToHsl({ r, g, b }: Pick<Rgba, 'r' | 'g' | 'b'>): { h: number; s: number; l: number } {
  const rr = r / 255, gg = g / 255, bb = b / 255
  const max = Math.max(rr, gg, bb), min = Math.min(rr, gg, bb)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: round(l * 100, 1) }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = max === rr ? (gg - bb) / d + (gg < bb ? 6 : 0) : max === gg ? (bb - rr) / d + 2 : (rr - gg) / d + 4
  h *= 60
  return { h: round(h, 1) % 360, s: round(s * 100, 1), l: round(l * 100, 1) }
}

const hex2 = (n: number) => clamp(Math.round(n), 0, 255).toString(16).toUpperCase().padStart(2, '0')
const alphaText = (a: number) => String(round(a, 2))

export function toHex(c: Rgba): string {
  return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`
}
export function toArgbHex(c: Rgba): string {
  return `#${hex2(c.a * 255)}${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`
}
export function toRgb(c: Rgba): string {
  return `rgb(${c.r}, ${c.g}, ${c.b})`
}
export function toRgba(c: Rgba): string {
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${alphaText(c.a)})`
}
export function toHsl(c: Rgba): string {
  const { h, s, l } = rgbToHsl(c)
  return c.a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${alphaText(c.a)})` : `hsl(${h}, ${s}%, ${l}%)`
}

/** All outputs, in the order the page shows them. */
export function formats(c: Rgba): { id: string; label: string; text: string }[] {
  return [
    { id: 'hex', label: 'HEX', text: toHex(c) },
    { id: 'rgb', label: 'RGB', text: toRgb(c) },
    { id: 'rgba', label: 'RGBA', text: toRgba(c) },
    { id: 'argb', label: 'ARGB (hex, alpha first)', text: toArgbHex(c) },
    { id: 'hsl', label: c.a < 1 ? 'HSLA' : 'HSL', text: toHsl(c) },
  ]
}

/** CSS color for the preview swatch (keeps alpha). */
export function cssColor(c: Rgba): string {
  return toRgba(c)
}

/** Black or white text on top of the color (WCAG relative luminance). */
export function readableOn(c: Rgba): '#000000' | '#FFFFFF' {
  const lin = (v: number) => {
    const x = v / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  }
  const L = 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
  return L > 0.179 ? '#000000' : '#FFFFFF'
}

export const examples = ['#FF6429', '#0F8', 'rgb(34, 36, 50)', 'rgba(255, 100, 41, 0.5)', '#80FF6429', 'hsl(210, 60%, 50%)']
