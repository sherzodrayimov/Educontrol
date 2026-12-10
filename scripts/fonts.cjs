'use strict';

const { copyFileSync, mkdirSync } = require('node:fs');
const { dirname, join } = require('node:path');

const output = join(__dirname, '../assets/fonts');
mkdirSync(output, { recursive: true });

for (const font of ['inter', 'manrope']) {
  const source = dirname(require.resolve(`@fontsource-variable/${font}/package.json`));
  copyFileSync(join(source, 'LICENSE'), join(output, `${font}-OFL.txt`));
  for (const subset of ['latin', 'latin-ext']) {
    copyFileSync(join(source, 'files', `${font}-${subset}-wght-normal.woff2`), join(output, `${font}-${subset}.woff2`));
  }
}
