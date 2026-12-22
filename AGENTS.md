# Malleabo website handoff

Read this and `README.md` before changing anything. Owner: Andrew (GitHub `ethereumdegen`). Domain: malleabo.com.

`public/index.html` holds three views switched by URL hash: home, `#demo`, `#docs`.

| File | Role |
| --- | --- |
| `public/core.js` | Copy of the framework's core. `npm run sync-core` refreshes it. Don't edit by hand. |
| `public/shop.js` | Sample data, catalogs, widget drawing, and turning the model's answer into ops |
| `public/reader.js` | Runs the model: tokenizer, transformer and catalog matching, with no dependencies |
| `public/reader.bin` | The trained weights and the shop's catalog, made by `export.py` in the `model` repo |
| `public/ui.js` | Shared tree drawing |
| `public/before-after.js` | The before-and-after view |
| `public/wind.js` | Hero animation |

## Rules to keep

- The landing page stays visual, with no code on it. Technical material goes in Docs.
- `reader.js` must give the same answers as `understand` in the `model` repo. `test/reader.test.js` checks this against `test/reader.json`.
- When the model isn't sure, the demo offers one plain request to confirm. Every one of those must be understood by the model; `test/shop.test.js` checks them all.

## Known gaps

- malleabo.com is registered in a different Cloudflare account (noblevida) and has to move to metalcraft before Pages can serve the bare domain. Cloudflare allows that once a domain is more than 10 days old; it was registered 2026-12-22 UTC. Until then only `www.malleabo.com` works.
- The model's test phrasings were written by AI, not collected from real users.
- The site draws widgets in plain JavaScript, not with `@malleabo/react`.
