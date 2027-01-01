---
name: verify-toolbox
description: Launch Toolbox (noowxela/toolbox, static Vite + React tools site in web/, plus the Python PDF-to-Markdown API in api/) on an isolated port and drive it like a user in headless Chrome to prove a change works. Use after editing web/src/, web/index.html or api/, before claiming a toolbox change is done, or when asked to verify a tool page, the tool list, routing, theme or the PDF API.
---

# Verify toolbox

Toolbox is a static Vite + React + TypeScript site in `web/` with hash routes: `#/` tool list, `#/pdf-to-md`, `#/qr`, `#/image`, `#/remove-bg`, `#/json`, `#/time`, `#/diff`, `#/color`. The header nav lists `All tools`, `PDF`, `QR`, `Images`, `Cutout`, `JSON`, `Time`, `Color`, `Diff`, plus a `Dark`/`Light` theme toggle. All tools except PDF to Markdown run in the browser. PDF to Markdown posts the file to the Python API in `api/` (`VITE_API_URL`, default `http://127.0.0.1:8000`). Local preview serves the site at `/`; GitHub Pages serves it at `/toolbox/` (hash routes work under both).

All commands run from the repo root. The driver is `.cursor/skills/verify-toolbox/scripts/verify-web.cjs` (Node 22+, only `web/`'s own `npm ci`; browser commands need Chrome, override with `CHROME=/path/to/chrome`). Run it with no arguments to list commands. Settings are in `verify.config.json` next to `SKILL.md`.

```bash
V=.cursor/skills/verify-toolbox/scripts/verify-web.cjs
```

Read `features/README.md` first, then the feature file for the behaviour you are proving.

## Launch

```bash
$V launch --port 4616 --evidence /tmp/verify-toolbox-evidence
```

- Runs `npm run build` in `web/` (`tsc -b && vite build`), then `vite preview` from `web/` on `127.0.0.1:<port>` detached. Ready means `GET /` returns 200.
- Options: `--port` (default 4616), `--evidence` (default `/tmp/verify-toolbox-evidence`), `--no-build`.
- State goes to `${VERIFY_STATE:-/tmp/verify-toolbox-state.json}`. For a parallel run give each run its own `VERIFY_STATE`, port and evidence dir.
- `launch` refuses a port that already answers HTTP and a second launch while the state file's instance is alive. The README asks agents not to reuse 5173, 5180, 3000 or 4321; 4616 avoids them.
- PDF API (only for `#/pdf-to-md`): `cd api && python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements-dev.txt && uvicorn main:app --host 127.0.0.1 --port 8000`. Record its pid and stop that pid in cleanup. Without the API the PDF page loads but conversion fails with a connection error.

## Doctor

```bash
$V doctor
curl -s http://127.0.0.1:8000/health     # only when verifying PDF to Markdown
```

Read-only. Prints JSON, exits non-zero when the instance is not worth driving: server pid alive, `GET /` is 200, the port is owned by our server (`ss`), HEAD at launch vs now (preview serves the build made at launch; relaunch after code changes).

## Drive

```bash
$V browser goto                                   # opens / (tool list)
$V browser goto '#/json'                          # opens /#/json
$V browser eval "location.hash = '#/qr'"          # client-side route change
$V browser click 'nav[aria-label=Tools] a[href="#/json"]'
$V browser fill 'textarea[placeholder="Paste JSON here"]' '{"b":2,"a":1}'
$V browser eval "[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Format').click()"
$V browser upload 'input[type=file]' /path/to/file
$V browser text [SELECTOR]
$V browser aria [SELECTOR]
$V browser screenshot NAME                        # -> <evidence>/NAME.png
$V browser downloads
$V browser console
```

Stable handles: nav `nav[aria-label=Tools] a` with `aria-current=page`; theme toggle button `Dark`/`Light` (`aria-pressed`); JSON input `textarea[placeholder="Paste JSON here"]`, view toggle `[role=group][aria-label="JSON view"] button` (`Code`, `Tree`), buttons `Format`, `Minify`, `To YAML`, `To CSV`; QR content toggle `[role=group][aria-label="QR content"]`. Most tool buttons have no aria-label, so find them by visible text through `browser eval`, after listing them with `browser aria`.

## Evidence

```bash
$V evidence json-output.txt "$($V browser eval "document.querySelector('textarea').value")"
```

- Evidence goes to the `--evidence` directory (default `/tmp/verify-toolbox-evidence`), outside the run dir, so cleanup keeps it. `cleanup` copies recorded console errors there as `console-errors.jsonl`.
- Proof standard: use the real controls (type into the tool, press its buttons), capture before + after screenshots and visible text or the textarea value.
- Known noise: `/favicon.ico` 404 (no favicon in `web/`). Ignore those `log-network` entries.
- On-device tools must not make network requests; `browser console` and the repo check `web/checks/tools.test.ts` cover that.
- PDF to Markdown sends the file to the API. Use a small sample PDF you create for the run; do not upload private documents.

## Cleanup

```bash
$V cleanup
```

Stops only the Chrome and preview processes recorded by this run's `launch` (plus children), deletes the run dir under `/tmp`, removes the state file, and reports leftovers. If you started the PDF API, stop the pid you recorded. It never deletes the evidence directory and lists what remains. Never kill processes by name.

## Helpers

- `.cursor/skills/verify-toolbox/scripts/verify-web.cjs` — executable Node script, the only helper. Commands: `launch`, `doctor`, `browser <goto|eval|click|click-at|fill|select|press|text|aria|screenshot|upload|downloads|console|viewport>`, `http`, `evidence`, `cleanup`, `status`.
- `.cursor/skills/verify-toolbox/verify.config.json` — port, `cwd: "web"`, build/serve commands, ready selector.
