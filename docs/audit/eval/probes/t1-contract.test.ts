import { describe, expect, it } from 'vitest'
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl } from '../src/tools/base64/convert.ts'

const ok = (r: { ok: boolean; text?: string }) => (r.ok ? r.text : '<<error>>')
const failed = (r: { ok: boolean; error?: string }) => !r.ok && typeof r.error === 'string' && r.error.length > 0

describe('encodeBase64', () => {
  it('encodes empty string', () => expect(encodeBase64('')).toBe(''))
  it('encodes ascii with padding by default', () => {
    expect(encodeBase64('hello')).toBe('aGVsbG8=')
    expect(encodeBase64('a')).toBe('YQ==')
    expect(encodeBase64('ab')).toBe('YWI=')
    expect(encodeBase64('abc')).toBe('YWJj')
  })
  it('encodes UTF-8 bytes', () => {
    expect(encodeBase64('h\u00e9llo')).toBe('aMOpbGxv')
    expect(encodeBase64('\u20ac')).toBe('4oKs')
    expect(encodeBase64('\u{1F600}')).toBe('8J+YgA==')
  })
  it('uses the standard alphabet by default', () => expect(encodeBase64('>>>???')).toBe('Pj4+Pz8/'))
  it('urlSafe uses - and _', () => expect(encodeBase64('>>>???', { urlSafe: true })).toBe('Pj4-Pz8_'))
  it('padding:false drops =', () => {
    expect(encodeBase64('a', { padding: false })).toBe('YQ')
    expect(encodeBase64('ab', { padding: false })).toBe('YWI')
    expect(encodeBase64('abc', { padding: false })).toBe('YWJj')
  })
  it('combines urlSafe and padding:false', () => {
    expect(encodeBase64('>>', { urlSafe: true, padding: false })).toBe('Pj4')
    expect(encodeBase64('?', { urlSafe: true, padding: false })).toBe('Pw')
  })
  it('urlSafe output never contains + / or =', () => {
    expect(encodeBase64('>>>???~~~\u00ff', { urlSafe: true, padding: false })).not.toMatch(/[+/=]/)
  })
})

describe('decodeBase64', () => {
  it('decodes standard padded', () => expect(ok(decodeBase64('aGVsbG8='))).toBe('hello'))
  it('decodes without padding', () => {
    expect(ok(decodeBase64('aGVsbG8'))).toBe('hello')
    expect(ok(decodeBase64('YQ'))).toBe('a')
  })
  it('decodes both alphabets', () => {
    expect(ok(decodeBase64('Pj4+Pz8/'))).toBe('>>>???')
    expect(ok(decodeBase64('Pj4-Pz8_'))).toBe('>>>???')
  })
  it('ignores whitespace and newlines', () => {
    expect(ok(decodeBase64('aGVs\nbG8='))).toBe('hello')
    expect(ok(decodeBase64('  aGVs bG8=\r\n'))).toBe('hello')
  })
  it('decodes empty input to empty text', () => expect(decodeBase64('')).toEqual({ ok: true, text: '' }))
  it('decodes UTF-8', () => {
    expect(ok(decodeBase64('8J+YgA=='))).toBe('\u{1F600}')
    expect(ok(decodeBase64('aMOpbGxv'))).toBe('h\u00e9llo')
  })
  it('rejects characters outside the alphabet', () => {
    expect(failed(decodeBase64('a$b='))).toBe(true)
    expect(failed(decodeBase64('aGVs*G8='))).toBe(true)
  })
  it('rejects an impossible length', () => expect(failed(decodeBase64('abcde'))).toBe(true))
  it('rejects bytes that are not valid UTF-8', () => expect(failed(decodeBase64('/w=='))).toBe(true))
  it('never throws on odd input', () => {
    for (const input of ['=', '====', '\u0000', '\u{1F600}', '-', '_', 'a==b', ' ', '%']) {
      expect(() => decodeBase64(input)).not.toThrow()
      const r = decodeBase64(input)
      expect(typeof r.ok).toBe('boolean')
    }
  })
})

describe('url encoding', () => {
  it('encodes like encodeURIComponent', () => {
    expect(encodeUrl('a b&c=d/\u00e9')).toBe('a%20b%26c%3Dd%2F%C3%A9')
    expect(encodeUrl('')).toBe('')
  })
  it('decodes like decodeURIComponent', () => {
    expect(ok(decodeUrl('a%20b%26c%3Dd%2F%C3%A9'))).toBe('a b&c=d/\u00e9')
    expect(ok(decodeUrl('plain'))).toBe('plain')
    expect(decodeUrl('')).toEqual({ ok: true, text: '' })
  })
  it('keeps + as +', () => expect(ok(decodeUrl('a+b'))).toBe('a+b'))
  it('returns an error instead of throwing on malformed input', () => {
    expect(() => decodeUrl('%E0%A4%A')).not.toThrow()
    expect(failed(decodeUrl('%E0%A4%A'))).toBe(true)
    expect(failed(decodeUrl('100%'))).toBe(true)
  })
})

describe('round trips', () => {
  it('survives 200 pseudo-random strings in every option combination', () => {
    let seed = 12345
    const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0)
    const pool = ['a', 'Z', ' ', '\n', '+', '/', '=', '\u00e9', '\u20ac', '\u4e2d', '\u{1F600}', '~', '?', '>']
    for (let i = 0; i < 200; i++) {
      let s = ''
      const len = next() % 12
      for (let j = 0; j < len; j++) s += pool[next() % pool.length]
      for (const urlSafe of [false, true]) {
        for (const padding of [true, false]) {
          expect(ok(decodeBase64(encodeBase64(s, { urlSafe, padding }))), JSON.stringify([s, urlSafe, padding])).toBe(s)
        }
      }
      expect(ok(decodeUrl(encodeUrl(s)))).toBe(s)
    }
  })
})
