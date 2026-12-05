# Architecture

- **Repo:** toolbox
- **Status:** `implemented`
- **Date:** 2026-10-21

Toolbox is a small multi-tool site. Each tool is one page in `web/`, loaded as its own chunk when its route opens. PDF to Markdown is the only tool that calls `api/` (FastAPI on Render, root directory `api`). The other tools run in the browser and do not upload files.

The tool list is `web/src/tools/registry.tsx`. The API's list is `GET /tools`. `web/checks/tools.test.ts` keeps them in sync.

- Routes are hashes (`#/qr`). GitHub Pages can serve the built `index.html` at `/toolbox/` without a fallback for unknown paths.
- `VITE_BASE` is `/toolbox/` in the Pages workflow and `/` locally. Only the PDF page reads `VITE_API_URL`.
