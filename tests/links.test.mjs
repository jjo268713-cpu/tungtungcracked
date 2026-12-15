import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { checkLinks } from '../scripts/check-links.mjs';

test('all local links and same-page anchors resolve', async () => {
  const html = await readFile(resolve(import.meta.dirname, '..', 'index.html'), 'utf8');
  const result = checkLinks(html, resolve(import.meta.dirname, '..'));
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.missingAnchors, []);
  assert.ok(result.external.length > 0);
});
