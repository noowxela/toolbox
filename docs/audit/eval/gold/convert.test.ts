import { describe, expect, it } from 'vitest'
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl } from './convert.ts'

describe('base64', () => {
  it('encodes', () => expect(encodeBase64('hello')).toBe('aGVsbG8='))
  it('decodes', () => expect(decodeBase64('aGVsbG8=')).toEqual({ ok: true, text: 'hello' }))
  it('url safe', () => expect(encodeBase64('>>>???', { urlSafe: true })).toBe('Pj4-Pz8_'))
  it('rejects junk', () => expect(decodeBase64('a$').ok).toBe(false))
  it('url round trip', () => expect(decodeUrl(encodeUrl('a b'))).toEqual({ ok: true, text: 'a b' }))
})
