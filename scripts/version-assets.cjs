'use strict';

const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const page = join(root, 'index.html');
const html = readFileSync(page, 'utf8');
const assets = /\b(src|href)="(\.\/assets\/[a-zA-Z0-9/_.-]+\.(?:js|css))(?:\?v=[a-f0-9]+)?"/g;
const updated = html.replace(assets, (_attribute, kind, file) => {
  const content = readFileSync(join(root, file));
  const version = createHash('sha256').update(content).digest('hex').slice(0, 12);
  return `${kind}="${file}?v=${version}"`;
});

if (html !== updated) writeFileSync(page, updated);
