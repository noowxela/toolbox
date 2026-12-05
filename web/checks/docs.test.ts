import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { exists, read, registryEntries, repoRoot } from './repo.ts'

const entries = registryEntries()
// docs/archive holds frozen pre-audit docs for humans; they are not validated against the code.
const docFiles = ['README.md', ...(exists('docs') ? readdirSync(join(repoRoot, 'docs'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md') && !f.startsWith('archive')).map((f) => `docs/${f}`) : [])].filter((f) => exists(f))

describe('docs stay true to the code', () => {
  it('names no machine-specific absolute paths', () => {
    for (const file of docFiles) expect(read(file), file).not.toMatch(/\/Users\/|C:\\Users\\/)
  })

  it('only references repo paths that exist', () => {
    const pathLike = /`((?:docs|web|api|\.github)\/[^`\s*<>]+|render\.yaml)`/g
    for (const file of docFiles) {
      for (const [, ref] of read(file).matchAll(pathLike)) {
        if (ref.includes('...') || /\bNNN\b/.test(ref)) continue
        expect(exists(ref.replace(/\/$/, '')), `${file} mentions \`${ref}\`, which does not exist`).toBe(true)
      }
    }
  })

  it('only mentions tool routes that are registered', () => {
    const routes = new Set(entries.map((e) => `#${e.path}`))
    for (const file of docFiles) {
      for (const [, route] of read(file).matchAll(/`(#\/[a-z][a-z0-9-]*)`/g)) {
        expect(routes.has(route), `${file} mentions \`${route}\`, which is not in registry.tsx`).toBe(true)
      }
    }
  })

  it.skipIf(!exists('README.md') || !/\| Tool \| Route \|/.test(read('README.md')))('keeps the README tool table equal to the registry', () => {
    const rows = [...read('README.md').matchAll(/^\| (?!Tool |---)[^|]+\| `(#\/[a-z0-9-]+)` \| ([^|]+) \|$/gm)].map((m) => ({
      route: m[1],
      where: m[2].trim(),
    }))
    expect(rows.map((r) => r.route).sort()).toEqual(entries.map((e) => `#${e.path}`).sort())
    for (const row of rows) {
      const entry = entries.find((e) => `#${e.path}` === row.route)!
      expect(row.where, row.route).toBe(entry.local ? 'Browser' : 'API')
    }
  })

  it.skipIf(!exists('docs/todo.md'))('has no open todo for a tool that already exists', () => {
    const open = read('docs/todo.md').split('\n').filter((line) => /^- \[ \]/.test(line))
    for (const line of open) {
      for (const [, route] of line.matchAll(/`(#\/[a-z0-9-]+)`/g)) {
        expect(entries.some((e) => `#${e.path}` === route), `open todo for ${route}, but it is already registered: tick it`).toBe(false)
      }
    }
  })
})

describe.skipIf(!exists('docs/sdd/INDEX.md'))('SDD index (docs/sdd/INDEX.md)', () => {
  const sddFiles = () => readdirSync(join(repoRoot, 'docs', 'sdd')).filter((f) => /^\d{3}-.+\.md$/.test(f)).sort()
  const index = () => read('docs', 'sdd', 'INDEX.md')

  it('numbers SDDs 001, 002, ... without gaps', () => {
    expect(sddFiles().map((f) => f.slice(0, 3))).toEqual(sddFiles().map((_, i) => String(i + 1).padStart(3, '0')))
  })

  it('lists every SDD once with the status from its header', () => {
    for (const file of sddFiles()) {
      const id = file.slice(0, 3)
      const status = read('docs', 'sdd', file).match(/\*\*Status:\*\*\s*`([a-z]+)`/)?.[1]
      expect(status, `${file} needs a **Status:** \`...\` line`).toMatch(/^(draft|approved|implemented|superseded)$/)
      const rows = index().split('\n').filter((line) => line.startsWith(`| ${id} |`))
      expect(rows.length, `${file} must have exactly one row in INDEX.md`).toBe(1)
      expect(rows[0], `${file} status in INDEX.md`).toMatch(new RegExp(`\\| ${status} \\|$`))
    }
  })

  it('lists no SDD that does not exist', () => {
    const ids = [...index().matchAll(/^\| (\d{3}) \|/gm)].map((m) => m[1])
    expect(ids).toEqual(sddFiles().map((f) => f.slice(0, 3)))
  })
})
