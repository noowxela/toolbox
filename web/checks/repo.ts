import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const webRoot = fileURLToPath(new URL('..', import.meta.url))
export const repoRoot = join(webRoot, '..')
export const toolsDir = join(webRoot, 'src', 'tools')

export type RegistryEntry = {
  id: string
  path: string
  where: string
  local: boolean
  importPath: string
  /** Folder under src/tools/ that holds the tool, taken from its import path. */
  dir: string
}

export function read(...parts: string[]): string {
  return readFileSync(join(repoRoot, ...parts), 'utf8')
}

export function exists(...parts: string[]): boolean {
  return existsSync(join(repoRoot, ...parts))
}

/** Reads registry.tsx as text so this check needs no React or DOM types. */
export function registryEntries(): RegistryEntry[] {
  const source = readFileSync(join(toolsDir, 'registry.tsx'), 'utf8')
  const list = source.slice(source.indexOf('export const tools'), source.indexOf('export function toolByPath'))
  const blocks = [...list.matchAll(/\n  \{\n([\s\S]*?)\n  \},?/g)].map((m) => m[1])
  return blocks.map((block) => {
    const field = (name: string) => block.match(new RegExp(`\\b${name}: '([^']+)'`))?.[1] ?? ''
    const importPath = block.match(/import\('([^']+)'\)/)?.[1] ?? ''
    return {
      id: field('id'),
      path: field('path'),
      where: field('where'),
      local: /\blocal: true\b/.test(block),
      importPath,
      dir: importPath.split('/')[1] ?? '',
    }
  })
}

export function toolDirs(): string[] {
  return readdirSync(toolsDir).filter((name) => statSync(join(toolsDir, name)).isDirectory())
}

export function filesIn(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
}

/** The `/tools` list in api/main.py, in source order. */
export function apiTools(): { id: string; runs: string }[] {
  const source = read('api', 'main.py')
  return [...source.matchAll(/\{"id": "([^"]+)"[^}]*"runs": "([^"]+)"[^}]*\}/g)].map((m) => ({ id: m[1], runs: m[2] }))
}
