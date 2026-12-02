import { useState } from 'react'
import { Field } from '../../components/Field.tsx'
import { LocalNote } from '../../components/LocalNote.tsx'
import { useCopy } from '../../components/useCopy.ts'
import { cssColor, examples, formats, parseColor, readableOn, toArgbHex, toHex, toHsl, toRgba, type InputFormat, type Rgba } from './convert.ts'

const storageKey = 'toolbox-color'

function loadValue(): string {
  try {
    return localStorage.getItem(storageKey) || '#FF6429'
  } catch {
    return '#FF6429'
  }
}

// Write a color back in the same notation the person was using.
function inFormat(c: Rgba, format: InputFormat): string {
  if (format === 'argb') return toArgbHex(c)
  if (format === 'hsl' || format === 'hsla') return toHsl(c)
  if (format === 'rgb' || format === 'rgba') return c.a < 1 ? toRgba(c) : `rgb(${c.r}, ${c.g}, ${c.b})`
  return c.a < 1 ? toArgbHex(c) : toHex(c)
}

export default function ColorTool() {
  const [value, setValueState] = useState(loadValue)
  const [last, setLast] = useState<{ color: Rgba; format: InputFormat }>(() => {
    const p = parseColor(value)
    return p.ok ? { color: p.color, format: p.format } : { color: { r: 255, g: 100, b: 41, a: 1 }, format: 'hex' }
  })
  const { copied, copy } = useCopy()
  const parsed = parseColor(value)

  // Every change goes through here: keep the last valid color for the preview, and remember it for the next visit.
  function setValue(next: string) {
    setValueState(next)
    const p = parseColor(next)
    if (!p.ok) return
    setLast({ color: p.color, format: p.format })
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // The tool still works for this visit.
    }
  }

  const color = parsed.ok ? parsed.color : last.color
  const format = parsed.ok ? parsed.format : last.format

  function setFromPicker(hex: string) {
    const p = parseColor(hex)
    if (p.ok) setValue(inFormat({ ...p.color, a: color.a }, format))
  }

  function setAlpha(percent: number) {
    setValue(inFormat({ ...color, a: Math.round(percent) / 100 }, format === 'hex' && percent < 100 ? 'rgba' : format))
  }

  return (
    <section className="card tool-stack">
      <h1>Color converter</h1>
      <p className="lede">HEX, RGB, RGBA, ARGB, and HSL. Type or paste any of them, or pick a color; everything else updates as you type.</p>
      <LocalNote />

      <div className="color-top">
        <div className="color-swatch" aria-hidden="true">
          <div style={{ background: cssColor(color), color: readableOn(color) }}>
            <span>{toHex(color)}</span>
            {color.a < 1 ? <span>{Math.round(color.a * 100)}%</span> : null}
          </div>
        </div>
        <div className="tool-stack">
          <Field
            label="Color"
            htmlFor="color-value"
            hint="#RGB, #RRGGBB, 8-digit hex read as ARGB (#AARRGGBB), rgb(), rgba(), hsl(), or hsla()."
          >
            <div className="inline-form">
              <input
                id="color-pick"
                className="color-pick"
                type="color"
                aria-label="Pick a color"
                value={toHex(color).toLowerCase()}
                onChange={(event) => setFromPicker(event.target.value)}
              />
              <input
                id="color-value"
                className="control"
                value={value}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!parsed.ok}
                aria-describedby="color-error"
                onChange={(event) => setValue(event.target.value)}
              />
            </div>
          </Field>
          {!parsed.ok ? (
            <p className="error" id="color-error" role="status">
              {parsed.error}
            </p>
          ) : parsed.note ? (
            <p className="notice" id="color-error" role="status">
              {parsed.note}
            </p>
          ) : null}
          <Field label={`Alpha · ${Math.round(color.a * 100)}%`} htmlFor="color-alpha">
            <input
              id="color-alpha"
              type="range"
              min={0}
              max={100}
              value={Math.round(color.a * 100)}
              onChange={(event) => setAlpha(Number(event.target.value))}
            />
          </Field>
        </div>
      </div>

      <div className="actions" aria-label="Examples">
        <span className="field-hint">Examples:</span>
        {examples.map((example) => (
          <button key={example} type="button" className="button button--ghost button--small" onClick={() => setValue(example)}>
            {example}
          </button>
        ))}
      </div>

      <ul className={`kv kv--color${parsed.ok ? '' : ' kv--stale'}`}>
        {formats(color).map((f) => (
          <li key={f.id}>
            <span>{f.label}</span>
            <code>{f.text}</code>
            <button type="button" className="button button--ghost button--small" onClick={() => void copy(f.text, f.id)}>
              {copied === f.id ? 'Copied' : 'Copy'}
            </button>
          </li>
        ))}
      </ul>
      {!parsed.ok ? <p className="field-hint">Showing the last valid color until the input is fixed.</p> : null}
      <p className="sr-only" role="status">
        {copied ? 'Copied' : ''}
      </p>
    </section>
  )
}
