import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { apiTools, filesIn, registryEntries, toolDirs, toolsDir, webRoot } from './repo.ts'

const entries = registryEntries()
const local = entries.filter((e) => e.local)
const server = entries.filter((e) => !e.local)

const networkApis = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b|import\.meta\.env|VITE_API_URL/

describe('tool registry (web/src/tools/registry.tsx)', () => {
  it('parses every entry', () => {
    expect(entries.length).toBeGreaterThanOrEqual(7)
    for (const e of entries) {
      expect(e.id, 'id').not.toBe('')
      expect(e.importPath, `${e.id} import path`).not.toBe('')
    }
  })

  it('has unique ids and paths, and path is "/" + id', () => {
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length)
    expect(new Set(entries.map((e) => e.path)).size).toBe(entries.length)
    for (const e of entries) expect(e.path, e.id).toBe(`/${e.id}`)
  })

  it('has one folder per tool and one tool per folder (folder name may differ from id)', () => {
    expect(toolDirs().sort()).toEqual(entries.map((e) => e.dir).sort())
  })

  it('lazy-loads <id>/<Name>Tool.tsx from its own folder', () => {
    for (const e of entries) {
      expect(e.importPath, e.id).toMatch(/^\.\/[a-z0-9-]+\/[A-Z][A-Za-z0-9]*Tool\.tsx$/)
      expect(() => readFileSync(join(toolsDir, e.importPath), 'utf8'), `${e.importPath} exists`).not.toThrow()
    }
  })

  it('labels where each tool runs consistently with `local`', () => {
    for (const e of local) expect(e.where, e.id).toBe('On this device')
    for (const e of server) expect(e.where, e.id).toBe('Uses the server')
  })

  it('keeps pure logic tested: every on-device tool has a colocated *.test.ts', () => {
    for (const e of local) {
      const tests = filesIn(join(toolsDir, e.dir)).filter((f) => f.endsWith('.test.ts'))
      expect(tests.length, `${e.id} needs a *.test.ts in src/tools/${e.dir}/`).toBeGreaterThan(0)
    }
  })

  it('tells the user on-device tools stay on the device (LocalNote)', () => {
    for (const e of local) {
      const page = readFileSync(join(toolsDir, e.importPath), 'utf8')
      expect(page, `${e.id} page should render <LocalNote />`).toMatch(/LocalNote/)
    }
  })
})

describe('api /tools list (api/main.py)', () => {
  it('lists the same ids as the registry', () => {
    expect(
      apiTools().map((t) => t.id).sort(),
      'add the tool to GET /tools in api/main.py as one {"id": ..., "name": ..., "runs": ...} dict per line',
    ).toEqual(entries.map((e) => e.id).sort())
  })

  it('says "browser" for on-device tools and "api" for server tools', () => {
    const runs = new Map(apiTools().map((t) => [t.id, t.runs]))
    for (const e of entries) expect(runs.get(e.id), e.id).toBe(e.local ? 'browser' : 'api')
  })
})

describe('browser-only tools stay offline', () => {
  it('has no network API or API URL in any on-device tool folder', () => {
    for (const e of local) {
      for (const file of filesIn(join(toolsDir, e.dir)).filter((f) => !f.endsWith('.test.ts'))) {
        const stripped = readFileSync(file, 'utf8').replace(/\/\/.*$/gm, '')
        expect(stripped, `${e.dir}/${basename(file)} must not use the network`).not.toMatch(networkApis)
      }
    }
  })

  it('keeps shared code (outside tools/) free of fetch and VITE_API_URL', () => {
    const shared = filesIn(join(webRoot, 'src')).filter(
      (f) => /\.(ts|tsx)$/.test(f) && !f.includes(`${join('src', 'tools')}`) && !f.endsWith('.test.ts') && !f.endsWith('vite-env.d.ts'),
    )
    for (const file of shared) {
      const stripped = readFileSync(file, 'utf8').replace(/\/\/.*$/gm, '')
      expect(stripped, `${file} must not use the network`).not.toMatch(networkApis)
    }
  })
})
