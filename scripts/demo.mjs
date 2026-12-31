import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

// The demo has a small, acyclic graph of static relative ES imports.
// Inline those modules as data URLs so the example also works via file://.
function inlineModule(url) {
  const source = readFileSync(url, 'utf8').replace(
    /\bfrom\s+['"](\.{1,2}\/[^'"]+\.js)['"]/g,
    (_, path) => `from '${inlineModule(new URL(path, url))}'`,
  );
  return 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
}

const html = read('demo/index.html')
  .replace('<link rel="stylesheet" href="./style.css">', () => `<style>${read('demo/style.css')}</style>`)
  .replace('src="./demo.js"', () => `src="${inlineModule(new URL('demo/demo.js', root))}"`);
if (html.includes('./style.css') || html.includes('./demo.js') || !html.includes('data:text/javascript;base64,')) {
  throw new Error('Could not embed the demo assets');
}

if (process.argv.includes('--standalone')) {
  const output = new URL('artifacts/hifz-core.html', root);
  mkdirSync(new URL('.', output), { recursive: true });
  writeFileSync(output, html);
  console.log(fileURLToPath(output));
} else {
  const server = createServer((request, response) => {
    if (request.url !== '/' || request.method !== 'GET') {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; script-src data:; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'",
    });
    response.end(html);
  });
  server.listen(Number(process.env.PORT ?? 4173), '127.0.0.1', () => {
    console.log(`Open http://127.0.0.1:${server.address().port}/`);
  });
}
