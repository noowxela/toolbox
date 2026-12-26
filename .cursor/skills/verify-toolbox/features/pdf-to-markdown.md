# PDF to Markdown

PDF to Markdown sends a digital PDF to the Python API and shows the Markdown result, which can be copied or downloaded. It is the only tool that uses the network.

## Sub-features

- `pdf-upload` picks a PDF file.
- `pdf-convert` sends it to the API and shows Markdown.
- `pdf-error` shows an error for a non-PDF, an oversized file, or an unreachable API.
- `pdf-download` copies or downloads the Markdown.

## How to get to it (user POV)

- Choose `PDF` in the header, the `PDF to Markdown` card, or open `#/pdf-to-md`.

## Driving it with verify-web

Preconditions:

- The instance is healthy.
- The API runs on `127.0.0.1:8000` (`curl -s http://127.0.0.1:8000/health`). Without it, only the error path can be proved.

- **Upload.** Run `$V browser goto '#/pdf-to-md'` then `$V browser upload 'input[type=file]' /tmp/sample.pdf`.
- **Convert.** Start conversion if it does not start automatically. Markdown appears.
- **API down.** Stop the API and repeat; an error message appears.
- **Proof.** Screenshots and the Markdown text.

## Gotchas

- The API URL comes from `VITE_API_URL` at build time; a preview built without it calls `http://127.0.0.1:8000`.
- Scanned PDFs without a text layer produce little or no Markdown.
