// Validate local links and same-page anchors in index.html.
// External URLs are reported but not fetched (the build environment is offline).

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function checkLinks(html, root = process.cwd()) {
  const missing = [];
  const anchors = [];
  const external = [];
  const seen = new Set();

  const idPattern = /\bid="([^"]+)"/g;
  const ids = new Set();
  for (const match of html.matchAll(idPattern)) ids.add(match[1]);

  const attrPattern = /\b(?:href|src)="([^"]*)"/g;
  for (const match of html.matchAll(attrPattern)) {
    const raw = match[1].trim();
    if (!raw) continue;
    if (raw.startsWith('#')) {
      anchors.push(raw.slice(1));
      continue;
    }
    if (/^(?:mailto:|tel:|data:|javascript:|https?:)/i.test(raw)) {
      if (/^https?:/i.test(raw)) external.push(raw);
      continue;
    }
    if (raw.startsWith('//')) {
      external.push(`https:${raw}`);
      continue;
    }
    const clean = raw.split(/[?#]/)[0];
    if (!clean) continue;
    const target = resolve(root, clean.replace(/^\/+/, ''));
    if (!existsSync(target)) missing.push({ href: raw, target });
  }

  const missingAnchors = anchors.filter((anchor) => !ids.has(anchor));

  return {
    missing,
    missingAnchors,
    external: [...new Set(external)],
    anchorCount: anchors.length,
    idCount: ids.size
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const result = checkLinks(html, new URL('..', import.meta.url).pathname);
  console.log(`Local links checked. ${result.missing.length} missing, ${result.missingAnchors.length} missing anchors.`);
  for (const item of result.missing) console.error(`  missing file: ${item.href} -> ${item.target}`);
  for (const anchor of result.missingAnchors) console.error(`  missing anchor: #${anchor}`);
  console.log(`External links found (not fetched): ${result.external.length}`);
  if (result.missing.length || result.missingAnchors.length) process.exitCode = 1;
}
