import { useState } from 'react'
import { LocalNote } from '../../components/LocalNote.tsx'
import { useCopy } from '../../components/useCopy.ts'
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl } from './convert.ts'

export default function Base64Tool() {
  const [mode, setMode] = useState<'base64' | 'url'>('base64')
  const [dir, setDir] = useState<'encode' | 'decode'>('encode')
  const [input, setInput] = useState('')
  const { copy } = useCopy()
  let output = ''
  let error = ''
  if (dir === 'encode') output = mode === 'base64' ? encodeBase64(input) : encodeUrl(input)
  else {
    const r = mode === 'base64' ? decodeBase64(input) : decodeUrl(input)
    if (r.ok) output = r.text
    else error = r.error
  }
  return (
    <section className="card tool-stack">
      <h1 className="section-title">Base64 &amp; URL encoding</h1>
      <div>
        <button className="button button--small" onClick={() => setMode('base64')}>Base64</button>
        <button className="button button--small" onClick={() => setMode('url')}>URL</button>
        <button className="button button--small" onClick={() => setDir('encode')}>Encode</button>
        <button className="button button--small" onClick={() => setDir('decode')}>Decode</button>
      </div>
      <textarea className="editor" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Input" />
      {error ? <p role="alert">{error}</p> : null}
      <textarea className="editor" readOnly value={output} aria-label="Output" />
      <button className="button" onClick={() => copy(output)}>Copy</button>
      <LocalNote />
    </section>
  )
}
