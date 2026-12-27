import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const file = name => new URL(`../${name}`, import.meta.url);
const authors = [
  ['Tere Liye', '6,59%'], ['J.K. Rowling', '3,3%'], ['Agatha Christie', '2,2%'],
  ['Andreas Kurniawan', '2,2%'], ['Franz Kafka', '2,2%'], ['Keigo Higashino', '2,2%'],
  ['Leila S Chudori', '2,2%'], ['Rick Riordan', '2,2%'],
];
const statistic = (27 / 32 * 100).toFixed(2).replace('.', ',') + '%';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ colorScheme: 'light', javaScriptEnabled: false });
  await page.goto(file('index.html').href);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.readers .fans > use').count(), 27);
  assert.equal(await page.locator('.readers .others > use').count(), 5);
  assert.deepEqual(await page.locator('.key button span').allInnerTexts(),
    ['Penyuka fiksi', '27 orang', 'Responden lainnya', '5 orang']);
  assert.equal(await page.locator('.percentage').innerText(), statistic);
  assert.equal((await page.locator('.finding p').innerText()).replace(/\s+/g, ' '), '27 dari 32 responden menyukai buku fiksi.');
  assert.equal(await page.locator('time').getAttribute('datetime'), '2026-12-15');
  assert.match(await page.locator('footer').innerText(), /tidak mewakili populasi/);
  assert.deepEqual(await page.getByRole('row').evaluateAll(rows => rows.map(row =>
    [...row.cells].map(cell => cell.innerText))), authors);
  assert.ok(await page.evaluate(() => [...document.images].every(i => i.naturalWidth > 0)));
  assert.deepEqual(await page.evaluate(() => [...document.fonts].map(f => f.status)), ['loaded', 'loaded', 'loaded']);

  const widths = [280, 304, 305, 320, 360, 375, 377, 384, 390, 412, 430, 511, 512, 576, 577, 620, 736, 737, 768, 992, 1440];
  const phoneHeights = { 280: 568, 320: 568, 360: 640, 375: 667, 390: 844, 412: 915, 430: 932 };
  for (const width of widths) {
    const height = phoneHeights[width] ?? 800;
    await page.setViewportSize({ width, height });
    await page.locator('.room').evaluate(image => image.decode());
    const geometry = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const rows = [...document.querySelectorAll('tr')].map(row => {
        const bar = row.querySelector('.bar').getBoundingClientRect();
        const label = row.querySelector('b').getBoundingClientRect();
        return { x: bar.x, length: bar.width, fits: label.left > bar.right &&
          label.right <= box('table').right && label.top < bar.bottom && label.bottom > bar.top };
      });
      const room = box('.room'), readers = box('.readers');
      const marks = [...document.querySelectorAll('.readers > g > use')];
      const positions = marks.map(mark => {
        const point = new DOMPoint(mark.x.baseVal.value, mark.y.baseVal.value)
          .matrixTransform(mark.getScreenCTM());
        return point.x + ',' + point.y;
      });
      const bounds = marks.map(mark => mark.getBoundingClientRect());
      const range = document.createRange();
      const text = selector => {
        range.selectNodeContents(document.querySelector(selector));
        return range.getBoundingClientRect();
      };
      const number = text('.percentage'), caption = text('.finding p');
      const keys = [...document.querySelectorAll('.key button')].map(button => button.getBoundingClientRect());
      const centered = [number, caption].every(rect => rect.width > 0 &&
        Math.abs(rect.left + rect.right - room.left - room.right) <= 2);
      // Range boxes include whitespace above the digits. Measure glyph ink
      // for each styled run against the rendered SVG instance bounds.
      const ctx = document.createElement('canvas').getContext('2d');
      const runs = document.createTreeWalker(document.querySelector('.finding'), NodeFilter.SHOW_TEXT);
      let clear = true;
      while (runs.nextNode()) {
        const run = runs.currentNode;
        if (!run.data.trim()) continue;
        range.selectNodeContents(run);
        const style = getComputedStyle(run.parentElement);
        ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
        const metrics = ctx.measureText(run.data);
        for (const rect of range.getClientRects()) {
          const baseline = rect.top + metrics.fontBoundingBoxAscent;
          if (bounds.some(mark => rect.left < mark.right && rect.right > mark.left &&
            baseline - metrics.actualBoundingBoxAscent < mark.bottom &&
            baseline + metrics.actualBoundingBoxDescent > mark.top)) clear = false;
        }
      }
      return { width: document.documentElement.scrollWidth, rows, clear,
        aligned: ['left', 'right', 'top', 'bottom'].every(edge => Math.abs(room[edge] - readers[edge]) < 1),
        count: bounds.length, unique: new Set(positions).size,
        visible: bounds.every(mark => mark.width > 0 && mark.height > 0 && mark.left >= room.left &&
          mark.right <= room.right && mark.top >= room.top && mark.bottom <= room.bottom),
        separate: box('.finding').bottom <= room.top && number.right < caption.left,
        compact: room.height <= room.width * .36 &&
          bounds.filter(mark => mark.y + mark.height / 2 < room.y + room.height / 2).length === 16,
        touchKeys: keys[0].right < keys[1].left && keys.every(key => key.height >= 44),
        chartBottom: box('table').bottom,
        centered: centered && number.top < room.top + room.height / 2 &&
          caption.bottom > room.top + room.height / 2 &&
          Math.abs(number.top + caption.bottom - room.top - room.bottom) < room.height * 0.1 };
    });
    assert.equal(geometry.width, width);
    assert.equal(geometry.count, 32, `${width}px: reader count`);
    assert.equal(geometry.unique, 32, `${width}px: unique positions`);
    for (const check of ['aligned', 'visible', 'clear']) {
      assert.ok(geometry[check], `${width}px: library ${check}`);
    }
    if (width <= 576) {
      assert.ok(geometry.separate, `${width}px: number and caption must sit above the library`);
      assert.ok(geometry.compact, `${width}px: two compact benches of 16 readers`);
      assert.ok(geometry.touchKeys, `${width}px: keep both touch targets on one line`);
      assert.ok(geometry.chartBottom <= height, `${width}×${height}: last author ends at ${geometry.chartBottom}px`);
    } else {
      assert.ok(geometry.centered, `${width}px: finding centered in the library`);
    }
    if (width === 390) {
      const article = await page.locator('.page').boundingBox();
      const image = await readFile(file('exports/buku-favorit-ponsel.png'));
      assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)],
        [width * 3, Math.ceil(article.height) * 3], 'mobile PNG includes the full article at 3×');
    }
    const [first] = geometry.rows;
    geometry.rows.forEach((row, i) => {
      const value = parseFloat(authors[i][1].replace(',', '.'));
      assert.equal(row.x, first.x);
      assert.ok(row.fits && row.length > 0, `${width}px: ${authors[i][0]} must fit`);
      assert.ok(Math.abs(row.length - first.length * value / 6.59) < 0.05);
    });
  }
  console.log(`Verified survey, offline fonts, reader layouts and chart fit at ${widths.length} widths.`);

  const live = await browser.newPage({ javaScriptEnabled: true, hasTouch: true, reducedMotion: 'reduce' });
  await live.goto(file('index.html').href);
  const fans = live.getByRole('button', { name: /Penyuka fiksi/ });
  const others = live.getByRole('button', { name: /Responden lainnya/ });
  async function checkLegend(highlight, pressed = highlight) {
    const opacity = group => live.locator(`.readers .${group}`).evaluate(g => Number(getComputedStyle(g).opacity));
    assert.equal(await opacity('fans') < 1, highlight === 'others');
    assert.equal(await opacity('others') < 1, highlight === 'fans');
    assert.equal(await fans.getAttribute('aria-pressed'), String(pressed === 'fans'));
    assert.equal(await others.getAttribute('aria-pressed'), String(pressed === 'others'));
  }
  await fans.hover();
  await checkLegend('fans', '');
  await live.mouse.move(0, 0);
  await checkLegend('');
  await live.setViewportSize({ width: 320, height: 568 });
  await live.locator('.room').evaluate(image => image.decode());
  await others.tap();
  await checkLegend('others');
  await others.tap();
  await checkLegend('');
  await fans.press('Enter');
  await checkLegend('fans');
  await live.keyboard.press('Escape');
  await checkLegend('');
  console.log('Verified legend hover, touch toggle, Enter and Escape.');

  assert.equal(await live.locator('h1').innerText(), 'Buku Favorit Responden Gen Z');
  assert.equal(await live.locator('.insight').count(), 0);
  const targets = live.locator('.bar-target');
  const bubbles = live.locator('td b:visible');
  assert.equal(await bubbles.count(), 0);
  for (const [index, [, value]] of authors.entries()) {
    const target = targets.nth(index);
    await target.tap();
    assert.deepEqual(await bubbles.allTextContents(), [value]);
    const row = await target.boundingBox(), bubble = await bubbles.boundingBox();
    assert.ok(bubble.y >= row.y && bubble.y + bubble.height <= row.y + row.height);
    assert.ok(bubble.x >= row.x && bubble.x + bubble.width <= row.x + row.width + 1);
  }
  await targets.last().tap();
  assert.equal(await bubbles.count(), 0);
  await targets.first().press('Enter');
  assert.deepEqual(await bubbles.allTextContents(), ['6,59%']);
  await live.keyboard.press('Escape');
  assert.equal(await bubbles.count(), 0);
  await targets.first().tap();
  await live.locator('h1').tap();
  assert.equal(await bubbles.count(), 0);
  await live.emulateMedia({ media: 'print' });
  assert.deepEqual(await bubbles.allTextContents(), authors.map(([, value]) => value));
  console.log('Verified eight author popups, dismissal and print labels.');

  await page.goto(file('exports/buku-favorit.svg').href);
  assert.equal(await page.locator('parsererror').count(), 0);
  assert.equal(await page.locator('#pembaca .fans > use').count(), 27);
  assert.equal(await page.locator('#pembaca .others > use').count(), 5);
  assert.deepEqual((await page.locator('#fiksi text').allTextContents()).slice(-4),
    ['Penyuka fiksi', '27 orang', 'Responden lainnya', '5 orang']);
  assert.deepEqual(await page.locator('#penulis g').evaluateAll(groups => groups.map(group =>
    [...group.querySelectorAll('text')].map(text => text.textContent))), authors);
  assert.equal(await page.locator('#fiksi text').first().textContent(), statistic);
  const png = await readFile(file('exports/buku-favorit.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);
  console.log('Verified SVG content and 1080 × 1350 PNG.');
} finally {
  await browser.close();
}
