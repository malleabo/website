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

`functions/api/ask.js` answers with Clef-flash on Workers AI, through the account's own binding, so there is no key. Calls are counted in D1 to stay inside the free daily allowance: `DAILY_CALLS` and `DAILY_PER_VISITOR` in `wrangler.jsonc`. IP addresses are stored for a day for this. Answers are cached for a day, so repeating a request costs nothing.

`npm run dev` uses the real model, and so the same allowance.

## The tour

The home page opens with a few requests that play by themselves. They are recordings of the model's real answers. If you change the catalog, the questions or the tour, record it again while `npm run dev` runs: `npm run record`.

## Updating the framework copy

`public/core.js` and `lib/ai.js` are built from the framework. With both repos side by side, run `npm run sync`.
