import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import { graphicFiles } from '../tools/preview.mjs';

const servers = [];
async function serve(handler) {
  const server = createServer(handler);
  servers.push(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

const browser = await chromium.launch();
try {
  const site = await serve(graphicFiles('/books/'));
  const host = await serve((req, res) => res.end(`<!doctype html><article style="width:320px"><script src="${site}/books/embed.js"></script></article>`));
  const page = await browser.newPage();
  await page.goto(host);
  const frame = page.frames()[1];
  await frame.evaluate(() => document.fonts.ready);
  assert.match(await page.locator('iframe').getAttribute('title'), /Buku Favorit/);
  for (const width of [320, 620, 980, 320]) {
    await page.locator('article').evaluate((el, w) => el.style.width = `${w}px`, width);
    await frame.waitForFunction(w => innerWidth === w &&
      document.querySelector('.room').naturalHeight === (w <= 576 ? 278 : 520) &&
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

  const local = await browser.newPage();
  await local.setContent(`<article><script src="${site}/books/embed.js"></script></article>`);
  await local.waitForFunction(() => document.querySelector('iframe')?.clientHeight > 400, null, { timeout: 3000 });
} finally {
  await browser.close();
  for (const server of servers) server.close();
}
