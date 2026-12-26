# Toolbox verification map

This directory is the maintained source for verifying the user-facing behaviour of Toolbox. Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch an isolated instance with `.cursor/skills/verify-toolbox/scripts/verify-web.cjs launch` (production build of `web/` via `vite preview`, default port 4616, URL `http://127.0.0.1:4616/`).
- Run `verify-web.cjs doctor` and require `"ok": true`.
- Fresh profile: light theme unless the system prefers dark.
- PDF to Markdown additionally needs the API on `127.0.0.1:8000` (see SKILL.md Launch).
- Never drive an instance that this verification run did not start.

## Driving conventions

- Start every recipe with `$V browser goto` or `$V browser goto '#/<tool>'`.
- Routes are hashes. Prefer nav links and placeholders listed in each file.
- `V` means `.cursor/skills/verify-toolbox/scripts/verify-web.cjs`.
- Do not remove proof artifacts during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes a screenshot with the Toolbox header visible, plus visible text or field values.
- Record the feature ID and entry point used with every artifact.
- Report an unreachable path with the attempted command and the unmet precondition. Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behaviour. It then uses exactly four H2 sections in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with verify-web`, `Gotchas`.

## Features

- [Tool list and navigation](./tool-list.md) covers the home list, header nav, hash routes and the theme toggle.
- [JSON formatter](./json-formatter.md) covers formatting, minify, tree view, YAML/CSV conversion and invalid JSON errors.
- [QR code](./qr-code.md) covers URL/text, Wi-Fi and contact codes and downloads.
- [Other on-device tools](./other-tools.md) covers image compress, timestamp, color converter and text diff.
- [PDF to Markdown](./pdf-to-markdown.md) covers uploading a PDF and getting Markdown from the API.
