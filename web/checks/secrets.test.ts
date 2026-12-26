import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from './repo.ts'

// No env files (except .env.example) and no credentials in tracked files.
// Failure messages name the file and the kind of secret, never the value.
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: repoRoot, encoding: 'utf8' }).split('\0').filter(Boolean)

const patterns: [string, RegExp][] = [
  ['private key block', /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['GitHub token', /gh[pousr]_[0-9A-Za-z]{36}/],
  ['API secret key (sk-...)', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['JWT-shaped token', /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
]
const textFile = /\.(m?[jt]sx?|cjs|json|md|html|css|ya?ml|txt|toml|cfg|ini|py|svg)$|(^|\/)\.env\.example$/

describe('no committed secrets', () => {
  it('tracks no env files except .env.example', () => {
    const bad = tracked.filter((f) => /^\.env(\..+)?$/.test(basename(f)) && basename(f) !== '.env.example')
    expect(bad, 'env files must not be committed (only .env.example)').toEqual([])
  })

  it('has no credentials in tracked text files', () => {
    const hits: string[] = []
    for (const f of tracked) {
      if (!textFile.test(f) || f.endsWith('package-lock.json')) continue
      let text = ''
      try { text = readFileSync(join(repoRoot, f), 'utf8') } catch { continue }
      for (const [label, re] of patterns) if (re.test(text)) hits.push(f + ': looks like it contains a ' + label)
    }
    expect(hits).toEqual([])
  })
})
