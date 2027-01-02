'use strict';

const assert = require('node:assert/strict');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

async function checkLayout(page) {
  const issues = await page.locator('.library').evaluate((section) => {
    const problems = [];
    if (document.documentElement.scrollWidth > innerWidth) problems.push('horizontal scroll');
    for (const el of section.querySelectorAll(
      'button, .symbol-option, .picture-picker, .card-fields input, .card-fields select'
    )) {
      const box = el.getBoundingClientRect();
      if (
        box.width < 48 ||
        box.height < 48 ||
        box.right > innerWidth ||
        box.left < 0 ||
        el.scrollWidth > el.clientWidth + 1 ||
        el.scrollHeight > el.clientHeight + 1
      ) {
        problems.push(el.id || el.className);
      }
    }
    return problems;
  });
  assert.deepEqual(issues, []);
}

// A fresh, cached board with no speech service. Keep the network disconnected
// for edits, language switches and the final cold start.
module.exports = async function checkEditor(browser, scope) {
  for (const catalog of [pt, en]) {
    const { locale, ui } = catalog;
    const other = catalog === pt ? en : pt;
    const context = await browser.newContext({ locale, hasTouch: true, viewport: { width: 320, height: 740 } });
    context.setDefaultTimeout(8000);
    const errors = [];
    context.on('weberror', (event) => errors.push(event.error().name));
    await context.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined }));
    const page = await context.newPage();
    await page.goto(scope);
    await page.getByText(ui.offline_ready).waitFor();
    await context.setOffline(true);
    page.on('request', (req) => errors.push(req.resourceType()));
    await page.tap('#settings');
    await page.tap('#large');
    await page.tap('#contrast');
    await page.locator('#card-label').waitFor();
    await checkLayout(page);
    const focus = (id) => page.locator('#' + id + ':focus').waitFor();
    const press = (key) => page.keyboard.press(key);

    const label = catalog === pt ? 'Noite' : 'Night';
    const phrase = catalog === pt ? 'Já é noite.' : 'It is night.';
    await page.fill('#card-label', label);
    await page.fill('#card-text', phrase);
    await press('Tab');
    await page.getByRole('radio', { name: ui.symbol_speech_bubble, checked: true }).waitFor();
    await press('ArrowLeft');
    const moon = page.getByRole('radio', { name: ui.symbol_moon, checked: true });
    await moon.waitFor();
    assert.ok(await moon.evaluate((el) => el === document.activeElement));
    await press('Tab');
    await focus('card-picture');
    await press('Tab');
    await focus('review-board');
    await press('Enter');
    await focus('board-preview');
    assert.equal(await page.getAttribute('#board-preview use', 'href'), '#moon');
    await page.getByRole('img', { name: ui.symbol_moon }).waitFor();
    assert.equal(await page.isDisabled('#play-preview'), true);
    assert.equal(await page.locator('#personal-cards').count(), 0);
    await checkLayout(page);
    await page.tap('#revise-card');
    await focus('card-label');
    assert.equal(await page.inputValue('#card-label'), label);
    await moon.waitFor();
    await page.tap('#review-board');
    await page.tap('#save-board');
    await page.getByText(ui.board_saved).waitFor();
    await checkLayout(page);
    await page.tap('#choice-personal-2');
    await page.tap('#confirm');
    await page.locator('#edit_card-2').press('Enter');
    await focus('card-label');
    await page.fill('#card-label', label + ' 2');
    await page.fill('#card-text', phrase + ' 2');
    await page.getByText(ui.symbol_clock, { exact: true }).tap();
    await page.selectOption('#language', other.locale);
    assert.equal(await page.innerText('#card-heading'), other.ui.edit_card);
    assert.equal(await page.getAttribute('#card-text', 'lang'), locale);
    await page.tap('#review-board');
    assert.equal(await page.innerText('#board-preview p'), phrase + ' 2');
    assert.equal(await page.getAttribute('#board-preview use', 'href'), '#clock');
    await page.tap('#save-board');
    await page.getByText(other.ui.board_saved).waitFor();
    assert.equal(await page.innerText('#sentence'), phrase, 'Editing must not interrupt the turn');
    await page.tap('#back-board');
    await focus('turn');
    assert.equal(await page.getAttribute('#settings', 'aria-expanded'), 'false');
    await page.tap('#correct');
    await focus('choice-personal-2');
    assert.equal(await page.innerText('#choice-personal-2'), label + ' 2');

    await page.tap('#settings');
    await page.tap('#duplicate_card-2');
    await focus('card-label');
    assert.equal(await page.inputValue('#card-text'), phrase + ' 2');
    await page.getByRole('radio', { name: other.ui.symbol_clock, checked: true }).waitFor();
    await page.fill('#card-label', label + ' 3');
    await page.tap('#review-board');
    await page.tap('#save-board');
    await page.locator('#choice-personal-3').waitFor();
    assert.equal(await page.innerText('#choice-personal-2'), label + ' 2');
    await page.locator('#remove_card-2').press('Enter');
    await focus('board-preview');
    assert.equal(await page.innerText('#board-preview h3'), other.ui.remove_question);
    await page.locator('#cancel-board').press('Space');
    await focus('remove_card-2');
    assert.equal(await page.locator('#personal-cards button').count(), 2);
    await page.tap('#choice-personal-3');
    await page.tap('#remove_card-3');
    await page.tap('#save-board');
    await page.getByText(other.ui.board_saved).waitFor();
    assert.equal(await page.innerText('#sentence'), phrase + ' 2');
    await page.tap('#reset');
    await page.locator('#choice-personal-3').waitFor({ state: 'detached' });
    await focus('choice-no');
    assert.equal(await page.locator('#personal-cards button').count(), 1);
    await page.tap('#edit_card-2');
    await page.fill('#card-text', 'Discard');
    await page.tap('#discard-card');
    await focus('edit_card-2');
    await page.tap('#back-board');
    await focus('question');
    await page.close();

    const cold = await context.newPage();
    await cold.goto(scope);
    await cold.locator('#choice-personal-2').waitFor();
    assert.equal(await cold.locator('#personal-cards button').count(), 1);
    assert.equal(await cold.getAttribute('#choice-personal-2 use', 'href'), '#clock');
    await cold.tap('#choice-personal-2');
    assert.equal(await cold.innerText('#sentence'), phrase + ' 2');
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('Bilingual card editing, keyboard, touch, focus, 200% text and offline reopening passed.');
};

module.exports.checkLayout = checkLayout;
