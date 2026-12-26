# JSON formatter

The JSON formatter formats, minifies and checks JSON, shows it as code or a tree, sorts keys, converts to and from YAML and CSV, and reports the line and column of invalid JSON.

## Sub-features

- `json-format` pretty-prints JSON with the chosen indent.
- `json-minify` compacts JSON.
- `json-invalid` shows an error with line and column for invalid JSON.
- `json-tree` switches to the tree view.
- `json-sort` sorts object keys.
- `json-convert` converts to YAML or CSV and back.
- `json-copy-download` copies or downloads the result.

## How to get to it (user POV)

- Choose `JSON` in the header, the `JSON formatter` card, or open `#/json`.

## Driving it with verify-web

Preconditions:

- The instance is healthy.

- **Open.** Run `$V browser goto '#/json'`. `h1` is `JSON formatter`.
- **Format.** Run `$V browser fill 'textarea[placeholder="Paste JSON here"]' '{"b":2,"a":[1,2,{"c":true}]}'`, then `$V browser eval "[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Format').click()"`. The textarea shows indented JSON and the status reads `Valid JSON`. Run `$V browser eval "document.querySelector('textarea').value"` and `$V browser screenshot json-02-formatted`.
- **Invalid.** Run `$V browser fill 'textarea[placeholder="Paste JSON here"]' '{"a": }'` and press `Format`. The status reads `Line 1, column 1: Unexpected token '}' …` (message text can vary by engine). Run `$V browser screenshot json-03-invalid`.
- **Tree.** Press `Tree` in `[role=group][aria-label="JSON view"]`; it becomes `aria-pressed=true` and a tree is shown.
- **YAML.** With valid JSON, press `To YAML`; the output is YAML.

## Gotchas

- `fill` replaces the textarea content.
- The formatted result replaces the input in the same textarea (code view).
- Buttons are identified by visible text; list them with `browser aria` first.
