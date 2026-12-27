import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

// Fixed 4:5 composition for sharing. All copy and values come from the article.
const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  await page.goto(new URL('index.html', root).href);
  const data = await page.evaluate(async () => {
    await document.fonts.ready;
    const text = selector => document.querySelector(selector).textContent.trim();
    const color = name => getComputedStyle(document.body).getPropertyValue(`--${name}`).trim();
    const rows = [...document.querySelectorAll('tr')].map(row => ({
      name: row.querySelector('th').innerText,
      label: row.querySelector('b').innerText,
      share: Number(row.querySelector('.bar').style.getPropertyValue('--share')),
    }));
    const notes = [...document.querySelectorAll('footer p')].map(p => {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = '12px "PT Sans"';
      const lines = [];
      for (const word of p.innerText.split(' ')) {
        if (!lines.length || ctx.measureText(`${lines.at(-1)} ${word}`).width > 488) lines.push(word);
        else lines[lines.length - 1] += ` ${word}`;
      }
      return lines;
    });
    return {
      title: text('h1'), deck: text('.deck'), statistic: text('.percentage'), count: text('.finding b'),
      caption: document.querySelector('.finding p').lastChild.textContent.trim(),
      readers: new XMLSerializer().serializeToString(document.querySelector('.readers')),
      key: [...document.querySelectorAll('.key button')].map(button => ({
        name: button.querySelector('span').innerText,
        amount: button.querySelector('span:last-child').innerText,
        icon: button.querySelector('use').getAttribute('href'),
      })),
      heading: text('h2'), insight: text('.insight'), rows, notes,
      colors: Object.fromEntries(['ink', 'muted', 'paper', 'rule', 'outline', 'blue', 'deep', 'foil'].map(k => [k, color(k)])),
    };
  });

  // Keep type editable, including in a single-file download without web fonts.
  let fonts = (await read('design/tokens.css')).split(':root')[0];
  for (const [url, file] of fonts.matchAll(/\.\.\/fonts\/([^"/]+\.woff2)/g)) {
    const bytes = await readFile(new URL(`fonts/${file}`, root));
    fonts = fonts.replace(url, `data:font/woff2;base64,${bytes.toString('base64')}`);
  }
  const licenses = await Promise.all(['Lora', 'PT-Sans'].map(face => read(`fonts/OFL-${face}.txt`)));
  const position = (svg, x, y, width, height) => svg.replace('<svg ',
    `<svg x="${x}" y="${y}" width="${width}" height="${height}" `);
  const c = data.colors;
  const keys = data.key.map(({ name, amount, icon }, i) => `<g transform="translate(${22 + i * 252} 232)">
    <rect width="244" height="33" rx="7" stroke="${i ? c.outline : c.blue}" fill="none" stroke-width="1.5"/>
    <use href="${icon}" transform="translate(9 6) scale(.42)"/>
    <text x="37" y="21" font-size="13" font-weight="700">${escape(name)}</text>
    <text x="235" y="21" text-anchor="end" font-size="13">${escape(amount).replace(/^(\d+)/, '<tspan font-size="16" font-weight="700">$1</tspan>')}</text>
  </g>`);
  const maximum = Math.max(...data.rows.map(row => row.share));
  const bars = data.rows.map(({ name, label, share }, i) => {
    const width = 292 * share / maximum;
    return `<g transform="translate(31 ${342 + i * 30})">${i ? `<path d="M-9 -15h496" stroke="${c.rule}"/>` : ''}
      <text y="5">${escape(name)}</text>
      <rect x="130" y="-7" width="${width}" height="14" rx="2" fill="${c.blue}"/>
      <path d="M135 -7v14m4 0v-14M${125 + width} -7v14m-4 0v-14" stroke="${c.foil}"/>
      <text x="478" y="5" text-anchor="end" font-weight="700">${escape(label)}</text>
    </g>`;
  });
  let baseline = 590;
  const notes = data.notes.map(lines => {
    const paragraph = lines.map((line, i) => {
      const words = i ? escape(line) : escape(line).replace(/^([^:]+:)/, '<tspan font-weight="700">$1</tspan>');
      const result = `<text x="22" y="${baseline}">${words}</text>`;
      baseline += 15;
      return result;
    });
    baseline += 4;
    return paragraph.join('\n');
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 540 675" xml:lang="id" font-family="PT Sans, Arial, sans-serif" font-size="14" fill="${c.ink}">
  <title>${escape(data.title)}</title>
  <metadata>${escape(licenses.join('\n'))}</metadata>
  <style>${fonts}</style>
  <rect width="540" height="675" fill="${c.paper}"/>
  <g id="judul">
    <text x="22" y="45" font-family="Lora, Georgia, serif" font-weight="700" font-size="29">${escape(data.title)}</text>
    <text x="22" y="67" fill="${c.muted}">${escape(data.deck)}</text>
    ${position(await read('art/buku-terbuka.svg'), 436, 19, 82, 50)}
  </g>
  <g id="fiksi">
    <g text-anchor="middle">
      <text x="122" y="151" letter-spacing="-2.8" font-weight="700" font-size="66" fill="${c.deep}">${escape(data.statistic).replace('%', '<tspan font-size="43" dx="3" dy="-15">%</tspan>')}</text>
      <text x="122" y="178" font-weight="700" font-size="15">${escape(data.count)}</text>
      <text x="122" y="197" font-size="15">${escape(data.caption)}</text>
    </g>
    ${position(data.readers, 238, 83, 280, 140)}
    ${keys.join('\n')}
  </g>
  <g id="penulis">
    <text x="22" y="297" font-size="19" font-weight="700">${escape(data.heading)}</text>
    <text x="22" y="317" fill="${c.muted}">${escape(data.insight)}</text>
    <rect x="22" y="327" width="496" height="240" rx="7" stroke="${c.blue}" fill="none" stroke-width="1.5"/>
    ${bars.join('\n')}
  </g>
  <g id="catatan" fill="${c.muted}" font-size="12">${notes.join('\n')}</g>
</svg>\n`;
  await mkdir(new URL('exports/', root), { recursive: true });
  const output = new URL('exports/buku-favorit.svg', root);
  await writeFile(output, svg);
  await page.goto(output.href);
  await page.evaluate(() => document.fonts.ready);
  if (await page.locator('parsererror').count()) throw Error('Invalid SVG');
  const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
    const box = node.getBoundingClientRect();
    return box.right > innerWidth - 24 || box.left < 24 || box.bottom > innerHeight - 24;
  }).map(node => node.textContent));
  if (overflow.length) throw Error(`Text exceeds the export margin: ${overflow.join(', ')}`);
  await page.screenshot({ path: 'exports/buku-favorit.png' });
  console.log('Exported 1080 × 1350: exports/buku-favorit.svg and exports/buku-favorit.png');
} finally {
  await browser.close();
}
