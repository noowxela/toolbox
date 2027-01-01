export type CutoutRequest = { id: string; file: File }

export type CutoutReply =
  | { type: 'ready' }
  | { type: 'started'; id: string }
  | { type: 'done'; id: string; blob: Blob; width: number; height: number }
  | { type: 'error'; id: string; message: string }
