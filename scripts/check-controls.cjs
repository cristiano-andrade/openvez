'use strict';

// Run with Playwright Core and a local Chrome or Chromium. See apps/web/README.md.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

// Compare the rendered colors, including overrides in high contrast mode.
function measureContrast() {
  function luminance(color) {
    const [r, g, b] = color.match(/[\d.]+/g).map(channel => {
      const c = Number(channel) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function ratio(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function background(el) {
    const color = getComputedStyle(el).backgroundColor;
    return color === 'rgba(0, 0, 0, 0)' ? background(el.parentElement) : color;
  }

  const text = [], edges = [], focus = [];
  for (const el of document.querySelectorAll('button, select, h1, h2, .eyebrow, #status, #sentence')) {
    const style = getComputedStyle(el);
    const inside = background(el), outside = background(el.parentElement);
    text.push(ratio(style.color, inside));
    if (parseFloat(style.borderWidth) && style.borderColor !== 'rgba(0, 0, 0, 0)') {
      edges.push(ratio(style.borderColor, outside));
      if (style.borderColor !== inside) edges.push(ratio(style.borderColor, inside));
    }
    if (el.matches(':focus-visible')) focus.push(ratio(style.outlineColor, outside));
    if (el.matches('.talk-card[aria-pressed="true"]')) {
      const disc = getComputedStyle(el, '::after');
      edges.push(ratio(disc.borderColor, inside),
        ratio(getComputedStyle(el, '::before').borderBottomColor, disc.backgroundColor));
    }
  }
  return [Math.min(...text), Math.min(...edges), Math.min(...focus)];
}

async function checkLayout(page, width) {
  await page.setViewportSize({ width, height: 800 });
  const problems = await page.evaluate(() => {
    const failures = [];
    if (document.documentElement.scrollWidth > innerWidth) failures.push('horizontal scroll');
    for (const el of document.querySelectorAll('button, select, output, h1, h2')) {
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

async function checkPreview(browser, catalog, forced) {
  const { locale, messages, ui } = catalog;
  const page = await browser.newPage({
    forcedColors: forced ? 'active' : 'none', reducedMotion: 'reduce'
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.name));
  await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined }));

  // Serve the checkout directly from disk. Exercise system fonts in the forced-colors run.
  const origin = 'http://127.0.0.1';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || !/^\/(apps\/web|docs\/brand|docs\/architecture\/examples)\//.test(url.pathname)) {
      errors.push('unexpected resource');
      return route.abort();
    }
    if (forced && route.request().resourceType() === 'font') return route.abort();
    return route.fulfill({ path: join(__dirname, '..', url.pathname) });
  });
  await page.goto(origin + '/apps/web/preview/index.html');
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() =>
    document.fonts.check('700 24px Nunito') && document.fonts.check('700 17px "DM Sans"'));
  assert.equal(fonts, !forced);
  assert.deepEqual(errors, []);
  await page.unrouteAll({ behavior: 'wait' });
  await page.context().setOffline(true);
  page.on('request', () => errors.push('request during interaction'));
  assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
  await page.selectOption('#language', locale);
  assert.equal(await page.locator('html').getAttribute('lang'), locale);
  for (const { label } of Object.values(messages)) {
    assert.equal(await page.getByRole('button', { name: label, exact: true }).count(), 1);
  }
  assert.ok(await page.getByRole('button', { name: ui.play }).isDisabled());
  assert.equal(await page.locator('button:disabled').evaluate(el => getComputedStyle(el).borderStyle), 'dashed');
  assert.ok(await page.locator('button svg').evaluateAll(icons =>
    icons.every(icon => icon.ariaHidden === 'true' && icon.getBBox().width > 0)));
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  for (const width of [320, 390, 768, 1280]) await checkLayout(page, width);

  const minimum = [Infinity, Infinity, Infinity];
  async function tabTo(selector) {
    await page.keyboard.press('Tab');
    const active = page.locator(':focus-visible');
    assert.equal(await active.count(), 1);
    assert.ok(await active.evaluate((el, selector) => {
      const css = getComputedStyle(el);
      return el.matches(selector) && css.outlineStyle === 'solid' &&
        css.outlineColor !== 'rgba(0, 0, 0, 0)' &&
        parseFloat(css.outlineWidth) >= 3 && parseFloat(css.outlineOffset) >= 5;
    }, selector), 'Visible keyboard focus on ' + selector);
    if (!forced) {
      const ratios = await page.evaluate(measureContrast);
      ratios.forEach((value, i) => { minimum[i] = Math.min(minimum[i], value); });
    }
  }

  await page.focus('#language');
  await tabTo('#large');
  await tabTo('#contrast');
  await tabTo('[data-id="music"]');
  assert.ok(await page.locator(':focus').evaluate(el =>
    getComputedStyle(el, '::before').borderBottomWidth !== '0px'));
  for (const id of ['photos', 'water', 'rest', 'yes', 'no', 'something_else', 'more_time']) {
    await tabTo('[data-id="' + id + '"]');
    if (id === 'water' || id === 'no') {
      await page.keyboard.press(id === 'water' ? 'Enter' : 'Space');
      assert.equal(await page.locator('#sentence').innerText(), messages[id].text);
      assert.equal(await page.locator(':focus').getAttribute('aria-pressed'), 'true');
    }
  }
  await page.keyboard.press('Space');
  assert.equal(await page.locator('.talk-paused').innerText(), locale === 'en' ? 'Paused' : 'Em pausa');
  assert.equal(await page.locator(':focus').evaluate(el => getComputedStyle(el).textDecorationStyle), 'double');
  assert.equal(await page.locator('#sentence').innerText(), messages.more_time.text);
  await tabTo('#reset');
  const resumeSize = () => page.locator('#reset span').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  const size = await resumeSize();
  await page.click('#contrast');
  await page.click('#large');
  assert.equal(await page.locator('html').getAttribute('data-ov-contrast'), 'high');
  assert.equal(await resumeSize(), 2 * size);
  await page.focus('[data-id="more_time"]');
  await tabTo('#reset');
  assert.equal(await page.locator(':focus').innerText(), ui.resume);
  for (const width of [1280, 768, 390, 320]) await checkLayout(page, width);
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#sentence').innerText(), messages.no.text);
  assert.equal(await page.locator(':focus').getAttribute('data-id'), 'no');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.locator(':focus-visible').getAttribute('data-id'), 'yes');
  await page.focus('[data-id="more_time"]');
  await tabTo('#reset');
  await page.keyboard.press('Space');
  assert.equal(await page.locator('[data-id][aria-pressed="true"]').count(), 0);
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  assert.deepEqual(errors, []);
  if (!forced) {
    console.log(locale, 'minimum contrast (text, indicator, focus)', minimum.map(n => n.toFixed(2)));
    assert.ok(minimum.every(Number.isFinite) && minimum[0] >= 4.5 && minimum[1] >= 3 && minimum[2] >= 3);
  }
  await page.close();
}

async function main() {
  const browser = await chromium.launch(process.env.CHROME_BIN
    ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' });
  try {
    console.log('Chromium', browser.version());
    for (const catalog of [pt, en]) {
      await checkPreview(browser, catalog, false);
      await checkPreview(browser, catalog, true);
    }
    console.log('Controls passed with keyboard, forced colors, reduced motion and 200% text.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
