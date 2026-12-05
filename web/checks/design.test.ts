import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { webRoot } from './repo.ts'

const css = readFileSync(join(webRoot, 'src', 'index.css'), 'utf8')

type Rule = { selector: string; body: string }
const rules: Rule[] = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selector: m[1].trim().replace(/\s+/g, ' '),
  body: m[2],
}))

const sizeOf = (selector: string, nth = 0): number | undefined => {
  const hits = rules
    .filter((r) => r.selector.split(',').map((s) => s.trim()).includes(selector) && /font-size:/.test(r.body))
    .map((r) => parseFloat(r.body.match(/font-size:\s*([\d.]+)rem/)?.[1] ?? 'NaN'))
  return hits[nth]
}

const SCALE = [0.8125, 0.875, 0.9375, 1, 1.125, 1.25, 1.375, 1.5, 1.75]

describe('type scale (index.css)', () => {
  it('uses rem only and only sizes on the scale', () => {
    const declared = rules.flatMap((r) => [...r.body.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1].trim()))
    expect(declared.length).toBeGreaterThan(0)
    for (const value of declared) {
      expect(value, 'font sizes are rem').toMatch(/^[\d.]+rem$/)
      expect(SCALE, `${value} is not on the scale`).toContain(parseFloat(value))
    }
  })

  it('keeps one display size: only the page title (h1) uses 1.75rem', () => {
    const display = rules.filter((r) => /font-size:\s*1\.75rem/.test(r.body))
    expect(display.map((r) => r.selector)).toEqual(['h1, .section-title'])
  })

  it('steps everything else down from the page title', () => {
    expect(sizeOf('h1')).toBe(1.75)
    for (const selector of ['.brand-link', '.drop-title', '.tool-card h2', '.clock']) {
      expect(sizeOf(selector), selector).toBeLessThan(1.75)
    }
    expect(sizeOf('.drop-title'), 'drop title is smaller than page title').toBeLessThan(sizeOf('h1')!)
    expect(sizeOf('.brand-link'), 'wordmark is quieter than the page title').toBeLessThan(sizeOf('.drop-title')!)
  })

  it('keeps hints at body size or quieter, and the preview at reading size', () => {
    expect(sizeOf('.drop-hint')).toBeLessThanOrEqual(0.9375)
    expect(sizeOf('.preview')).toBe(1)
    expect(sizeOf('.preview h1')).toBeGreaterThan(sizeOf('.preview h2')!)
    expect(sizeOf('.preview h2')).toBeGreaterThan(sizeOf('.preview h3')!)
    expect(sizeOf('.preview h3')).toBeGreaterThan(sizeOf('.preview')!)
  })

  it('uses chrome size for navigation and step labels', () => {
    for (const selector of ['.nav a', '.step', '.view-toggle button', '.copy-msg']) {
      expect(sizeOf(selector), selector).toBe(0.8125)
    }
  })

  it('keeps raw source and code in monospace, controls in sans', () => {
    const family = (selector: string) =>
      rules.find((r) => r.selector.split(',').map((s) => s.trim()).includes(selector) && /font-family:/.test(r.body))?.body.match(/font-family:\s*([^;]+);/)?.[1]
    expect(family('pre')).toBe('var(--font-mono)')
    expect(family('.editor--short')).toBe('var(--font-mono)')
    expect(family('.button')).toBe('var(--font-sans)')
    expect(family('.nav a')).toBe('var(--font-sans)')
  })

  it('limits serif to the page, brand, tool-card titles and preview headings', () => {
    const serif = rules.filter((r) => /font-family:\s*var\(--font-serif\)/.test(r.body)).map((r) => r.selector)
    expect(serif).toEqual([":root, :root[data-theme='light']", '.brand-link', '.tool-card h2', '.preview :is(h1, h2, h3, h4)'])
  })

  it('does not set a pixel root size', () => {
    expect(css).not.toMatch(/(?:^|\n)\s*(?:html|:root)[^{]*\{[^}]*font-size:\s*\d+px/)
  })
})
