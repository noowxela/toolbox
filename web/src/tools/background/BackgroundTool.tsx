import { useEffect, useRef, useState, type DragEvent } from 'react'
import { Field } from '../../components/Field.tsx'
import { LocalNote } from '../../components/LocalNote.tsx'
import { downloadBlob } from '../../download.ts'
import { zipFiles } from '../image/compress.ts'
import { formatBytes } from '../image/resize.ts'
import { cutoutName } from './cutout.ts'
import type { CutoutReply, CutoutRequest } from './messages.ts'
import { paintBackground } from './paint.ts'

type Backdrop = 'transparent' | 'white' | 'color'

type State =
  | { status: 'waiting' | 'working' }
  | { status: 'error'; message: string }
  | { status: 'done'; blob: Blob; width: number; height: number }

type Item = { id: string; file: File; state: State }

const backdrops: { id: Backdrop; label: string }[] = [
  { id: 'transparent', label: 'Transparent' },
  { id: 'white', label: 'White' },
  { id: 'color', label: 'Color' },
]

export default function BackgroundTool() {
  const [items, setItems] = useState<Item[]>([])
  const [modelReady, setModelReady] = useState(false)
  const [backdrop, setBackdrop] = useState<Backdrop>('transparent')
  const [color, setColor] = useState('#9fc5e8')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const workerRef = useRef<Worker | null>(null)

  useEffect(
    () => () => {
      workerRef.current?.terminate()
      workerRef.current = null
    },
    [],
  )

  const fill = backdrop === 'transparent' ? null : backdrop === 'white' ? '#ffffff' : color
  const done = items.flatMap((item) => (item.state.status === 'done' ? [{ name: item.file.name, blob: item.state.blob }] : []))

  function setState(id: string, state: State) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, state } : item)))
  }

  function stopWorker() {
    workerRef.current?.terminate()
    workerRef.current = null
    setModelReady(false)
  }

  function getWorker() {
    if (workerRef.current) return workerRef.current
    const worker = new Worker(new URL('./cutout.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<CutoutReply>) => {
      if (data.type === 'ready') setModelReady(true)
      else if (data.type === 'started') setState(data.id, { status: 'working' })
      else if (data.type === 'error') setState(data.id, { status: 'error', message: data.message })
      else setState(data.id, { status: 'done', blob: data.blob, width: data.width, height: data.height })
    }
    // Reached when the worker itself cannot start or runs out of memory.
    worker.onerror = () => {
      stopWorker()
      setItems((current) =>
        current.map((item) =>
          item.state.status === 'waiting' || item.state.status === 'working'
            ? { ...item, state: { status: 'error', message: 'The model stopped. Try again, or use a newer browser.' } }
            : item,
        ),
      )
    }
    workerRef.current = worker
    return worker
  }

  function send(id: string, file: File) {
    getWorker().postMessage({ id, file } satisfies CutoutRequest)
  }

  function addFiles(list: FileList | File[]) {
    const next = Array.from(list).filter(
      (file) => file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name),
    )
    if (next.length === 0) {
      setError('Choose image files: JPG, PNG, WebP, GIF, or BMP.')
      return
    }
    setError('')
    const added = next.map((file): Item => ({ id: crypto.randomUUID(), file, state: { status: 'waiting' } }))
    setItems((current) => [...current, ...added])
    for (const item of added) send(item.id, item.file)
  }

  function retry(item: Item) {
    setState(item.id, { status: 'waiting' })
    send(item.id, item.file)
  }

  function clear() {
    // Ends queued work too. A model that is already loaded with nothing queued is kept.
    if (items.some((item) => item.state.status === 'waiting' || item.state.status === 'working')) stopWorker()
    setItems([])
  }

  async function save(files: { name: string; blob: Blob }[], zip: boolean) {
    try {
      const ready = await Promise.all(
        files.map(async ({ name, blob }) => ({
          name: cutoutName(name),
          blob: fill ? await paintBackground(blob, fill) : blob,
        })),
      )
      setError('')
      if (!zip) {
        for (const file of ready) downloadBlob(file.blob, file.name)
        return
      }
      const packed = await Promise.all(
        ready.map(async (file) => ({ name: file.name, data: new Uint8Array(await file.blob.arrayBuffer()) })),
      )
      downloadBlob(zipFiles(packed), 'cutouts.zip')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save that image.')
    }
  }

  function onDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setDragging(true)
  }

  function onDragLeave(event: DragEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setDragging(false)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    if (event.dataTransfer.files.length > 0) addFiles(event.dataTransfer.files)
  }

  return (
    <div className={items.length > 0 ? 'tool-layout' : 'tool-layout tool-layout--solo'}>
      <section className="card">
        <h1>Remove background</h1>
        <p className="lede">
          Cut out the main subject of a photo and save it as a PNG. Works best when one person, animal, or object
          stands out.
        </p>
        <LocalNote />
        <div
          className={dragging ? 'drop drop--over' : 'drop'}
          onDragEnter={onDragOver}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          <p className="drop-title">Drop photos</p>
          <p className="drop-hint">Drag and drop or choose files. You can add more than one.</p>
          <label className="select">
            Choose photos
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp"
              multiple
              onChange={(event) => {
                if (event.target.files) addFiles(event.target.files)
                event.target.value = ''
              }}
            />
          </label>
        </div>
        {error ? <p className="error">{error}</p> : null}
        <fieldset className="fieldset">
          <legend>New background</legend>
          <div className="view-toggle" role="group" aria-label="New background">
            {backdrops.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={backdrop === option.id}
                onClick={() => setBackdrop(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
          {backdrop === 'color' ? (
            <Field label="Background color" htmlFor="background-color">
              <input
                id="background-color"
                type="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />
            </Field>
          ) : null}
        </fieldset>
        <div className="actions">
          <button type="button" className="button" disabled={done.length === 0} onClick={() => void save(done, true)}>
            Download zip
          </button>
          {items.length > 0 ? (
            <button type="button" className="button button--ghost" onClick={clear}>
              Clear
            </button>
          ) : null}
        </div>
        <p className="field-hint cutout-credit">
          The first photo downloads the model from this site, about 60 MB. Model:{' '}
          <a href="https://github.com/xuebinqin/DIS" target="_blank" rel="noreferrer">
            IS-Net
          </a>
          , Apache 2.0.
        </p>
      </section>
      {items.length > 0 ? (
        <section className="card">
          <h2 className="section-title">Photos</h2>
          <ul className="file-list">
            {items.map((item) => (
              <CutoutRow
                key={item.id}
                item={item}
                fill={fill}
                modelReady={modelReady}
                onRetry={() => retry(item)}
                onDownload={(blob) => void save([{ name: item.file.name, blob }], false)}
                onRemove={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function Preview({ blob, fill, alt }: { blob: Blob; fill: string | null; alt: string }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const image = ref.current
    if (!image) return
    const url = URL.createObjectURL(blob)
    image.src = url
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return <img ref={ref} className="cutout-preview" style={fill ? { background: fill } : undefined} alt={alt} />
}

function CutoutRow({
  item,
  fill,
  modelReady,
  onRetry,
  onDownload,
  onRemove,
}: {
  item: Item
  fill: string | null
  modelReady: boolean
  onRetry: () => void
  onDownload: (blob: Blob) => void
  onRemove: () => void
}) {
  const [original, setOriginal] = useState(false)
  const { file, state } = item
  const result = state.status === 'done' ? state : undefined
  return (
    <li className="file-row file-row--cutout">
      <Preview
        blob={result && !original ? result.blob : file}
        fill={fill}
        alt={result && !original ? `${file.name} without its background` : `${file.name}, original`}
      />
      <div>
        <p className="result-name">{file.name}</p>
        <div aria-live="polite">
          {state.status === 'waiting' ? <p className="field-hint">Waiting…</p> : null}
          {state.status === 'working' ? (
            <p className="field-hint">
              {modelReady ? 'Removing the background…' : 'Loading the model. This takes longer the first time…'}
            </p>
          ) : null}
          {state.status === 'error' ? <p className="error">{state.message}</p> : null}
          {result ? (
            <p className="file-meta">
              {result.width}×{result.height} · {formatBytes(result.blob.size)}
            </p>
          ) : null}
        </div>
        <div className="actions">
          {result ? (
            <>
              <button type="button" className="button button--small" onClick={() => onDownload(result.blob)}>
                Download
              </button>
              <button
                type="button"
                className="button button--ghost button--small"
                onClick={() => setOriginal(!original)}
              >
                {original ? 'Show cutout' : 'Show original'}
              </button>
            </>
          ) : null}
          {state.status === 'error' ? (
            <button type="button" className="button button--ghost button--small" onClick={onRetry}>
              Try again
            </button>
          ) : null}
          <button type="button" className="button button--ghost button--small" onClick={onRemove}>
            Remove
          </button>
        </div>
      </div>
    </li>
  )
}
