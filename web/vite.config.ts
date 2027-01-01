import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || '/',
  // Only a worker imports this, so the dev server would find it late and reload the page mid-use.
  optimizeDeps: { include: ['onnxruntime-web/wasm'] },
})
