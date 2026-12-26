# QR code

The QR tool builds a QR code on the device from a URL or text, Wi-Fi credentials, or a contact, and lets the user download it.

## Sub-features

- `qr-url` encodes a URL or text.
- `qr-wifi` encodes Wi-Fi SSID, password and security.
- `qr-contact` encodes a contact card.
- `qr-download` downloads the code as an image.
- `qr-empty` shows no code or a hint when input is empty.

## How to get to it (user POV)

- Choose `QR` in the header, the `QR code` card, or open `#/qr`.

## Driving it with verify-web

Preconditions:

- The instance is healthy.

- **URL.** Run `$V browser goto '#/qr'`, type a URL into the URL/text field, and check that a QR image/canvas/svg appears.
- **Wi-Fi.** Choose `Wi-Fi` in `[role=group][aria-label="QR content"]`, fill `#qr-ssid`.
- **Download.** Press the download button and run `$V browser downloads`.
- **Proof.** Screenshots before and after, plus the downloaded file.

## Gotchas

- Downloads land in the run dir, which cleanup deletes; copy them to the evidence dir first.
- Field ids: `#qr-ssid`, `#qr-first`, `#qr-last`, `#qr-org`, `#qr-title`, `#qr-phone`, `#qr-email`, `#qr-site`.
