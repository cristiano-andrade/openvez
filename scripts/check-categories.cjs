'use strict';

const assert = require('node:assert/strict');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');
const { checkLayout } = require('./check-editor.cjs');

module.exports = async function checkCategories(browser, scope) {
  for (const { locale, ui } of [pt, en]) {
    const context = await browser.newContext({ locale, hasTouch: true, viewport: { width: 320, height: 740 } });
    context.setDefaultTimeout(8000);
    const errors = [];
    context.on('weberror', (event) => errors.push(event.error().name));
    await context.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined }));
    const page = await context.newPage();
    await page.goto(scope);
    await page.getByText(ui.offline_ready).waitFor();
    await context.setOffline(true);
    const unexpectedRequest = (req) => errors.push(req.resourceType());
    page.on('request', unexpectedRequest);
    const session = await context.newCDPSession(page);
    const accessible = async (role, name) => {
      const { nodes } = await session.send('Accessibility.getFullAXTree');
      assert.ok(
        nodes.some((n) => !n.ignored && n.role.value === role && n.name?.value === name),
        role + ' ' + name
      );
    };
    const focus = (id) => page.locator('#' + id + ':focus').waitFor();
    const press = (key) => page.keyboard.press(key);
    const enter = (id) => page.locator('#' + id).press('Enter');
    const order = () => page.locator('#personal-cards button').evaluateAll((nodes) => nodes.map((n) => n.id));
    const save = async () => {
      await focus('board-preview');
      await press('Tab');
      await focus('save-board');
      await press('Enter');
      await focus('groups-heading');
      await page.getByText(ui.board_saved).waitFor();
    };
    const add = async (label, category) => {
      if (category) await page.selectOption('#card-category', category);
      await page.fill('#card-label', label);
      await page.fill('#card-text', label + '.');
      await page.tap('#review-board');
      await page.tap('#save-board');
      await page.getByText(ui.board_saved).waitFor();
    };

    await page.tap('#settings');
    await page.tap('#large');
    await page.tap('#save-settings');
    await page.getByText(ui.settings_saved).waitFor();
    await add('A');
    await add('B');
    await enter('organize-cards');
    await focus('groups-heading');
    assert.equal(await page.isDisabled('#remove-category-1'), true);
    await checkLayout(page);
    await press('Tab');
    await focus('new-category');
    await press('Space');
    await focus('category-name');
    await enter('review-layout');
    await page.getByText(ui.category_invalid).waitFor();
    await page.locator('#category-name').pressSequentially('CD');
    await press('Tab');
    await press('Enter');
    await focus('board-preview');
    assert.deepEqual(await page.locator('#board-preview h4').allTextContents(), [ui.personal, 'CD']);
    await page.tap('#revise-layout');
    await focus('category-name');
    assert.equal(await page.inputValue('#category-name'), 'CD');
    await enter('review-layout');
    await save();
    await page.tap('#rename-category-4');
    await page.fill('#category-name', 'C');
    await page.tap('#review-layout');
    await page.tap('#save-board');
    await page.getByText(ui.board_saved).waitFor();
    assert.equal(await page.innerText('#group-4'), 'C');
    await checkLayout(page);

    // Reorder with only the keyboard. Preview and cancel leave the live board untouched.
    await enter('choice-personal-3');
    await enter('confirm');
    await accessible('button', ui.move_card + ' · ' + ui.personal + ' · 2. B');
    await enter('move-card-3');
    await focus('layout-heading');
    await press('Tab');
    await focus('move-destination');
    await accessible('combobox', ui.destination);
    await accessible('combobox', ui.position);
    await press('Tab');
    await focus('move-position');
    assert.equal(await page.inputValue('#move-position'), '2');
    await press('ArrowUp');
    await press('Tab');
    await press('Enter');
    await focus('board-preview');
    assert.deepEqual(await page.locator('#board-preview strong').allTextContents(), ['B', 'A']);
    assert.deepEqual(await order(), ['choice-personal-2', 'choice-personal-3']);
    await enter('cancel-board');
    await focus('move-card-3');
    await press('Space');
    await page.locator('#move-position').press('Home');
    await enter('review-layout');
    await save();
    assert.equal(await page.innerText('#sentence'), 'B.');
    assert.deepEqual(await order(), ['choice-personal-2', 'choice-personal-3']);
    await enter('correct');
    await page.locator('#choice-personal-3:first-child').waitFor();
    await focus('choice-personal-3');
    assert.deepEqual(await order(), ['choice-personal-3', 'choice-personal-2']);

    // Put the last card in the empty group, then move its sibling after it.
    for (const [id, position] of [
      [2, '1'],
      [3, '2'],
    ]) {
      await page.tap('#move-card-' + id);
      await page.selectOption('#move-destination', '4');
      await page.selectOption('#move-position', position);
      await checkLayout(page);
      await page.tap('#review-layout');
      await page.tap('#save-board');
      await page.getByText(ui.board_saved).waitFor();
    }
    assert.deepEqual(await page.locator('#personal-cards h2').allTextContents(), ['C']);
    assert.deepEqual(await order(), ['choice-personal-2', 'choice-personal-3']);
    await page.tap('#close-groups');
    await add('D', '4');
    assert.equal(await page.locator('[aria-labelledby="category-4"] button').count(), 3);
    await page.tap('#organize-cards');
    await page.tap('#remove-category-4');
    await page.tap('#review-layout');
    await page.locator('#board-notice').filter({ hasText: ui.pick_category }).waitFor();
    await page.selectOption('#move-destination', '1');
    await page.tap('#review-layout');
    await focus('board-preview');
    await accessible('group', ui.remove_category + ' · C');
    await checkLayout(page);
    await save();
    assert.equal(await page.innerText('#personal-cards h2'), ui.personal);
    const ids = ['choice-personal-2', 'choice-personal-3', 'choice-personal-5'];
    assert.deepEqual(await order(), ids);
    assert.deepEqual(errors, []);

    // Reload reads the app shell from the service worker.
    page.off('request', unexpectedRequest);
    await page.reload();
    await page.locator('html[data-large] #choice-personal-5').waitFor();
    page.on('request', unexpectedRequest);
    await page.tap('#settings');
    await enter('organize-cards');
    await enter('undo-deletion');
    await focus('board-preview');
    await checkLayout(page);
    assert.deepEqual(await page.locator('#board-preview h4').allTextContents(), [ui.personal, 'C']);
    assert.equal(await page.innerText('#personal-cards h2'), ui.personal);
    await save();
    assert.equal(await page.locator('#undo-deletion').count(), 0);
    assert.deepEqual(await order(), ids);
    assert.equal(await page.innerText('#personal-cards h2'), 'C');
    await accessible('group', 'C');
    await enter('remove-category-1');
    await focus('layout-heading');
    assert.equal(await page.locator('#move-destination').count(), 0);
    await enter('review-layout');
    await save();
    assert.deepEqual(await order(), ids);
    await page.tap('#back-board');
    await page.tap('#choice-personal-5');
    await page.tap('#choice-more_time');
    await page.tap('#resume');
    await page.tap('#confirm');
    assert.equal(await page.innerText('#sentence'), 'D.');
    await page.tap('#choice-no');
    await page.tap('#confirm');
    await page.tap('#correct');
    await focus('choice-no');
    await page.tap('#settings');
    await page.tap('#close-groups');
    await page.tap('#reset-board');
    await page.tap('#save-board');
    await page.getByText(ui.board_reset).waitFor();
    assert.equal(await page.locator('#personal-cards').count(), 0);
    await page.locator('#choice-water').waitFor();
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log(
    'Offline categories, keyboard and touch order, deletion recovery and 200% text passed in both languages.'
  );
};
