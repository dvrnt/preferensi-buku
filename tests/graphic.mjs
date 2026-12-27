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
  await page.goto(file('art/rak-buku.svg').href);
  const books = await page.locator('svg > g').evaluateAll(shelves => shelves.map(group =>
    [...group.querySelectorAll('use')].map(mark => mark.href.baseVal).filter(id => id !== '#shelf')));
  assert.deepEqual(books.map(row => row.length), [8, 8, 8, 8]);
  assert.equal(books.flat().filter(id => id === '#other').length, 5);

  await page.goto(file('index.html').href);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.percentage').innerText(), statistic);
  assert.equal(await page.locator('.finding p').innerText(), '27 dari 32 responden menyukai buku fiksi.');
  assert.equal(await page.locator('time').getAttribute('datetime'), '2026-12-15');
  assert.match(await page.locator('footer').innerText(), /tidak mewakili populasi/);
  assert.deepEqual(await page.getByRole('row').evaluateAll(rows => rows.map(row =>
    [...row.cells].map(cell => cell.innerText))), authors);
  assert.ok(await page.evaluate(() => [...document.images].every(i => i.naturalWidth > 0)));
  assert.deepEqual(await page.evaluate(() => [...document.fonts].map(f => f.status)), ['loaded', 'loaded', 'loaded']);

  const widths = [280, 320, 360, 384, 390, 430, 511, 512, 620, 736, 737, 768, 992, 1440];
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
      return { width: document.documentElement.scrollWidth, rows,
        stacked: box('.authors').top >= box('.fiction').bottom };
    });
    assert.equal(geometry.width, width);
    assert.equal(geometry.stacked, width <= 736);
    const [first] = geometry.rows;
    geometry.rows.forEach((row, i) => {
      const value = parseFloat(authors[i][1].replace(',', '.'));
      assert.equal(row.x, first.x);
      assert.ok(row.fits && row.length > 0, `${width}px: ${authors[i][0]} must fit`);
      assert.ok(Math.abs(row.length - first.length * value / 6.59) < 0.05);
    });
  }
  console.log(`Verified survey, native table, offline fonts and bar geometry at ${widths.length} widths.`);

  await page.goto(file('exports/buku-favorit.svg').href);
  assert.equal(await page.locator('parsererror').count(), 0);
  assert.deepEqual(await page.locator('#penulis g').evaluateAll(groups => groups.map(group =>
    [...group.querySelectorAll('text')].map(text => text.textContent))), authors);
  assert.equal(await page.locator('#fiksi text').first().textContent(), statistic);
  const png = await readFile(file('exports/buku-favorit.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);
  console.log('Verified SVG content and 1080 × 1350 PNG.');
} finally {
  await browser.close();
}
