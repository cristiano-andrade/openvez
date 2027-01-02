'use strict';

// Run with Playwright Core and a local Chrome or Chromium. See apps/web/README.md.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const checkPreferences = require('./check-preferences.cjs');
const checkSpeech = require('./check-speech.cjs');
const board = require('../docs/architecture/examples/board.json');
const traces = require('../docs/architecture/examples/transitions.json');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

// Compare the rendered colors, including overrides in high contrast mode.
function measureContrast() {
  function luminance(color) {
    const [r, g, b] = color.match(/[\d.]+/g).map((channel) => {
      const c = Number(channel) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function ratio(a, b) {
    const x = luminance(a),
      y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function background(el) {
    const color = getComputedStyle(el).backgroundColor;
    return color === 'rgba(0, 0, 0, 0)' ? background(el.parentElement) : color;
  }

  const text = [],
    edges = [],
    focus = [];
  for (const el of document.querySelectorAll(
    'button, select, h1, h2, .eyebrow, #status, #sentence, #unavailable, .preferences p'
  )) {
    const style = getComputedStyle(el);
    const inside = background(el),
      outside = background(el.parentElement);
    text.push(ratio(style.color, inside));
    if (parseFloat(style.borderWidth) && style.borderColor !== 'rgba(0, 0, 0, 0)') {
      edges.push(ratio(style.borderColor, outside));
      if (style.borderColor !== inside) edges.push(ratio(style.borderColor, inside));
    }
    if (el.matches(':focus-visible')) focus.push(ratio(style.outlineColor, outside));
    if (el.matches('.talk-card[aria-pressed="true"]')) {
      const disc = getComputedStyle(el, '::after');
      edges.push(
        ratio(disc.borderColor, inside),
        ratio(getComputedStyle(el, '::before').borderBottomColor, disc.backgroundColor)
      );
    }
  }
  return [Math.min(...text), Math.min(...edges), Math.min(...focus)];
}

async function checkLayout(page, width) {
  await page.setViewportSize({ width, height: 800 });
  const problems = await page.evaluate(() => {
    const failures = [];
    if (document.documentElement.scrollWidth > innerWidth) failures.push('horizontal scroll');
    for (const el of document.querySelectorAll('button, select, #turn, #sentence, h1, h2')) {
      const rect = el.getBoundingClientRect();
      if (el.matches('button, select') && (rect.width < 48 || rect.height < 48)) {
        failures.push('small target ' + el.className);
      }
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
        failures.push([el.tagName, el.className, el.clientWidth, el.scrollWidth, el.clientHeight, el.scrollHeight]);
      }
    }
    return failures;
  });
  assert.deepEqual(problems, [], 'Layout at ' + width + 'px');
}

const root = 'http://127.0.0.1/talk/';
const address = root + 'index.html';

// Serve only the built app, including Trunk's generated JS and WebAssembly.
async function loadApp(page, { systemFonts, blockWasm } = {}) {
  page.setDefaultTimeout(8000);
  await page.context().setOffline(false);
  // Playwright routes do not serve worker requests. check-offline.cjs uses real HTTP.
  if (page.url() !== address) {
    await page.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', { value: undefined }));
  }
  await page.route('**/*', (route) => {
    const request = route.request();
    assert.ok(request.url().startsWith(root));
    const path = request.url().slice(root.length);
    if (systemFonts && request.resourceType() === 'font') return route.abort();
    if (blockWasm && path.endsWith('.wasm')) return route.abort();
    return route.fulfill({ path: join(__dirname, '../apps/web/dist', path) });
  });
  if (page.url() === address) await page.reload();
  else await page.goto(address);
  if (!blockWasm) await page.locator('#language').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.unrouteAll({ behavior: 'wait' });
  await page.context().setOffline(true);
}

async function checkLanguage(page, { locale, messages, ui }) {
  assert.equal(await page.locator('html').getAttribute('lang'), locale);
  assert.equal(await page.inputValue('#language'), locale);
  assert.equal(await page.title(), ui.title + ' · OpenVez Talk');
  assert.equal(await page.locator('#language').getAttribute('aria-label'), ui.language);
  assert.ok(await page.getByRole('button', { name: ui.large, exact: true }).isVisible());
  assert.ok(await page.getByRole('button', { name: ui.contrast, exact: true }).isVisible());
  assert.equal(await page.innerText('#question'), ui.choose);
  assert.equal(await page.innerText('#quick'), ui.replies);
  for (const { label } of Object.values(messages)) {
    assert.equal(await page.getByRole('button', { name: label, exact: true }).count(), 1);
  }
}

// Match the same observable states as products/talk/tests/transitions.rs.
async function checkTurn(page, { ui, messages }, expected) {
  const paused = expected.startsWith('paused:');
  const [phase, id] = expected.replace(/^paused:/, '').split(':');
  const pressed = await page
    .locator('[data-id][aria-pressed="true"]')
    .evaluateAll((options) => options.map((option) => option.dataset.id));
  assert.deepEqual(pressed, [id, paused && 'more_time'].filter(Boolean));
  if (expected === 'choosing') {
    assert.equal(await page.locator('#turn').count(), 0);
    return;
  }
  const status = paused ? ui.paused : phase === 'reviewing' ? ui.review : ui.showing;
  assert.equal(await page.innerText('#status'), status);
  assert.equal(await page.innerText('#sentence'), messages[paused ? 'more_time' : id].text);
  const actions = paused ? [ui.resume] : phase === 'reviewing' ? [ui.confirm, ui.correct] : [ui.correct];
  assert.deepEqual(await page.locator('.actions button').allInnerTexts(), [
    ...actions,
    paused && id ? ui.correct : ui.reset,
  ]);
  if (!paused && phase === 'showing') {
    const play = page.getByRole('button', { name: ui.play });
    assert.ok(await play.isDisabled());
    assert.equal(await play.evaluate((el) => getComputedStyle(el).borderStyle), 'dashed');
    assert.equal(await page.innerText('#unavailable'), ui.audio_unavailable);
  }
}

async function replay(page, catalog) {
  for (const { steps } of traces.cases) {
    await checkTurn(page, catalog, traces.initial);
    for (const { event, id, state, error } of steps) {
      // Rejected inputs have no control. Local playback is not available yet.
      if (error || event === 'play') continue;
      await page.click(id ? '#choice-' + id : '#' + event);
      await checkTurn(page, catalog, state);
    }
  }
  await page.click('#choice-more_time');
  await checkTurn(page, catalog, 'paused:choosing');
  await page.click('#choice-something_else');
  await checkTurn(page, catalog, 'reviewing:something_else');
  await page.click('#choice-more_time');
  await page.click('#reset');
  await checkTurn(page, catalog, 'choosing');
}

// Check Chrome's accessibility tree as well as DOM focus. Switch users can
// follow the same path with next, previous and activate.
async function checkKeyboard(page, catalog) {
  const { ui, messages } = catalog;
  const session = await page.context().newCDPSession(page);
  const property = (node, key) => node.properties?.find((p) => p.name === key)?.value.value;
  async function tree() {
    const { nodes } = await session.send('Accessibility.getFullAXTree');
    return nodes.filter((node) => !node.ignored);
  }

  const initial = await tree();
  const live = initial.filter((node) => property(node, 'live') && node.role.value === 'status');
  assert.equal(live.length, 1);
  assert.equal(live[0].role.value, 'status');
  assert.equal(property(live[0], 'live'), 'polite');
  assert.equal(property(live[0], 'atomic'), true);
  assert.deepEqual(
    initial.filter((node) => node.role.value === 'image').map((node) => node.name.value),
    ['OpenVez']
  );

  const order = [
    'language',
    'large',
    'contrast',
    'settings',
    'pair',
    'music',
    'photos',
    'water',
    'rest',
    'yes',
    'no',
    'something_else',
    'more_time',
  ];
  const status = page.getByRole('status');
  async function at(id, heading) {
    const expected = messages[id] ? 'choice-' + id : id;
    const role = heading ? 'heading' : id === 'language' ? 'combobox' : 'button';
    const name = heading ?? messages[id]?.label ?? ui[id];
    assert.equal(await page.locator(':focus-visible').getAttribute('id'), expected);
    const focused = (await tree()).filter((node) => node.role.value !== 'RootWebArea' && property(node, 'focused'));
    assert.deepEqual(
      focused.map((node) => [node.role.value, node.name.value]),
      [[role, name]]
    );
  }
  async function key(input, id, heading) {
    await page.keyboard.press(input);
    await at(id, heading);
    // The focused heading already carries the message.
    if (heading) assert.equal(await status.textContent(), '');
  }

  // Walk the wrapped layout in both directions, without moving the pointer.
  for (const [width, columns] of [
    [390, 2],
    [320, 1],
  ]) {
    await checkLayout(page, width);
    const rows = await page.locator('#cards button').evaluateAll((cards) => cards.map((card) => card.offsetTop));
    assert.equal(new Set(rows).size, rows.length / columns);
    if (width === 390) await key('Tab', 'language');
    for (const id of order.slice(1)) await key('Tab', id);
    for (const id of order.slice(0, -1).reverse()) await key('Shift+Tab', id);
  }

  for (const id of order.slice(1, order.indexOf('water') + 1)) await key('Tab', id);
  const review = ui.review + ' ' + messages.water.text;
  const pause = ui.paused + ' ' + messages.more_time.text;
  await key('Space', 'turn', review);
  await key('Tab', 'confirm');
  await key('Shift+Tab', 'more_time');
  await key('Enter', 'turn', pause);
  await key('Tab', 'resume');
  await key('Shift+Tab', 'more_time');
  await key('Space', 'more_time');
  await checkTurn(page, catalog, 'paused:reviewing:water');
  assert.equal(await status.textContent(), '');
  await key('Tab', 'resume');

  // Holding Enter while focus returns to Confirm must not confirm the draft.
  await page.keyboard.down('Enter');
  await at('confirm');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await at('confirm');
  assert.equal(await status.textContent(), review);
  await checkTurn(page, catalog, 'reviewing:water');
  await key('Enter', 'turn', ui.showing + ' ' + messages.water.text);
  await key('Tab', 'correct');
  await key('Shift+Tab', 'more_time');
  await key('Space', 'turn', pause);
  await key('Tab', 'resume');
  await key('Space', 'correct');
  await checkTurn(page, catalog, 'showing:water');
  assert.equal(await status.textContent(), ui.showing + ' — ' + messages.water.text);
  await key('Enter', 'water');
  assert.equal(await status.textContent(), ui.cleared);
  await checkTurn(page, catalog, 'choosing');

  // An accessibility action can activate a button without moving focus to it.
  await key('Space', 'turn', review);
  await key('Tab', 'confirm');
  await key('Tab', 'correct');
  await key('Tab', 'reset');
  await page.locator('#choice-more_time').evaluate((button) => button.click());
  await at('turn', pause);
  await key('Tab', 'resume');
  await key('Enter', 'reset');
  await checkTurn(page, catalog, 'reviewing:water');
  await key('Space', 'water');
  await checkTurn(page, catalog, 'choosing');
  await session.detach();
  await checkLayout(page, 1280);
}

async function checkBoard(browser, catalog, forced) {
  const { locale } = catalog;
  const other = catalog === pt ? en : pt;
  const page = await browser.newPage({
    locale: catalog === pt ? 'es-ES' : 'en-GB',
    forcedColors: forced ? 'active' : 'none',
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.name));
  await page.addInitScript((missing) => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: missing
        ? undefined
        : {
            speak() {
              throw new Error('Unexpected speech');
            },
          },
    });
  }, forced);
  await loadApp(page, { systemFonts: forced });
  const fonts = await page.evaluate(
    () => document.fonts.check('700 24px Nunito') && document.fonts.check('700 17px "DM Sans"')
  );
  assert.equal(fonts, !forced);
  assert.equal(await page.locator('#fallback').count(), 0);
  assert.deepEqual(errors, []);
  page.on('request', () => errors.push('request during interaction'));
  await checkLanguage(page, catalog);
  const ids = [...new Set([...board.cards.map((card) => card.id), ...board.quick_replies])];
  assert.deepEqual(
    await page.locator('[data-id]').evaluateAll((buttons) => buttons.map((button) => button.dataset.id).sort()),
    ids.sort()
  );
  assert.ok(
    await page
      .locator('button svg')
      .evaluateAll((icons) => icons.every((icon) => icon.ariaHidden === 'true' && icon.getBBox().width > 0))
  );
  for (const width of [320, 390, 768, 1280]) await checkLayout(page, width);

  if (!forced) await checkKeyboard(page, catalog);

  const minimum = [Infinity, Infinity, Infinity];
  async function tabTo(selector) {
    await page.keyboard.press('Tab');
    const active = page.locator(':focus-visible');
    assert.equal(await active.count(), 1);
    assert.ok(
      await active.evaluate((el, selector) => {
        const css = getComputedStyle(el);
        return (
          el.matches(selector) &&
          css.outlineStyle === 'solid' &&
          css.outlineColor !== 'rgba(0, 0, 0, 0)' &&
          parseFloat(css.outlineWidth) >= 3 &&
          parseFloat(css.outlineOffset) >= 5
        );
      }, selector),
      'Visible keyboard focus on ' + selector
    );
    if (!forced) {
      const ratios = await page.evaluate(measureContrast);
      ratios.forEach((value, i) => {
        minimum[i] = Math.min(minimum[i], value);
      });
    }
  }

  await page.focus('#language');
  await tabTo('#large');
  await tabTo('#contrast');
  await tabTo('#settings');
  await page.keyboard.press('Enter');
  await tabTo('#motion');
  await tabTo('#save-settings');
  await tabTo('#reset-settings');
  await checkLayout(page, 320);
  await page.focus('#settings');
  await page.keyboard.press('Space');
  await tabTo('#pair');
  await tabTo('#choice-music');
  await page.keyboard.press('Space');
  await page.locator('#turn:focus').waitFor();
  await checkTurn(page, catalog, 'reviewing:music');
  assert.ok(
    await page.locator('#choice-music').evaluate((el) => getComputedStyle(el, '::before').borderBottomWidth !== '0px')
  );
  await tabTo('#confirm');
  await tabTo('#correct');
  await page.keyboard.press('Enter');
  await page.locator('#choice-music:focus').waitFor();
  for (const id of ['photos', 'water', 'rest', 'yes', 'no']) await tabTo('#choice-' + id);
  await page.keyboard.press('Space');
  await page.locator('#turn:focus').waitFor();
  await checkTurn(page, catalog, 'reviewing:no');
  await page.selectOption('#language', other.locale);
  await checkLanguage(page, other);
  await checkTurn(page, other, 'reviewing:no');
  assert.equal(await page.getByRole('status').textContent(), other.ui.review + ' ' + other.messages.no.text);
  await page.focus('#choice-no');
  await tabTo('#choice-something_else');
  await tabTo('#choice-more_time');
  await page.keyboard.press('Space');
  await page.locator('#turn:focus').waitFor();
  await checkTurn(page, other, 'paused:reviewing:no');
  assert.equal(
    await page.locator('#choice-more_time').evaluate((el) => getComputedStyle(el).textDecorationStyle),
    'double'
  );
  await page.selectOption('#language', locale);
  await checkLanguage(page, catalog);
  await checkTurn(page, catalog, 'paused:reviewing:no');
  assert.equal(await page.getByRole('status').textContent(), catalog.messages.more_time.text);
  const resumeSize = () => page.locator('#resume').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const size = await resumeSize();
  await page.click('#contrast');
  await page.click('#large');
  assert.equal(await page.locator('html').getAttribute('data-ov-contrast'), 'high');
  assert.equal(await resumeSize(), 2 * size);
  await page.focus('#choice-more_time');
  await tabTo('#resume');
  for (const width of [1280, 768, 390, 320]) await checkLayout(page, width);
  await page.keyboard.press('Enter');
  await page.locator('#choice-something_else:focus').waitFor();
  await checkTurn(page, catalog, 'reviewing:no');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.locator(':focus-visible').getAttribute('data-id'), 'no');
  await page.focus('#choice-more_time');
  await tabTo('#confirm');
  await page.keyboard.press('Space');
  await page.locator('#turn:focus').waitFor();
  await checkTurn(page, catalog, 'showing:no');
  await checkLayout(page, 320);
  await page.selectOption('#language', other.locale);
  await checkTurn(page, other, 'showing:no');
  await page.selectOption('#language', locale);
  await page.focus('#correct');
  await tabTo('#reset');
  await page.keyboard.press('Space');
  await page.locator('#choice-no:focus').waitFor();
  await checkTurn(page, catalog, 'choosing');
  if (!forced) {
    console.log(
      locale,
      'minimum contrast (text, indicator, focus)',
      minimum.map((n) => n.toFixed(2))
    );
    assert.ok(minimum.every(Number.isFinite) && minimum[0] >= 4.5 && minimum[1] >= 3 && minimum[2] >= 3);
    await checkLayout(page, 1280);
    await page.click('#large');
    await replay(page, catalog);
  }
  await page.click('#choice-yes');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await checkTurn(page, catalog, 'choosing');
  assert.equal(await page.getByRole('status').textContent(), '');
  assert.equal(page.url(), address);
  assert.deepEqual(
    await page.evaluate(async () => [
      localStorage.length,
      sessionStorage.length,
      await indexedDB.databases(),
      await caches.keys(),
    ]),
    [0, 0, [], []]
  );
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  assert.deepEqual(errors, []);
  await page.close();
}

async function main() {
  const browser = await chromium.launch(
    process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }
  );
  try {
    console.log('Chromium', browser.version());
    for (const catalog of [pt, en]) {
      await checkBoard(browser, catalog, false);
      await checkBoard(browser, catalog, true);
    }
    await checkPreferences(browser, { loadApp, checkLayout, checkTurn });
    await checkSpeech(browser, loadApp);
    const fallback = await browser.newPage();
    await loadApp(fallback, { blockWasm: true });
    const text = await fallback.innerText('#fallback');
    for (const catalog of [pt, en]) {
      assert.ok(text.includes(catalog.messages.no.text));
      assert.ok(text.includes(catalog.messages.more_time.text));
    }
    await checkLayout(fallback, 320);
    console.log(
      'Bilingual turns, keyboard, accessibility tree, forced colors, reduced motion, 200% text and HTML fallback passed.'
    );
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
