/* Bundles the framework's `ai` package, pointed at our copy of core: its server half for functions/api/ask.js, and the half that runs in the browser. */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const here = path => fileURLToPath(new URL(path, import.meta.url));
const bundle = (from, to, core) => build({
  entryPoints: [here(`../../malleabo/packages/ai/dist/${from}.js`)], outfile: here(to), bundle: true, format: 'esm', target: 'es2023',
  plugins: [{ name: 'core', setup: b => b.onResolve({ filter: /^@malleabo\/core$/ }, () => ({ path: core, external: true })) }],
});
await bundle('server', 'ai.js', '../public/core.js');
await bundle('index', '../public/ai.js', './core.js');
