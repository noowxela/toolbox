# SDD: Browser tools

- **Repo:** toolbox
- **Status:** `implemented`
- **Date:** 2026-10-21
- **Related:** `docs/architecture.md`, `docs/design.md`, `docs/risk.md`, `docs/sdd/001-pdf-to-md.md`

## 2. Problem and non-goals

**Problem:** Host more than one tool without breaking PDF to Markdown. Add five tools that run entirely in the browser: QR code, image compress and convert, JSON formatter, timestamp and time zones, and text diff.

**Non-goals:** Accounts, OCR, a new PDF converter, moving the PDF tool into the browser, and creating the live Render service or GitHub Pages site.

## 3. Questions asked and answers

| Question | Answer |
| --- | --- |
| Where do the five tools run? | In the browser. No API calls. Files and text stay on the device, and the page says so. |
| How do several tools share one GitHub Pages site? | Hash routes (`#/qr`) so `/toolbox/` keeps working without a 404 fallback. PDF to Markdown stays at `#/pdf-to-md`. |

## 4. Rejected alternatives

| Alternative | Why not |
| --- | --- |
| BrowserRouter and a Pages `404.html` copy | Refresh and the base path are easy to get wrong. Hash routes work with the workflow as it is. |
| `react-router` | A handful of routes do not need another runtime dependency. |
| Send images or JSON through FastAPI | Uploads, cold start, and the 512 MB instance. The request says these tools stay on the device. |

## 5. Verification

Enforced by `web/checks/tools.test.ts` (registry, `/tools` list, no network in on-device tools) and the unit tests beside each tool's logic. Checked by hand in the browser: light and dark, narrow layout, keyboard access, WebP encoding, and copying an image.
