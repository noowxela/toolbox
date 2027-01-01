import * as ort from 'onnxruntime-web/wasm'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { fitPixels, MODEL_SIZE, toMaskPixels, toModelInput } from './cutout.ts'
import type { CutoutReply, CutoutRequest } from './messages.ts'
import modelUrl from './model/isnet-general-use.int8.onnx?url'

// Both files ship with this site. Photos only ever reach this worker.
ort.env.wasm.wasmPaths = { wasm: wasmUrl }
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency) : 1

const reply = (message: CutoutReply) => self.postMessage(message)

let session: Promise<ort.InferenceSession> | null = null

function loadModel() {
  session ??= ort.InferenceSession.create(modelUrl, { executionProviders: ['wasm'] }).catch((reason: unknown) => {
    session = null
    console.error(reason)
    throw new Error('Could not load the model. Check your connection and try again.')
  })
  return session
}

function makeCanvas(width: number, height: number) {
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not prepare a canvas.')
  context.imageSmoothingQuality = 'high'
  return { canvas, context }
}

async function cutOut(file: File) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('Could not read that image.')
  })
  try {
    const model = await loadModel()
    reply({ type: 'ready' })

    const small = makeCanvas(MODEL_SIZE, MODEL_SIZE)
    small.context.drawImage(bitmap, 0, 0, MODEL_SIZE, MODEL_SIZE)
    const input = toModelInput(small.context.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE).data)
    const tensor = new ort.Tensor('float32', input, [1, 3, MODEL_SIZE, MODEL_SIZE])
    const outputs = await model.run({ [model.inputNames[0]]: tensor })
    const mask = toMaskPixels(outputs[model.outputNames[0]].data as Float32Array)
    if (!mask) throw new Error('No clear subject found in that image.')
    small.context.putImageData(new ImageData(mask, MODEL_SIZE, MODEL_SIZE), 0, 0)

    const size = fitPixels(bitmap.width, bitmap.height)
    const full = makeCanvas(size.width, size.height)
    full.context.drawImage(bitmap, 0, 0, size.width, size.height)
    full.context.globalCompositeOperation = 'destination-in'
    full.context.drawImage(small.canvas, 0, 0, size.width, size.height)
    return { blob: await full.canvas.convertToBlob({ type: 'image/png' }), ...size }
  } finally {
    bitmap.close()
  }
}

let queue = Promise.resolve()

self.onmessage = ({ data: { id, file } }: MessageEvent<CutoutRequest>) => {
  queue = queue.then(async () => {
    reply({ type: 'started', id })
    try {
      reply({ type: 'done', id, ...(await cutOut(file)) })
    } catch (reason) {
      reply({ type: 'error', id, message: reason instanceof Error ? reason.message : 'Could not cut out that image.' })
    }
  })
}
