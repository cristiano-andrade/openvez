'use strict';

const assert = require('node:assert/strict');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

// Inspect every store and row, including keys. Seed bad rows only in an existing database.
async function storage(seed) {
  const databases = await indexedDB.databases();
  const result = [localStorage.length, sessionStorage.length, await caches.keys(), databases];
  if (databases.length === 0) return result;
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('openvez-talk-preferences', 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const transaction = db.transaction('settings', 'readwrite');
    const settings = transaction.objectStore('settings');
    if (seed !== undefined) settings.put(seed, 'display');
    const keys = settings.getAllKeys(),
      values = settings.getAll();
    await new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error);
    });
    return [...result, [...db.objectStoreNames], keys.result, values.result];
  } finally {
    db.close();
  }
}

const empty = [0, 0, [], []];
const persisted = [0, 0, [], [{ name: 'openvez-talk-preferences', version: 1 }], ['settings']];
const saved = { locale: 'en', largeText: true, highContrast: true, reduceMotion: true };

async function checkDisplay(page, locale, enabled) {
  assert.equal(await page.inputValue('#language'), locale);
  assert.deepEqual(
    await page.evaluate(() => {
      const root = document.documentElement;
      return [
        root.lang,
        root.hasAttribute('data-large'),
        root.dataset.ovContrast,
        root.hasAttribute('data-reduce-motion'),
      ];
    }),
    [locale, enabled, enabled ? 'high' : 'normal', enabled]
  );
  for (const id of ['large', 'contrast', 'motion']) {
    assert.equal(await page.getAttribute('#' + id, 'aria-pressed'), String(enabled));
  }
}

async function confirmWithKeyboard(page, catalog, checkTurn) {
  await page.focus('#choice-water');
  await page.keyboard.press('Space');
  await checkTurn(page, catalog, 'reviewing:water');
  await page.keyboard.press('Tab');
  assert.equal(await page.getAttribute(':focus-visible', 'id'), 'confirm');
  await page.keyboard.press('Enter');
  await checkTurn(page, catalog, 'showing:water');
}

