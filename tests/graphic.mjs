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

  const widths = [280, 320, 360, 384, 390, 430, 511, 512, 576, 577, 620, 736, 737, 768, 992, 1440];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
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
        visible: bounds.every(mark => mark.width > 0 && mark.height > 0),
        centered: centered && number.top < room.top + room.height / 2 &&
          caption.bottom > room.top + room.height / 2 &&
          Math.abs(number.top + caption.bottom - room.top - room.bottom) < room.height * 0.1 };
    });
    assert.equal(geometry.width, width);
    assert.equal(geometry.count, 32, `${width}px: reader count`);
    assert.equal(geometry.unique, 32, `${width}px: unique positions`);
    for (const check of ['aligned', 'visible', 'centered', 'clear']) {
      assert.ok(geometry[check], `${width}px: library ${check}`);
    }
    const [first] = geometry.rows;
    geometry.rows.forEach((row, i) => {
      const value = parseFloat(authors[i][1].replace(',', '.'));
      assert.equal(row.x, first.x);
      assert.ok(row.fits && row.length > 0, `${width}px: ${authors[i][0]} must fit`);
      assert.ok(Math.abs(row.length - first.length * value / 6.59) < 0.05);
    });
  }
  console.log(`Verified survey, native table, offline fonts and bar geometry at ${widths.length} widths.`);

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
  await others.tap();
  await checkLegend('others');
  await others.tap();
  await checkLegend('');
  await fans.press('Enter');
  await checkLegend('fans');
  await live.keyboard.press('Escape');
  await checkLegend('');
  console.log('Verified legend hover, touch toggle, Enter and Escape.');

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
