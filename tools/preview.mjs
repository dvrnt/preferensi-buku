import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css',
  svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', txt: 'text/plain',
};

// Serve only the public files, including when mounted below an article subpath.
export function graphicFiles(prefix = '/') {
  return async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path.slice(prefix.length) || 'index.html';
    const type = types[file.split('.').at(-1)];
    if (path.startsWith(prefix) && type && /^(index\.html|embed\.js|(art|design|fonts|exports)\/[\w.-]+)$/.test(file)) {
      const bytes = await readFile(new URL(`../${file}`, import.meta.url)).catch(() => null);
      if (bytes) return res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(bytes);
    }
    res.writeHead(404).end();
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173);
  for (const host of ['127.0.0.1', '::1']) {
    const server = createServer(graphicFiles());
    server.on('error', error => {
      if (host === '::1' && ['EAFNOSUPPORT', 'EADDRNOTAVAIL'].includes(error.code)) return;
      throw error;
    });
    server.listen(port, host, () => {
      console.log(`http://${host === '::1' ? 'localhost' : host}:${port}/`);
    });
  }
}
