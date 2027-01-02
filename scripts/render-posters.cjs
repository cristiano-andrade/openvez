'use strict';

// Regenerate the two downloadable infographics from the portal's copy and artwork.
// Run from the repository root with @napi-rs/canvas and sharp available.
const fs = require('node:fs'),
  vm = require('node:vm');
const { createCanvas, GlobalFonts, loadImage, Path2D } = require('@napi-rs/canvas');
const sharp = require('sharp');
const portal = require('node:path').resolve(__dirname, '../apps/portal') + '/';
const base = portal + 'assets/';
const { data, products, svg, posterFile } = vm.runInNewContext(
  ['content.js', 'ui-icons.js', 'poster.js'].map((f) => fs.readFileSync(portal + f, 'utf8')).join('\n;') +
    ';({data,products,svg,posterFile})'
);
GlobalFonts.registerFromPath(base + 'nunito-bold.ttf', 'Bird');
GlobalFonts.registerFromPath(base + 'DMSans_400Regular.ttf', 'Body');
GlobalFonts.registerFromPath(base + 'DMSans_700Bold.ttf', 'Heavy');
const ink = '#0b2047',
  blue = '#0958ee',
  body = '#203b60',
  gold = '#ffbf18',
  white = '#ffffff';
const type = (s, face = 'Body') => (face === 'Body' ? '400 ' : '700 ') + s + 'px ' + face;
const { products: palette } = require('../docs/brand/tokens.json');
// The print layout uses these three accents on white instead of the tinted card surface.
const printAccents = { talk: blue, voice: '#00745d', care: '#b32251' };
const image = async (str, width) => loadImage(await sharp(Buffer.from(str)).resize({ width }).png().toBuffer());
async function render(lang) {
  const pt = lang === 'pt',
    d = data[lang],
    key = pt ? 1 : 2;
  const canvas = createCanvas(2160, 2880),
    c = canvas.getContext('2d');
  c.scale(1.5, 1.5);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.fillStyle = white;
  c.fillRect(0, 0, 1440, 1920);
  function path(d, fill) {
    c.fillStyle = fill;
    c.fill(new Path2D(d));
  }
  function rule(x, y, x2, y2, color, w) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  }
  function title(parts, cx, y, size, color = blue) {
    c.font = type(size, 'Bird');
    c.textAlign = 'left';
    const w = parts.map((p) => c.measureText(p).width);
    let x = cx - w.reduce((a, b) => a + b, 0) / 2;
    parts.forEach((p, i) => {
      c.fillStyle = c.strokeStyle = i ? color : ink;
      c.lineWidth = size * 0.029;
      c.fillText(p, x, y);
      c.strokeText(p, x, y);
      x += w[i];
    });
    return w;
  }
  function text(t, x, y, size, color = body, face = 'Body', max = 1400) {
    c.font = type(size, face);
    c.textAlign = 'center';
    c.fillStyle = color;
    if (c.measureText(t).width > max) throw Error('Too wide: ' + t + ' ' + c.measureText(t).width);
    c.fillText(t, x, y);
  }
  function lines(t, x, y, size, leading, max, count, color = body) {
    c.font = type(size);
    const words = t.split(' '),
      n = words.length;
    const w = (s) => c.measureText(s).width;
    // Balance line lengths without shrinking the text to fit.
    const best = Array(n + 1).fill(null);
    best[n] = { score: 0, rows: [] };
    for (let a = n - 1; a >= 0; a--) {
      for (let b = a + 1; b <= n; b++) {
        const phrase = words.slice(a, b).join(' '),
          width = w(phrase);
        if (width > max) break;
        if (!best[b]) continue;
        const score = best[b].score + (max - width) ** 2 + 800;
        if (!best[a] || best[a].score > score) best[a] = { score, rows: [phrase, ...best[b].rows] };
      }
    }
    if (!best[0] || best[0].rows.length > count) throw Error('Too many lines: ' + t + ' ' + JSON.stringify(best[0]));
    best[0].rows.forEach((r, i) => text(r, x, y + leading * i, size, color, 'Body', max));
  }
  function star(x, y, r, col) {
    c.save();
    c.translate(x, y);
    c.scale(r / 20, r / 20);
    path('M0 -23Q3 -4 20 0Q3 4 0 23Q-3 4 -20 0Q-3 -4 0 -23Z', col);
    c.restore();
  }
  const sky = c.createLinearGradient(0, 0, 1440, 270);
  sky.addColorStop(0, '#e6f5ff');
  sky.addColorStop(1, '#d0ecff');
  path('M0 0H1440V216Q1380 208 1357 239Q1313 228 1287 261Q720 315 148 261Q102 232 70 243Q60 211 0 218Z', sky);
  path('M0 152Q27 142 43 149C49 93 141 84 148 155Q189 154 198 184H0Z', '#ffffffc9');
  path('M1440 107Q1408 87 1396 101C1365 43 1300 67 1299 113Q1252 100 1232 141H1440Z', '#ffffffda');
  star(263, 103, 15, gold);
  star(324, 52, 9, '#6fbaff');
  star(1181, 186, 14, gold);
  star(1155, 80, 10, '#62b4ff');
  const logo = await image(fs.readFileSync(base + 'mark.svg', 'utf8'), 170);
  c.font = type(72, 'Bird');
  const total = c.measureText('Open').width + c.measureText('Vez').width;
  c.drawImage(logo, 720 - total / 2 - 41, 17, 76, 76);
  title(['Open', 'Vez'], 765, 83, 72);
  const headline = [d.headline + ' ', d.prefix + ' ' + d.suffix];
  const sizes = title(headline, 720, 166, 65);
  const right = 720 + (sizes[0] + sizes[1]) / 2;
  c.save();
  c.translate(right - 174, 171);
  path('M0 11C40 1 108 -3 171 4Q181 6 169 8C107 5 58 9 7 17Q-4 18 0 11Z', gold);
  c.restore();
  text(d.posterSubtitle, 720, 235, 32, body, 'Body');
  if (products.length !== 8 || d.principles.length !== 6) throw Error('Check the poster layout before rendering');
  for (let i = 0; i < products.length; i++) {
    // Centre the last pair while preserving the width and type size of each caption.
    const row = Math.floor(i / 3),
      columns = Math.min(3, products.length - 3 * row);
    const p = products[i],
      x = 720 + 454 * ((i % 3) - (columns - 1) / 2),
      y = 310 + 342 * row;
    const art = await loadImage(base + 'products/' + p[0].toLowerCase() + '.webp');
    const f = Math.min(188 / art.height, 352 / art.width);
    c.drawImage(art, x - (art.width * f) / 2, y + (188 - art.height * f) / 2, art.width * f, art.height * f);
    const id = p[0].toLowerCase();
    const nameWidths = title(['OpenVez ', p[0]], x, y + 232, 37, printAccents[id] || palette[id].tone);
    if (nameWidths[0] + nameWidths[1] > 423) throw Error('Product name overlaps');
    lines(p[key][0], x, y + 275, 27, 33, 411, 2);
  }
  [637, 979].forEach((y) => rule(95, y, 1345, y, '#deebf9', 1.6));
  rule(61, 1332, 1379, 1332, '#d2e4fa', 2);
  text(d.posterStatus, 720, 1387, 25, blue, 'Heavy', 1360);
  path('M0 1435Q322 1407 720 1435T1440 1435V1920H0Z', '#eaf6ff');
  rule(720, 1487, 720, 1665, '#c2dcf9', 2);
  for (const [x, head, copy] of [
    [374, d.missionTitle, d.mission],
    [1066, d.visionTitle, d.vision],
  ]) {
    title(['', head], x, 1511, 36);
    lines(copy, x, 1557, 26, 34, 620, 4);
  }
  title([d.valuesTitle], 720, 1731, 35);
  const icons = [
    ['#d2e9ff', '#0658bf'],
    ['#d5f1e7', '#076c56'],
    ['#ffe1dd', '#b62444'],
    ['#e8dfff', '#6331c4'],
    ['#ffebc7', '#98510a'],
    ['#d7e5ff', '#2451bd'],
  ];
  for (const [i, [id, label]] of d.principles.entries()) {
    const x = 157 + 225 * i;
    const [fill, stroke] = icons[i];
    c.beginPath();
    c.arc(x, 1808, 37, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    const ico = await image(
      svg(id)
        .replaceAll('currentColor', stroke)
        .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" '),
      96
    );
    c.drawImage(ico, x - 21, 1787, 42, 42);
    text(label, x, 1884, 24, ink, 'Heavy', 219);
  }
  const dest = base + posterFile(lang);
  const bytes = canvas.toBuffer('image/png');
  await sharp(bytes)
    .png({ compressionLevel: 9 })
    .toFile(dest + '.png');
  await sharp(bytes)
    .resize(390)
    .webp({ quality: 87 })
    .toFile(dest + '-thumb.webp');
  console.log(dest + '.png', canvas.width, canvas.height);
}
(async () => {
  for (const lang of ['pt', 'en']) await render(lang);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
