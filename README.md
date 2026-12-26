# Malleabo website

The [malleabo.com](https://www.malleabo.com/) landing page, docs and live demo. Plain HTML and JavaScript with no build step, hosted on Cloudflare Pages. See the [framework](https://github.com/malleabo/malleabo) and [model training code](https://github.com/malleabo/model).

## Run it

```sh
npm install
npm run dev    # http://localhost:8788
npm test
```

## Deploy

To deploy your own copy, create a Cloudflare Pages project and a D1 database and update the project and binding configuration in `wrangler.jsonc`. If your login covers several accounts, set `CLOUDFLARE_ACCOUNT_ID` to the account that owns your project.

```sh
npx wrangler login
npm run deploy
```

## The demo's model

`functions/api/ask.js` answers with Clef-flash on Workers AI, through the account's own binding, so there is no key. Calls are counted in D1 to cap what the demo can cost in a day: `DAILY_CALLS` and `DAILY_PER_VISITOR` in `wrangler.jsonc`. IP addresses are stored for a day for this. Answers are cached for a day, so repeating a request costs nothing.

`npm run dev` uses the real model, and so the same allowance.

`public/small.bin` is derived from [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) (Apache 2.0). Malleabo fine-tuned it for the demo shop, then quantized and repacked its weights. See [LICENSE-APACHE](LICENSE-APACHE).

The older `public/reader.bin` in the `embedded-model` tag derives from [BGE-small](https://huggingface.co/BAAI/bge-small-en-v1.5) ([FlagEmbedding MIT notice](LICENSE-BGE)).

## The tour

The home page opens with a few requests that play by themselves. They are recordings of the model's real answers. If you change the catalog, the questions or the tour, record it again while `npm run dev` runs: `npm run record`.

## Updating the framework copy

`public/core.js` and `lib/ai.js` are built from the framework. With both repos side by side, run `npm run sync`.
