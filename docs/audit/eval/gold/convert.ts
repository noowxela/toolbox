export type Result = { ok: true; text: string } | { ok: false; error: string }

export function encodeBase64(text: string, opts: { urlSafe?: boolean; padding?: boolean } = {}): string {
  const { urlSafe = false, padding = true } = opts
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  let out = btoa(bin)
  if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_')
  if (!padding) out = out.replace(/=+$/, '')
  return out
}

export function decodeBase64(input: string): Result {
  const clean = input.replace(/[ \t\r\n\f\v]+/g, '')
  if (!/^[A-Za-z0-9+/_-]*={0,2}$/.test(clean)) return { ok: false, error: 'Contains characters that are not Base64.' }
  const body = clean.replace(/=+$/, '')
  if (body.length % 4 === 1) return { ok: false, error: 'Not a valid Base64 length.' }
  const std = body.replace(/-/g, '+').replace(/_/g, '/')
  try {
    const bin = atob(std + '='.repeat((4 - (std.length % 4)) % 4))
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
  } catch {
    return { ok: false, error: 'Not valid UTF-8 text.' }
  }
}

export const encodeUrl = (text: string): string => encodeURIComponent(text)

export function decodeUrl(input: string): Result {
  try {
    return { ok: true, text: decodeURIComponent(input) }
  } catch {
    return { ok: false, error: 'Malformed percent-encoding.' }
  }
}
