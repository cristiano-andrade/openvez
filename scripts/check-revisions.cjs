'use strict';

const assert = require('node:assert/strict');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

// Read the entire store, including keys. Damage a row only in the test profile.
async function records(damage) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('openvez-talk-boards', 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const tx = db.transaction('revisions', 'readwrite');
    const store = tx.objectStore('revisions');
    const keys = store.getAllKeys();
    const rows = store.getAll();
    keys.onsuccess = () => {
      if (damage) store.put('{"broken":', keys.result.at(-1));
    };
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
    return [keys.result, rows.result];
  } finally {
    db.close();
  }
}

async function preview(page, label, text) {
  await page.fill('#card-label', label);
  await page.fill('#card-text', text);
  await page.locator('#review-board').press('Enter');
  await page.locator('#board-preview:focus').waitFor();
  assert.equal(await page.innerText('#board-preview strong'), label);
  assert.equal(await page.innerText('#board-preview p'), text);
  await page.keyboard.press('Tab');
  assert.equal(await page.getAttribute(':focus', 'id'), 'save-board');
}

module.exports = async function checkRevisions(browser, scope) {
  for (const catalog of [en, pt]) {
    const { locale, ui } = catalog;
    const context = await browser.newContext({ locale, viewport: { width: 360, height: 740 } });
    context.setDefaultTimeout(9000);
    const errors = [];
    context.on('weberror', (e) => errors.push(e.error().name));
    await context.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined }));
    async function visit() {
      const page = await context.newPage();
      await page.goto(scope);
      await page.getByText(ui.offline_ready).waitFor();
      await page.click('#settings');
      await page.locator('#card-label').waitFor();
      return page;
    }
    const first = await visit();
    await context.setOffline(true);
    const second = await visit();
    const [label, text] = locale === 'en' ? ['Pencil', 'A pencil, please.'] : ['Lápis', 'Um lápis, por favor.'];
    await first.bringToFront();
    await preview(first, label, text);
    await first.click('#cancel-board');
    await preview(first, label, text);
    await second.bringToFront();
    await preview(second, 'B', 'B.');
    assert.deepEqual(await first.evaluate(() => indexedDB.databases()), []);

    // Both tabs reviewed the same initial version. Only the first may commit it.
    await first.bringToFront();
    await first.keyboard.press('Enter');
    await first.getByText(ui.board_saved).waitFor();
    await second.bringToFront();
    await second.click('#save-board');
    await second.getByText(ui.board_conflict).waitFor();
    assert.equal(await second.innerText('#board-preview p'), 'B.');
    await second.click('#reload-board');
    await second.getByRole('button', { name: label, exact: true }).waitFor();
    await first.bringToFront();
    const initial = await first.evaluate(records);
    const doc = JSON.parse(initial[1][0]);
    assert.deepEqual(doc, {
      schema_version: 1,
      default_locale: locale,
      categories: [{ id: 1, labels: [pt, en].map((c) => ({ locale: c.locale, label: c.ui.personal })) }],
      cards: [{ id: 2, category_id: 1, icon: 'speech_bubble', translations: [{ locale, label, text }] }],
    });

    await first.click('#choice-personal-2');
    await first.click('#choice-more_time');
    await first.click('#resume');
    await first.click('#confirm');
    assert.equal(await first.innerText('#sentence'), text);
    assert.equal(await first.isDisabled('#audio'), true);
    assert.equal(await first.locator('#send').count(), 0);
    await first.click('#large');
    await first.click('#save-settings');
    await first.getByText(ui.settings_saved).waitFor();
    assert.deepEqual(await first.evaluate(records), initial);

    await preview(first, 'C', 'C.');
    // Exercise a synchronous quota exception and a rollback after a successful request.
    for (const failure of ['quota', 'abort']) {
      await first.evaluate((mode) => {
        const add = IDBObjectStore.prototype.add;
        IDBObjectStore.prototype.add = function (...args) {
          if (this.name !== 'revisions') return add.apply(this, args);
          IDBObjectStore.prototype.add = add;
          if (mode === 'quota') throw new DOMException('Full', 'QuotaExceededError');
          const request = add.apply(this, args);
          request.addEventListener('success', () => this.transaction.abort());
          return request;
        };
      }, failure);
      await first.click('#save-board');
      await first.getByText(failure === 'quota' ? ui.board_quota : ui.board_failed).waitFor();
      assert.deepEqual(await first.evaluate(records), initial);
      assert.equal(await first.innerText('#sentence'), text);
    }
    await first.click('#save-board');
    await first.getByText(ui.board_saved).waitFor();
    assert.equal(await first.locator('#personal-cards button').count(), 1);
    await first.click('#correct');
    await first.locator('#choice-personal-3').waitFor();
    assert.equal(await first.getAttribute(':focus', 'id'), 'choice-personal-2');
    const latest = await first.evaluate(records);
    assert.equal(latest[1].length, 2);
    assert.equal(latest[1][0], initial[1][0]);
    assert.deepEqual(
      JSON.parse(latest[1][1]).cards.map((c) => c.id),
      [2, 3]
    );
    await second.bringToFront();
    await second.click('#reset-board');
    await second.click('#save-board');
    await second.getByText(ui.board_conflict).waitFor();
    assert.deepEqual(await second.evaluate(records), latest);
    await second.close();
    await first.click('#choice-no');
    await first.click('#confirm');
    await first.close();

    // All windows closed. Reopen from the worker with no network or turn.
    const cold = await visit();
    await cold.locator('html[data-large] #choice-personal-3').waitFor();
    assert.equal(await cold.locator('#turn').count(), 0);
    assert.deepEqual(await cold.evaluate(records, true), latest);
    await cold.close();
    const recovery = await visit();
    await recovery.getByText(ui.board_recovered).waitFor();
    assert.equal(await recovery.innerText('#choice-personal-2'), label);
    assert.equal(await recovery.locator('#choice-personal-3').count(), 0);
    await recovery.locator('#choice-personal-2').press('Enter');
    await recovery.locator('#confirm').press('Enter');
    await recovery.click('#reset-board');
    await recovery.click('#cancel-board');
    assert.equal(await recovery.innerText('#sentence'), text);
    await recovery.click('#reset-board');
    await recovery.click('#save-board');
    await recovery.getByText(ui.board_reset).waitFor();
    assert.deepEqual((await recovery.evaluate(records))[1], [null]);
    assert.equal(await recovery.innerText('#sentence'), text);
    await recovery.locator('#back-board').press('Enter');
    await recovery.locator('#correct').press('Enter');
    await recovery.locator('#personal-cards').waitFor({ state: 'detached' });
    assert.equal(await recovery.evaluate(() => document.activeElement.id), 'choice-no');
    assert.equal(await recovery.locator('#turn').count(), 0);
    await recovery.close();
    const reset = await visit();
    assert.equal(await reset.locator('#personal-cards').count(), 0);
    assert.equal(await reset.getAttribute('#large', 'aria-pressed'), 'true');
    await reset.click('#choice-no');
    assert.equal(await reset.innerText('#sentence'), catalog.messages.no.text);
    const denied = await context.newPage();
    await denied.addInitScript(() =>
      Object.defineProperty(window, 'indexedDB', {
        get() {
          throw new DOMException('Blocked', 'SecurityError');
        },
      })
    );
    await denied.goto(scope);
    await denied.click('#settings');
    await denied.getByText(ui.board_unavailable).waitFor();
    await denied.click('#choice-no');
    await denied.click('#confirm');
    assert.equal(await denied.innerText('#sentence'), catalog.messages.no.text);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('Offline board revisions, two tabs, rollback, quota, recovery, turn privacy and reset passed.');
};
