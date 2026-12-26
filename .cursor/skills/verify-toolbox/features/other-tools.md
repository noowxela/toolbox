# Other on-device tools

Image compress & convert (`#/image`), Timestamp & time zones (`#/time`), Color converter (`#/color`) and Text diff (`#/diff`) all run in the browser and keep files and text on the device.

## Sub-features

- `image-convert` compresses or converts JPG, PNG and WebP, optionally resizing, and downloads results.
- `time-convert` converts Unix time, ISO 8601 and time zones including Kuala Lumpur.
- `color-convert` converts HEX, RGB, RGBA, ARGB and HSL with a picker and preview.
- `diff-compare` shows side-by-side or inline diffs down to word or character.

## How to get to it (user POV)

- Choose `Images`, `Time`, `Color` or `Diff` in the header, the matching card, or open the hash route.

## Driving it with verify-web

Preconditions:

- The instance is healthy.

- **Open each tool.** Run `$V browser goto '#/time'` (or `#/color`, `#/diff`, `#/image`) and check the `h1`.
- **Time.** Enter a Unix timestamp and read the converted dates, including the Kuala Lumpur time.
- **Color.** Enter a HEX value and read the RGB/HSL outputs.
- **Diff.** Enter two texts and read the highlighted differences.
- **Image.** Run `$V browser upload 'input[type=file]' <image>`, convert, and check `$V browser downloads`.
- **Proof.** Screenshots and output text for each tool.

## Gotchas

- Unit tests for each tool's pure logic live next to it (`web/src/tools/<tool>/*.test.ts`); the browser pass proves the UI wiring.
- Image conversion depends on browser canvas encoders.
