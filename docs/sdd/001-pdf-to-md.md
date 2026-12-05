# SDD: PDF to Markdown

- **Repo:** toolbox
- **Status:** `implemented`
- **Date:** 2026-10-02
- **Related:** `docs/architecture.md`, `docs/risk.md`

## 2. Problem and non-goals

**Problem:** Turn one digital PDF into Markdown, with a copy button, using a Python converter that runs on Render. The page itself stays static so it can go on GitHub Pages.

**Non-goals:** Sign-in, pricing, language switch, URL fetch, OCR, Marker, Docling, and creating the live Render service or GitHub Pages site in this change. Existing Render services `food-picker-api` and `food-picker-catmeme-api` stay untouched.

## 3. Questions asked and answers

| Question | Answer |
| --- | --- |
| Browser JavaScript or Python? | Python on Render. The page stays static for GitHub Pages. |
| What does the first version do? | Upload a PDF, convert to Markdown, copy button. |
| Is the repo only this converter? | No. The repo is a toolbox. PDF to Markdown is the first tool. |

## 4. Rejected alternatives

| Alternative | Why not |
| --- | --- |
| pdf.js only in the browser | Weaker Markdown. Kept only if Render were unavailable. |
| Marker or Docling | Too heavy for the free instance. |
| Repo named `pdf-to-md` | More tools are coming. The repo is `toolbox`. |
| Add the route to a food-picker API | Different product. |

## 5. Verification

Enforced by `api/test_main.py` (health, convert, non-PDF, size cap, unreadable and encrypted PDFs, CORS). The "almost empty result" notice and the copy button are checked by hand in the browser.
