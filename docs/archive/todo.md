# Toolbox todos

The repo is a toolbox. PDF to Markdown is the first tool. Later tools get their own route and page; they do not replace this one.

## Now

- [x] Write `docs/architecture.md`, `docs/sdd/INDEX.md`, and `docs/sdd/001-pdf-to-md.md`
- [x] FastAPI `POST /tools/pdf-to-md/convert` with PyMuPDF (`pymupdf4llm`), a 15 MB cap, and CORS
- [x] `GET /health` for Render
- [x] Vite page: drop a PDF, convert, show Markdown, copy button
- [x] Say so when the Markdown is almost empty (scanned or image-only PDF)
- [x] `render.yaml` for a new free Python service in Singapore on Alex's workspace
- [x] GitHub Pages workflow for `web/`, base path `/toolbox/`, not run until asked
- [x] Verify locally: text PDF converts and copies; a non-PDF shows an error

## Later, when asked

- [ ] Create the GitHub repo and push
- [ ] Create the Render service from `render.yaml` (do not attach this to the food-picker APIs)
- [ ] Set `ALLOWED_ORIGINS` to the GitHub Pages origin
- [ ] Set `VITE_API_URL` to the Render service URL. Pushes to `main` that change `web/**` or `.github/workflows/pages.yml` deploy Pages; a manual run is still available.
- [x] Add the next tools beside PDF to Markdown: QR code, image compress and convert, JSON formatter, timestamp and time zones, and text diff. They run in the browser. See `docs/sdd/002-browser-tools.md`.
- [ ] Color converter (`#/color`). Runs in the browser: HEX, RGB, RGBA, ARGB, and HSL, with no API call and no new dependency. Eight-digit hex is ARGB and should be labeled as such. Include a color picker, example chips, a preview swatch, copy buttons, live convert, and an inline error. Reference: https://www.myfixguide.com/color-converter/. Leave HSV, CMYK, named colors, palettes, and CSS4 `rgb()` / `#rrggbbaa` for later.
  Steps, about 2.5–3.5 hours:
  1. Pure `convert.ts` and Vitest for parse, format, and invalid input (45–60 min).
  2. `ColorTool.tsx`: input, native color picker, examples, preview and five results with `useCopy`, `LocalNote`, live convert, and an inline error (45–60 min).
  3. Register the tool in `web/src/tools/registry.tsx` and add only the CSS the layout needs (15–20 min).
  4. Update `GET /tools`, the README, and the docs (15–20 min).
  5. Verify on the Mac (20–30 min): `npm test`, `npm run lint`, `npm run build`, then smoke on a free port, not 5173, 5180, 3000, or 4321 (for example `npx vite --port 4395 --strictPort`). Check the home card, `#/color`, the examples, all five formats, 8-digit ARGB (`#FF91D2FF` is light blue), a transparent preview, copy, light and dark, a narrow layout, and that the page does not call the API.
