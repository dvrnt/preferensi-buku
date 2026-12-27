import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const servers = [];
async function serve(handler) {
  const server = createServer(handler);
  servers.push(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

const browser = await chromium.launch();
try {
  const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
  const site = await serve(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path.startsWith('/books/')) {
      const file = await readFile(new URL('..' + path.slice(6), import.meta.url)).catch(() => null);
      if (file) return res.writeHead(200, { 'Content-Type': types[path.split('.').pop()] }).end(file);
    }
    res.writeHead(404).end();
  });
  const host = await serve((req, res) => res.end(`<!doctype html><article style="width:320px"><script src="${site}/books/embed.js"></script></article>`));
  const page = await browser.newPage();
  await page.goto(host);
  const frame = page.frames()[1];
  await frame.evaluate(() => document.fonts.ready);
  assert.match(await page.locator('iframe').getAttribute('title'), /Buku Favorit/);
  for (const width of [320, 620, 980, 320]) {
    await page.locator('article').evaluate((el, w) => el.style.width = `${w}px`, width);
    await frame.waitForFunction(w => innerWidth === w &&
      innerHeight === Math.ceil(document.querySelector('.page').getBoundingClientRect().height) &&
      document.documentElement.scrollHeight === innerHeight && document.documentElement.scrollWidth === w,
    width, { timeout: 3000 });
    const box = await page.locator('iframe').boundingBox();
    assert.equal(box.width, width);
    console.log(`${width} x ${box.height}`);
  }
  await page.evaluate(origin => {
    const iframe = document.querySelector('iframe');
    const before = iframe.style.height;
    for (const [source, from] of [[window, origin], [iframe.contentWindow, location.origin]]) {
      dispatchEvent(new MessageEvent('message', { source, origin: from, data: { bukuHeight: 1 } }));
      if (iframe.style.height !== before) throw Error('Accepted forged height');
    }
  }, site);
  await page.goto(`${site}/books/index.html`);
  assert.equal(await page.locator('iframe').count(), 0);
  assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).overflowY), 'visible');
  assert.ok(await page.locator('.page').isVisible());
} finally {
  await browser.close();
  for (const server of servers) server.close();
}