module.exports = async function checkPreferences(browser, { loadApp, checkLayout, checkTurn }) {
  const errors = [];
  async function openPage(locale, simulate) {
    const page = await browser.newPage({ locale, reducedMotion: 'no-preference' });
    page.on('pageerror', (error) => errors.push(error.name));
    await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined }));
    if (simulate) await page.addInitScript(simulate);
    await loadApp(page);
    await page.click('#settings');
    return page;
  }

  // A supported browser language wins on reset. Otherwise use the board default.
  for (const [browserLocale, initial, chosen] of [
    ['en-US', en, pt],
    ['es-ES', pt, en],
  ]) {
    const page = await openPage(browserLocale);
    await checkDisplay(page, initial.locale, false);
    await page.selectOption('#language', chosen.locale);
    await page.click('#large');
    await page.click('#contrast');
    await page.focus('#settings');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await checkDisplay(page, chosen.locale, true);
    assert.equal(await page.locator('#large').evaluate((el) => getComputedStyle(el).transitionDuration), '0s');
    for (const width of [320, 390, 1280]) await checkLayout(page, width);
    assert.deepEqual(await page.evaluate(storage), empty);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.getByText(chosen.ui.settings_saved).waitFor();
    const expected = [...persisted, ['display'], [{ ...saved, locale: chosen.locale }]];
    assert.deepEqual(await page.evaluate(storage), expected);

    await confirmWithKeyboard(page, chosen, checkTurn);
    // Saving while a message is on screen must still write only display values.
    await page.click('#contrast');
    await page.click('#save-settings');
    await page.getByText(chosen.ui.settings_saved).waitFor();
    assert.deepEqual(await page.evaluate(storage), [
      ...persisted,
      ['display'],
      [{ ...saved, locale: chosen.locale, highContrast: false }],
    ]);
    await page.click('#contrast');
    await page.click('#save-settings');
    await page.getByText(chosen.ui.settings_saved).waitFor();
    await page.click('#large'); // Unsaved edits last for this visit only.
    assert.deepEqual(await page.evaluate(storage), expected);
    await loadApp(page);
    await page.locator('html[data-large]').waitFor();
    await page.click('#settings');
    await checkDisplay(page, chosen.locale, true);
    await checkTurn(page, chosen, 'choosing');
    assert.deepEqual(await page.evaluate(storage), expected);

    await page.click('#choice-no');
    await page.click('#reset-settings');
    await page.getByText(initial.ui.settings_reset).waitFor();
    await checkDisplay(page, initial.locale, false);
    await checkTurn(page, initial, 'reviewing:no');
    assert.deepEqual(await page.evaluate(storage), [...persisted, [], []]);
    await loadApp(page);
    await page.click('#settings');
    await checkDisplay(page, initial.locale, false);
    await checkTurn(page, initial, 'choosing');
    assert.deepEqual(await page.evaluate(storage), [...persisted, [], []]);
    await page.close();
  }

  // Standalone boards must ignore unrelated localStorage on the host.
  const standalone = await openPage('pt-BR', () => {
    localStorage.setItem('ov-lang', 'en');
    localStorage.setItem('ov-contrast', '1');
    localStorage.setItem('ov-level', '8');
    localStorage.setItem('ov-quiet', '1');
  });
  await checkDisplay(standalone, 'pt-BR', false);
  await standalone.close();

  const page = await openPage('pt-BR');
  await page.click('#save-settings');
  await page.getByText(pt.ui.settings_saved).waitFor();
  const intermediate = { locale: 'en', textLevel: 2, highContrast: true, reduceMotion: true };
  for (const malformed of [
    null,
    { ...intermediate, textLevel: '2' },
    { ...intermediate, textLevel: 9 },
    { ...saved, textLevel: 2 },
    { ...saved, locale: 'de' },
    { ...saved, highContrast: 1 },
    { ...saved, messageId: 'water' },
  ]) {
    await page.evaluate(storage, malformed);
    await loadApp(page);
    await page.click('#settings');
    await checkDisplay(page, pt.locale, false);
    await confirmWithKeyboard(page, pt, checkTurn);
  }
  // Deliver an old read after the user has already changed the display.
  await page.evaluate(storage, saved);
  await page.addInitScript(() => {
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (...args) {
      this.transaction.addEventListener(
        'complete',
        (event) => {
          event.stopImmediatePropagation();
          window.finishRead = () => this.transaction.oncomplete();
        },
        { once: true }
      );
      return get.apply(this, args);
    };
  });
  await loadApp(page);
  await page.waitForFunction(() => !!window.finishRead);
  await page.click('#settings');
  await page.click('#motion');
  await page.evaluate(() => window.finishRead());
  await confirmWithKeyboard(page, pt, checkTurn);
  assert.equal(await page.getAttribute('#motion', 'aria-pressed'), 'true');
  assert.equal(await page.getAttribute('#large', 'aria-pressed'), 'false');

  // A failed deletion must not be reported as a successful reset.
  await page.evaluate(() => {
    IDBObjectStore.prototype.delete = function () {
      this.transaction.abort();
    };
  });
  await page.click('#reset-settings');
  await page.getByText(pt.ui.reset_failed).waitFor();
  await checkDisplay(page, pt.locale, false);
  assert.deepEqual(await page.evaluate(storage), [...persisted, ['display'], [saved]]);
  await page.close();

  for (const simulate of [
    () =>
      Object.defineProperty(window, 'indexedDB', {
        get() {
          throw new DOMException('Denied', 'SecurityError');
        },
      }),
    () => {
      // Deliver a blocked event, then let the original open finish.
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (...args) {
        const request = open.apply(this, args);
        queueMicrotask(() => request.dispatchEvent(new Event('blocked')));
        return request;
      };
    },
    () => {
      const create = IDBDatabase.prototype.createObjectStore;
      IDBDatabase.prototype.createObjectStore = function (...args) {
        const store = create.apply(this, args);
        store.transaction.abort();
        return store;
      };
    },
    () => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        const request = put.apply(this, args);
        this.transaction.abort();
        return request;
      };
    },
  ]) {
    const offline = await openPage('en-US', simulate);
    await checkDisplay(offline, en.locale, false);
    await offline.selectOption('#language', pt.locale);
    await offline.click('#large');
    await offline.click('#save-settings');
    await offline.getByText(pt.ui.settings_unavailable).waitFor();
    assert.equal(await offline.getAttribute('#large', 'aria-pressed'), 'true');
    await confirmWithKeyboard(offline, pt, checkTurn);
    await offline.close();
  }
  assert.deepEqual(errors, []);
  console.log('Opt-in preferences, storage contents, reload, reset and memory fallback passed.');
};
