'use strict';

// Run with node scripts/check-portal.cjs. No web server or package install required.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const portal = join(__dirname, '../apps/portal');
const brand = join(__dirname, '../docs/brand');
const source = (file) => readFileSync(join(portal, file), 'utf8');
const asset = (file) => readFileSync(join(portal, 'assets', file));

// Load the same classic scripts as the portal, excluding the DOM entry point.
const context = vm.createContext({});
for (const file of ['ui-icons.js', 'choices.js', 'content.js', 'poster.js']) {
  vm.runInContext(source(file), context, { filename: file });
}
new vm.Script(source('app.js'), { filename: 'app.js' });
const { data, products, choices, svg, posterFile } = vm.runInContext(
  '({ data, products, choices, svg, posterFile })',
  context
);

function checkStrings(row, count, label) {
  assert.ok(
    Array.isArray(row) && row.length === count && Array.from(row).every((s) => typeof s === 'string' && s.trim()),
    label
  );
}

function checkWebP(file) {
  const bytes = asset(file);
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', file);
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file);
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, file);
}

assert.deepEqual(Object.keys(data).sort(), ['en', 'pt']);
assert.deepEqual(Object.keys(data.pt).sort(), Object.keys(data.en).sort());
assert.equal(choices.length, 6);
assert.equal(data.pt.qa.length, data.en.qa.length);
assert.deepEqual(
  data.pt.principles.map((p) => p[0]),
  data.en.principles.map((p) => p[0])
);
const html = source('index.html');
for (const [locale, copy] of Object.entries(data)) {
  for (const [, key] of html.matchAll(/\bdata-i=["']([^"']+)["']/g)) {
    checkStrings([copy[key]], 1, `${locale} missing translation: ${key}`);
  }
  checkStrings([copy.mission, copy.vision, copy.valuesTitle, copy.posterAlt], 4, locale);
  checkStrings([copy.personalMessage, copy.talkSituation, copy.talkSupport], 3, `${locale} featured Talk card`);
  assert.equal(copy.principles.length, 6, `${locale} values`);
  for (const value of copy.principles) {
    checkStrings(value, 3, `${locale} value`);
    assert.ok(svg(value[0]), `Missing value icon: ${value[0]}`);
  }
  for (const pair of copy.qa) checkStrings(pair, 2, `${locale} FAQ`);
  const board = require('../docs/architecture/examples/' + (locale === 'pt' ? 'pt-BR' : 'en') + '.json');
  for (const choice of choices) {
    const { label, text } = board.messages[choice.id];
    assert.deepEqual(Array.from(choice[locale]), [label, text]);
  }
  for (const [key, control] of Object.entries({
    ask: 'choose',
    yes: 'confirm',
    no: 'correct',
    confirm: 'review',
    done: 'showing',
    paused: 'paused',
    resume: 'resume',
  })) {
    assert.equal(copy[key], board.ui[control]);
  }
  assert.equal(new Set(choices.map((c) => c[locale][1])).size, 6, `${locale} distinct messages`);

  const file = posterFile(locale);
  assert.ok(file.endsWith(locale === 'pt' ? '-PT-BR' : '-EN'), file);
  const png = asset(file + '.png');
  assert.equal(png.toString('hex', 0, 16), '89504e470d0a1a0a0000000d49484452', file);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [2160, 2880], file);
  checkWebP(file + '-thumb.webp');
}

// Compare the flat color declarations independently of whitespace, order and hex case.
function checkColors(css, selector, prefix, colors) {
  const rule = Array.from(css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)).find(
    ([, group]) => group.trim() === selector
  );
  assert.ok(rule, `Missing CSS rule: ${selector}`);
  const declarations = Object.fromEntries(
    Array.from(rule[2].matchAll(/(--[\w-]+)\s*:\s*(#[\da-f]+)\s*(?:;|$)/gi), ([, name, hex]) => [
      name,
      (hex.length === 4 ? hex.replace(/[\da-f]/gi, '$&$&') : hex).toUpperCase(),
    ])
  );
  for (const [key, hex] of Object.entries(colors)) {
    assert.equal(declarations[prefix + key], hex.toUpperCase(), `${selector} ${prefix}${key}`);
  }
}

const tokens = JSON.parse(readFileSync(join(brand, 'tokens.json'), 'utf8'));
const docs = readFileSync(join(brand, 'tokens.css'), 'utf8');
const app = source('styles.css');
const names = ['Talk', 'Voice', 'Listen', 'Learn', 'Focus', 'Sight', 'Memory', 'Care'];
assert.equal(products[0][0], 'Talk', 'The first card opens the prototype');
assert.deepEqual(
  Array.from(products, (p) => p[0]),
  names
);
assert.doesNotMatch(JSON.stringify(data), /\bcore\b/i, 'Keep developer components out of family copy');
for (const [id, colors] of Object.entries(tokens.products)) {
  checkColors(docs, '[data-ov-product="' + id + '"]', '--ov-product-', colors);
}
checkColors(docs, ':root', '--ov-', tokens.colors);
checkColors(docs, '[data-ov-contrast="high"]', '--ov-', tokens.highContrast);
for (const [selector, palette] of [
  [':root', tokens.colors],
  ['.contrast', tokens.highContrast],
]) {
  const { ink, body, action, soft, line } = palette;
  checkColors(app, selector, '--', { ink, body, blue: action, soft, line });
}
for (const [name, pt, en] of products) {
  const id = name.toLowerCase();
  checkStrings(pt, 3, name + ' PT-BR');
  checkStrings(en, 3, name + ' EN');
  assert.ok(svg(id), `Missing menu icon: ${id}`);
  checkWebP(`products/${id}.webp`);
  const colors = tokens.products[id];
  assert.deepEqual(Object.keys(colors).sort(), ['rim', 'tint', 'tone'], id);
  checkColors(app, '.' + id, '--', colors);
}

console.log('Portal checks passed for eight products, six messages, both locales, artwork and brand colors.');
