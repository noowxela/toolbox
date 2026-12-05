# Risks

## Conversion quality

- PyMuPDF reads selectable text. A scanned page comes back thin or empty. This version has no OCR.
- Multi-column pages and complex tables can still come out in a rough order. Marker and Docling handle that better, and they do not fit a free Render instance (model weights, 2 GB or more, slow cold start).

## Render free instance

- The service sleeps when idle. The first convert after a quiet period can take about a minute.
- Memory is 512 MB. A very large or image-heavy PDF can fail even under the upload cap.

## Privacy

- The PDF is uploaded to the API. The handler reads it in memory and does not write it to disk. It is not kept after the response.

## GitHub Pages

- Pages only serves the static page. If `VITE_API_URL` is missing at build time, the published page cannot reach the converter. The Pages workflow fails in that case.
- The API must allow the Pages origin in `ALLOWED_ORIGINS`, or the browser will block the upload.
- URL fetch stays out. Most public PDF URLs fail in the browser because of CORS, and a static host cannot proxy them.

## Browser tools

- A QR code with a center logo can still fail to scan when the logo is very large or the colors are too close.
- Image conversion redraws the file on a canvas, which drops metadata. Very large images can exhaust the tab. Animated GIFs become one frame. WebP encoding depends on the browser.
- Comparing two huge, unrelated texts can be too expensive. The diff stops past a large edit distance and says so.
- The color converter reads an 8-digit hex as ARGB, not CSS `#RRGGBBAA`, and refuses a 4-digit hex as ambiguous. HSV, CMYK, color names and CSS4 space syntax are not read yet.

## License

- PyMuPDF is AGPL (with a commercial license option). This personal toolbox is fine. Selling the converter, or combining it into a closed product, needs a license check first.
