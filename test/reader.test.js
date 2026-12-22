import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { reader } from '../public/reader.js';

const file = readFileSync(new URL('../public/reader.bin', import.meta.url));
const model = reader(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

test('the browser gives the same answers as the training code', () => {
  for (const [text, want, p] of JSON.parse(readFileSync(new URL('reader.json', import.meta.url)))) {
    const { p: got, ...answer } = model.understand(text);
    assert.deepEqual(answer, want, text);
    assert.ok(Math.abs(got - p) < .01, `${text}: ${got} and ${p}`);
  }
});

test('encoding the catalog in the browser matches the stored lines', () => {
  const made = model.lines(model.catalog.texts);
  assert.ok(made.every((v, i) => Math.abs(v - model.encoded[i]) < .001));
});
