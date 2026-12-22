/* Bundles the framework's `ai` package for functions/api/ask.js, pointed at our copy of core. */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const here = path => fileURLToPath(new URL(path, import.meta.url));
await build({
  entryPoints: [here('../../malleabo/packages/ai/dist/server.js')], outfile: here('ai.js'), bundle: true, format: 'esm', target: 'es2023',
  plugins: [{ name: 'core', setup: b => b.onResolve({ filter: /^@malleabo\/core$/ }, () => ({ path: '../public/core.js', external: true })) }],
});
