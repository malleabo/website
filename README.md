# Malleabo website

The malleabo.com landing page, docs and live demo. Plain HTML and JavaScript with no build step, hosted on Cloudflare Pages. The framework is in the `malleabo` repo, and the training code for the demo's model is in the `model` repo.

## Run it

```sh
npm install
npm run dev    # http://localhost:8788
npm test
```

## Deploy

The Pages project `malleabo` is in the metalcraft Cloudflare account. If your login covers several accounts, tell wrangler which one:

```sh
npx wrangler login
export CLOUDFLARE_ACCOUNT_ID=1cc021af82ab04e7369575dabe320139
npm run deploy
```

## The demo's model

`public/reader.bin` is a model trained for this one shop, and `public/reader.js` runs it in the browser. Nothing a visitor types leaves their device. To replace it, train in the `model` repo and run its `export.py`, which also rewrites the reference answers in `test/reader.json`.

## Updating the framework copy

`public/core.js` is a copy of the framework's built core. With both repos side by side, run `npm run sync-core`.
