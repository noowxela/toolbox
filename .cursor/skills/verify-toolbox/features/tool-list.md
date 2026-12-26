# Tool list and navigation

The home page lists every tool as a card with a short description and where it runs. The header nav jumps between tools, and routes are hashes so links can be shared.

## Sub-features

- `nav-home` shows the 7 tool cards at `#/`.
- `nav-card` opens a tool from its card.
- `nav-header` opens a tool from the header nav and marks it `aria-current=page`.
- `nav-deeplink` opens a tool directly from a hash URL.
- `nav-theme` toggles Dark / Light.
- `nav-unknown` handles an unknown hash without crashing.

## How to get to it (user POV)

- Open the site.
- Choose `All tools` or a tool in the header.
- Open a shared link such as `…/#/json`.

## Driving it with verify-web

Preconditions:

- The instance is healthy.

- **Home.** Run `$V browser goto` and `$V browser screenshot json-01-home`. `h1` is `Tools` and 7 cards are listed (`$V browser aria`).
- **Card.** Click the `JSON formatter` card (`$V browser eval "[...document.querySelectorAll('a')].find(a=>a.innerText.includes('JSON formatter')).click()"`). Hash becomes `#/json`, `h1` is `JSON formatter`.
- **Header.** Run `$V browser click 'nav[aria-label=Tools] a[href="#/qr"]'`. Hash `#/qr`, QR link is current.
- **Deep link.** Run `$V browser goto '#/color'`. `h1` is `Color converter`.
- **Theme.** Click the `Dark` button. It becomes `Light` / pressed, and the page uses dark colours.

## Gotchas

- `goto '#/json'` loads the page fresh; `location.hash =` keeps the app state.
- Unknown hashes may fall back to the tool list; check the `h1`.
