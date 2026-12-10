'use strict';

const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const port = Number(process.env.PORT || 4173);
const prefix = '/Educontrol';
const files = new Set([
  'index.html', 'assets/app.js', 'assets/client.js', 'assets/core.js', 'assets/runtime-config.js',
  'assets/vendor.js', 'assets/styles.css', 'assets/tailwind.css'
]);
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const relative = path.startsWith(prefix + '/') ? path.slice(prefix.length + 1) : '';
  const file = relative || 'index.html';
  if (!files.has(file)) {
    response.writeHead(404);
    return response.end();
  }
  try {
    const content = await readFile(join(__dirname, '..', file));
    response.writeHead(200, { 'Content-Type': mime[file.split('.').at(-1)] + '; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(content);
  } catch {
    response.writeHead(404);
    response.end();
  }
}).listen(port, '127.0.0.1', () => console.log(`Educontrol demo: http://localhost:${port}${prefix}/`));
