# Malleabo website

The malleabo.com landing page, docs and live demo. Plain HTML and JavaScript with no build step, hosted on Cloudflare Pages. The framework is in the separate `malleabo` repo.

## Run it

```sh
npm install
npm run dev    # http://localhost:8788
npm test
```

Without an API key the demo still answers plain requests with its in-browser model. To try the large model locally, put `ANTHROPIC_API_KEY=...` in `.dev.vars`.

## Deploy

The Pages project `malleabo` and the D1 database `malleabo-website` are in the metalcraft Cloudflare account. If your login covers several accounts, tell wrangler which one:

```sh
npx wrangler login
export CLOUDFLARE_ACCOUNT_ID=1cc021af82ab04e7369575dabe320139
npm run deploy
```

After adding a file to `migrations/`, run `npx wrangler d1 migrations apply malleabo-website --remote` before deploying.

The large model needs its key set once, followed by a deploy:

```sh
npx wrangler pages secret put ANTHROPIC_API_KEY
```

## Large-model limits

`functions/api/ask.js` runs the model on the server and keeps its counters in D1:

- `DAILY_USD` caps what the demo may spend per UTC day.
- `DAILY_PER_VISITOR` caps requests per IP address, or per /64 for IPv6.

Both are in `wrangler.jsonc`. IP addresses are stored for these counters, and older days are deleted on the next large-model request. Set a spend limit on the API key's workspace as well.

## Updating the framework copy

`public/core.js` is a copy of the framework's built core. With both repos side by side, run `npm run sync-core`.
