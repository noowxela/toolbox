# Design: Toolbox type

The page is a quiet tool, not a poster. One size is allowed to be large. Everything else steps down so the eye lands on the page title, then the drop zone, then the converted text. The scale itself is enforced by `web/checks/design.test.ts`.

- Do not give the drop-zone title the same size as the page title.
- A hint is quieter than the line above it. "Drag and drop or click to select" stays at body size.
- The converted preview is the reading column. It is `1rem`, not the small chrome size.
- Raw Markdown is monospace at chrome size so it is clearly source, and still large enough to read.
- Serif is for the brand, the page title, card titles and preview headings. Labels and buttons stay sans.
- Light and dark use the same sizes. Dark swaps the paper colors for a warm dark palette. It does not introduce a second scale.
