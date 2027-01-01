# Toolbox

Small tools on one static site. PDF to Markdown sends the file to the Python API for that request. The other tools run in the browser. Their files and text are not uploaded.

| Tool | Route | Where it runs |
| --- | --- | --- |
| PDF to Markdown | `#/pdf-to-md` | API |
| QR code | `#/qr` | Browser |
| Image compress & convert | `#/image` | Browser |
| Remove background | `#/remove-bg` | Browser |
| JSON formatter | `#/json` | Browser |
| Timestamp & time zones | `#/time` | Browser |
| Text diff | `#/diff` | Browser |
| Color converter | `#/color` | Browser |

The tool list is `#/`. Routes are hashes so GitHub Pages can host the site at `/toolbox/` without a fallback file.

## Run

```bash
cd web
npm ci
npm run dev        # http://127.0.0.1:5173/
npm test           # unit tests and repo checks in web/checks
npm run lint
npm run build      # typechecks, then builds
```

The API is only needed for PDF to Markdown and `GET /health`. `GET /tools` lists every tool.

```bash
cd api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
pytest
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

PDF to Markdown reads `VITE_API_URL`. When it is unset, the page calls `http://127.0.0.1:8000`.

## Deploy

- **GitHub Pages:** a push to `main` that changes `web/**` or `.github/workflows/pages.yml` deploys (or run it by hand). The `VITE_API_URL` repository variable must be the Render service URL. A push that only changes `api/` does not redeploy.
- **Render:** `render.yaml` describes a free Python web service in Singapore, root directory `api`.
- **CI:** `.github/workflows/ci.yml` runs lint, tests and build for `web/` and pytest for `api/` on pull requests and non-`main` branches.

## For agents

- Checks: in `web/` run `npm run lint`, `npm test` and `npm run build`; in `api/` run `pytest`. CI runs all of them. The tests in `web/checks/` enforce the tool layout, the `/tools` list, offline browser tools, the README table and the type scale. Read their failure messages instead of guessing.
- Never push or merge to `main` unless asked. A push that touches `web/**` deploys GitHub Pages.
- A new tool is a folder `web/src/tools/<dir>/` with `<Name>Tool.tsx`, its logic in a `.ts` file, and a `*.test.ts`. Add one entry to `web/src/tools/registry.tsx`, one to `GET /tools` in `api/main.py`, and one row to the table above.
- On-device tools never use the network. PDF to Markdown is the only tool that calls the API. Remove background loads its model and WebAssembly runtime from this site, like any other static file, and sends nothing. The model's source and licence are in `web/src/tools/background/model/README.md`.
- Do not attach this API to the food-picker Render services. Create the Render service only when asked.
- PyMuPDF is AGPL. Ask before any closed or commercial use.
- Rejected on purpose: react-router, BrowserRouter with a `404.html` copy, Marker, Docling, and fetching PDFs by URL.
- Older design notes, risks and decisions for humans are in `docs/archive/`. They are not instructions.
- Look: a quiet tool, not a poster, with one display size (the page title). Keep new UI on the existing type scale and CSS variables in `web/src/index.css`.
- If a dev server is already running on 5173, 5180, 3000 or 4321, use another port, for example `npx vite --port 4395 --strictPort`.
