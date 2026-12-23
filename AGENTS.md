# Malleabo website handoff

Read this and `README.md` before changing anything. Owner: Andrew (GitHub `ethereumdegen`). Domain: malleabo.com.

`public/index.html` holds three views switched by URL hash: home, `#demo`, `#docs`.

| File | Role |
| --- | --- |
| `public/core.js`, `public/drag.js`, `public/ai.js`, `lib/ai.js` | Built from the framework. `npm run sync` refreshes them. Don't edit by hand. |
| `public/shop.js` | Sample data, catalogs, widget drawing and the demo's replies. The server imports it too, so it must load without a DOM. |
| `functions/api/ask.js` | Works out requests with Clef-flash, within daily limits |
| `public/small.bin` | The small model that answers in the visitor's browser first. Made by `small/` in the `model` repo, trained on this shop: retrain it when the widgets in `shop.js` change. |
| `public/small.js` | The worker that runs `small.bin`. It starts once the page has loaded, except on the docs, on slow connections and for visitors who save data. |
| `migrations/` | D1 schema for those limits |
| `public/ui.js` | Shared tree drawing, speech, and the call to `/api/ask` |
| `public/home.js` | The home page demo and its tour |
| `public/tour.js` | Recorded answers for the tour. Made by `npm run record`. |
| `public/before-after.js` | The before-and-after view |
| `public/wind.js` | Hero animation |

## Rules to keep

- The landing page stays visual, with no code on it. Technical material goes in Docs.
- A widget's `name` and `about` in `shop.js` are what the model goes by. Say what someone would look there for.
- Try suggested requests as a second request too, after something was just added. That is how visitors use them.

## Known gaps

- malleabo.com is registered in a different Cloudflare account (noblevida) and has to move to metalcraft before Pages can serve the bare domain. Cloudflare allows that once a domain is more than 10 days old; it was registered 2026-12-22 UTC. Until then only `www.malleabo.com` works.
- The site draws widgets in plain JavaScript, not with `@malleabo/react`.
