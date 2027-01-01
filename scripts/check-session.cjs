'use strict';

const assert = require('node:assert/strict');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

async function checkEmpty(page, scope) {
  assert.equal(page.url(), scope);
  assert.equal(await page.locator('#turn, [data-id][aria-pressed="true"]').count(), 0);
  assert.deepEqual(await page.evaluate(async () => [
    history.state, document.cookie, localStorage.length, sessionStorage.length,
    await indexedDB.databases()
  ]), [null, '', 0, 0, []]);
}

module.exports = async function checkSession(browser, scope, files, checkCache) {
  const outside = new URL('/outside', scope).href;
  for (const catalog of [pt, en]) {
    const { locale, messages, ui } = catalog;
    const profile = await browser.newContext({
      locale, hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }
    });
    profile.setDefaultTimeout(10000);
    const unexpected = [];
    profile.on('request', request => {
      const url = request.url();
      if (url !== scope && url !== outside &&
          !(url.startsWith(scope) && files.has(url.slice(scope.length)))) {
        unexpected.push(request.resourceType());
      }
    });
    await profile.addInitScript(() => {
      Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true });
      window.addEventListener('pageshow', event => { window.restored = event.persisted; });
    });
    let page = await profile.newPage();
    await page.goto(scope);
    await page.getByText(ui.offline_ready).waitFor();
    await page.close();
    await profile.setOffline(true);
    page = await profile.newPage();
    await page.goto(scope);
    await page.getByText(ui.offline_ready).waitFor();
    await page.evaluate(() => document.fonts.ready);
    const cache = await checkCache(page, scope);
    await checkEmpty(page, scope);
    const traffic = [], logs = [];
    const request = event => traffic.push(event.resourceType());
    profile.on('request', request);
    page.on('console', event => logs.push(event.type()));
    page.on('pageerror', error => logs.push(error.name));

    // Start at the first focus stop and use only Tab, Space and Enter.
    for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
    assert.equal(await page.getAttribute(':focus-visible', 'id'), 'choice-water');
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    assert.equal(await page.innerText('#sentence'), messages.water.text);
    assert.equal(await page.innerText('#unavailable'), ui.audio_unavailable);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    assert.equal(await page.getAttribute(':focus-visible', 'id'), 'choice-water');
    await checkEmpty(page, scope);

    await page.tap('#large');
    await page.tap('#choice-no');
    await page.tap('#choice-more_time');
    await page.tap('#resume');
    assert.equal(await page.innerText('#sentence'), messages.no.text);
    await page.tap('#confirm');
    assert.equal(await page.innerText('#status'), ui.showing);
    await page.tap('#reset');
    await checkEmpty(page, scope);
    assert.equal(await checkCache(page, scope), cache);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(traffic, []);
    assert.deepEqual(logs, []);
    profile.off('request', request);

    // Keep an explicit, synthetic speech request active while leaving the page.
    await page.evaluate(locale => {
      window.audioCounts = [0, 0];
      window.SpeechSynthesisUtterance = class {};
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => [{ lang: locale, localService: true }],
        speak: () => audioCounts[0]++,
        cancel: () => audioCounts[1]++
      } });
    }, locale);
    await page.selectOption('#language', catalog === pt ? 'en' : 'pt-BR');
    await page.selectOption('#language', locale);
    await page.tap('#choice-water');
    await page.tap('#confirm');
    await page.tap('#audio');
    assert.deepEqual(await page.evaluate(() => audioCounts), [1, 0]);
    await profile.setOffline(false);
    await page.goto(outside);
    await page.goBack({ waitUntil: 'commit' });
    await page.locator('#language').waitFor();
    assert.ok(await page.evaluate(() => window.restored), 'Expected a real back-forward cache restore');
    assert.deepEqual(await page.evaluate(() => audioCounts), [1, 1]);
    await checkEmpty(page, scope);
    assert.deepEqual(unexpected, []);
    await profile.close();
  }
  console.log('Offline keyboard and touch, storage, network, console and back-forward cache checks passed.');
};
