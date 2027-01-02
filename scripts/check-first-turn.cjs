'use strict';

const assert = require('node:assert/strict');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

async function layout(page) {
  const failures = await page.evaluate(() => {
    const scope = document.querySelector('dialog[open]') || document.documentElement;
    const problems = [];
    if (scope.scrollWidth > scope.clientWidth) problems.push('horizontal scroll');
    for (const el of scope.querySelectorAll('button, a, select, summary, input')) {
      // The entire enclosing label activates each native radio.
      const target = el.closest('.symbol-option') || el;
      const r = target.getBoundingClientRect();
      if (r.height && (r.height < 48 || r.width < 48 || r.left < 0 || r.right > innerWidth)) {
        problems.push(target.id || target.className || target.tagName);
      }
    }
    return problems;
  });
  assert.deepEqual(failures, []);
}

async function checkExamples(page, activate, { ui, messages, locale }) {
  const portuguese = locale === 'pt-BR';
  const personal = portuguese ? 'Eu te amo.' : 'I love you.';
  const cards = await page.locator('main .product').evaluateAll((nodes) =>
    nodes.map((node) => ({
      id: node.dataset.product,
      name: node.querySelector('.prod-name').textContent,
      caption: node.querySelector('.prod-copy').textContent,
    }))
  );
  const examples = new Set();
  for (const { id, name, caption } of cards) {
    await activate('main [data-product="' + id + '"]');
    assert.equal(await page.textContent('dialog h2:focus'), name);
    assert.ok((await page.innerText('dialog .example h3')).trim());
    const example = await page.innerText('dialog .example p');
    assert.ok(example.trim() && !examples.has(example), name);
    examples.add(example);
    const talk = name === 'OpenVez Talk';
    const description = await page.innerText('dialog .example + p');
    assert.ok(description.trim() && description !== example, name);
    assert.equal(await page.locator('dialog [data-demo]').count(), talk ? 1 : 0);
    if (talk) {
      assert.equal(await page.innerText('#catalog .personal-message'), personal);
      assert.ok(description.includes(ui.settings) && description.includes(ui.personal));
      const situation = await page.innerText('#catalog .prod-copy strong');
      assert.match(situation, portuguese ? /pela fala/ : /through speech/);
      assert.match(caption.slice(situation.length), portuguese ? /imagens e palavras/ : /pictures and words/);
      assert.ok(!Object.values(messages).some((message) => message.text === personal));
    } else if (name === 'OpenVez Voice') {
      // The short caption and the dialog must both explain why preserving a voice matters.
      assert.match(caption, portuguese ? /perdendo a voz/ : /Grandpa.*his voice fades/);
      assert.match(example, portuguese ? /perdendo a voz.*netos/ : /losing his voice.*grandchildren/);
      assert.match(description, portuguese ? /autorização dele/ : /his permission/);
    }
    await layout(page);
    await page.keyboard.press('Escape');
  }

  await activate('#poster');
  await activate('dialog summary');
  const captions = await page
    .locator('dialog dl')
    .first()
    .locator('dt')
    .evaluateAll((terms) =>
      Object.fromEntries(terms.map((term) => [term.textContent, term.nextElementSibling.textContent]))
    );
  // Talk has a shorter print caption with the same example of a personal card.
  assert.deepEqual(
    Object.keys(captions),
    cards.map((card) => card.name)
  );
  assert.ok(captions['OpenVez Talk'].includes(personal.slice(0, -1)));
  for (const card of cards) {
    if (card.name !== 'OpenVez Talk') assert.equal(captions[card.name], card.caption);
  }
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({ state: 'hidden' });
}

async function portalChecks(page, catalog, tap) {
  const { messages, ui } = catalog;
  const activate = (selector) => (tap ? page.tap(selector) : page.press(selector, 'Enter'));
  const demo = '.hero [data-demo]';
  const photo = 'dialog [data-choice="photos"]';
  const message = async (status, text) => {
    assert.equal(await page.innerText('#modal-title span'), status);
    assert.equal(await page.innerText('#modal-title strong'), text);
    assert.ok(await page.locator('#modal-title:focus').count());
    await layout(page);
  };
  assert.equal(await page.locator('.hero a, .hero button').count(), 2);
  assert.equal(await page.locator('.hero [data-choice], .hero h2').count(), 0);
  const notice =
    catalog.locale === 'pt-BR'
      ? 'Protótipo no navegador. Sem cadastro ou instalação.'
      : 'Browser prototype. No sign-up or installation needed.';
  const intro = await page.innerText('.hero');
  assert.equal(
    await page.getAttribute('meta[name=description]', 'content'),
    await page.innerText('.hero [data-i=intro]')
  );
  assert.ok(intro.includes('OpenVez') && !intro.includes('Talk'));
  assert.ok(!intro.includes(ui.choose) && !intro.includes(notice));
  const portuguese = catalog.locale === 'pt-BR';
  assert.equal(await page.innerText('.hero a'), portuguese ? 'Conhecer o OpenVez' : 'Explore OpenVez');
  assert.equal(
    await page.innerText('#product-title span'),
    portuguese ? 'O que já é possível' : 'What’s possible today'
  );
  assert.equal(await page.getAttribute('.hero a', 'href'), '#products');
  assert.equal(await page.getAttribute('.featured #open-talk', 'href'), './talk/');
  assert.equal(await page.innerText('#catalog .availability'), notice);
  await activate('.hero a');
  await page.waitForURL('**/#products');
  assert.ok(
    await page.locator('#product-title').evaluate((el) => {
      const bounds = el.getBoundingClientRect();
      return bounds.top >= 0 && bounds.bottom <= innerHeight;
    })
  );
  await layout(page);
  const groups = await page
    .locator('#groups section')
    .evaluateAll((sections) =>
      sections.map((s) => Array.from(s.querySelectorAll('.prod-name span'), (el) => el.textContent))
    );
  assert.deepEqual(groups, [['Voice', 'Listen'], ['Learn', 'Focus'], ['Sight'], ['Memory', 'Care']]);
  assert.equal(await page.innerText('#catalog .prod-name'), 'OpenVez Talk');
  const names = ['Talk', ...groups.flat()].map((name) => 'OpenVez ' + name);
  assert.deepEqual(await page.locator('main .product[aria-haspopup="dialog"] .prod-name').allTextContents(), names);
  assert.deepEqual(await page.locator('#product-menu button').allTextContents(), names);
  assert.deepEqual(await page.locator('.contribute a').evaluateAll((links) => links.map((a) => a.href)), [
    'https://github.com/cristiano-andrade/openvez',
    'https://github.com/cristiano-andrade/openvez/blob/main/docs/architecture/README.md',
  ]);
  assert.doesNotMatch(await page.textContent('main'), /\bcore\b/i);
  await checkExamples(page, activate, catalog);
  assert.equal(await page.getAttribute('footer .repository', 'href'), 'https://github.com/cristiano-andrade/openvez');
  for (const selector of ['#access', '.hero [data-demo]', '#privacy', '.footer-access']) {
    assert.equal(await page.getAttribute(selector, 'aria-haspopup'), 'dialog');
    await page.press(selector, 'Enter');
    assert.ok(await page.isVisible('dialog'));
    await page.keyboard.press('Escape');
    await page.locator(selector + ':focus').waitFor();
  }
  await activate(demo);
  assert.equal(await page.innerText('#modal-title'), ui.choose);
  assert.deepEqual(
    await page.locator('dialog [data-choice]').allInnerTexts(),
    ['photos', 'water', 'more_time', 'music', 'rest', 'something_else'].map((id) => messages[id].label)
  );
  await layout(page);
  await activate('dialog [data-choice="more_time"]');
  await message(ui.paused, messages.more_time.text);
  await activate('#resume');
  await page.locator('dialog [data-choice="more_time"]:focus').waitFor();
  await page.keyboard.press('Escape');
  await page.locator(demo + ':focus').waitFor();
  await activate(demo);
  await activate(photo);
  await message(ui.review, messages.photos.text);
  await activate('#pause');
  await message(ui.paused, messages.more_time.text);
  assert.equal(await page.locator('#confirm, #speak').count(), 0);
  await activate('#resume');
  await message(ui.review, messages.photos.text);
  await activate('#correct');
  await page.locator('dialog [data-choice="photos"]:focus').waitFor();
  await activate('dialog [data-choice="water"]');
  await message(ui.review, messages.water.text);
  await activate('#confirm');
  await message(ui.showing, messages.water.text);
  await activate('.big-message');
  assert.equal(await page.innerText('#modal-title'), messages.water.text);
  await activate('#back-message');
  await activate('#pause');
  await activate('#resume');
  await message(ui.showing, messages.water.text);
  await activate('#speak');
  assert.equal(await page.innerText('#audio-state'), ui.audio_unavailable);
  await activate('#pause');
  await activate('#correct');
  await page.locator('dialog [data-choice="water"]:focus').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller), null);
}

async function checkFirstTurn(browser, portal, catalog, width) {
  const other = catalog === pt ? en : pt;
  const { locale, messages, ui } = catalog;
  const mobile = width < 600;
  const context = await browser.newContext({
    locale: other.locale,
    hasTouch: mobile,
    isMobile: mobile,
    viewport: { width, height: 844 },
  });
  context.setDefaultTimeout(12000);
  const errors = [];
  context.on('request', (r) => {
    if (!r.url().startsWith(portal)) errors.push(r.resourceType());
  });
  context.on('page', (page) => page.on('pageerror', (e) => errors.push(e.name)));
  await context.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [
          { localService: false, lang: 'pt-BR' },
          { localService: false, lang: 'en' },
        ],
        speak() {
          window.spoke = true;
        },
      },
    });
    window.SpeechSynthesisUtterance = class {};
  });
  try {
    let page = await context.newPage();
    await page.goto(portal);
    await page.click('#lang-toggle');
    await page.click('[data-locale="' + locale.slice(0, 2) + '"]');
    await portalChecks(page, catalog, mobile);
    const personal = await page.innerText('#catalog .personal-message');
    assert.equal(await page.evaluate(() => window.spoke), undefined);
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), ['ov-lang']);

    await page.click('#access');
    const steps = mobile ? 8 : 2;
    for (let i = 0; i < steps; i++) await page.click('#bigger');
    await page.click('#contrast');
    await page.click('#quiet');
    await layout(page);
    await page.keyboard.press('Escape');
    await layout(page);
    if (await page.isVisible('#mobile-toggle')) await page.click('#mobile-toggle');
    await page.click('#products-toggle');
    await layout(page);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.click('.hero [data-demo]');
    await layout(page);
    await page.click('dialog [data-choice="photos"]');
    await page.click('#confirm');
    await layout(page);
    await page.click('dialog a[href="./talk/"]');
    await page.waitForURL(portal + 'talk/');
    const display = async (language, pixels, enabled) => {
      await page.locator('html[lang="' + language + '"] #choice-photos').waitFor();
      assert.equal(await page.inputValue('#language'), language);
      assert.deepEqual(
        await page.evaluate(() => {
          const root = document.documentElement;
          return [getComputedStyle(root).fontSize, root.dataset.ovContrast, root.hasAttribute('data-reduce-motion')];
        }),
        [pixels + 'px', enabled ? 'high' : 'normal', enabled]
      );
      await layout(page);
    };
    await page.getByText(ui.offline_ready).waitFor();
    await display(locale, 16 + 2 * steps, true);
    assert.equal(await page.locator('#turn').count(), 0);
    assert.deepEqual(await page.evaluate(() => indexedDB.databases()), []);
    await page.click('#settings');
    await layout(page);
    await page.selectOption('#language', other.locale);
    await page.click('#contrast');
    await page.click('#motion');
    if (mobile) await page.click('#large');
    await page.click('#save-settings');
    await page.getByText(other.ui.settings_saved).waitFor();
    await page.close();
    await context.setOffline(true);
    page = await context.newPage();
    await page.goto(portal + 'talk/');
    await page.getByText(other.ui.offline_ready).waitFor();
    await display(other.locale, mobile ? 16 : 20, false);
    await page.click('#settings');
    await page.click('#reset-settings');
    await page.getByText(ui.settings_reset).waitFor();
    await display(locale, 16 + 2 * steps, true);
    await page.click('#settings');

    const choose = (selector) => (mobile ? page.tap(selector) : page.press(selector, 'Space'));
    await choose('#choice-photos');
    await choose('#choice-more_time');
    assert.equal(await page.innerText('#sentence'), messages.more_time.text);
    assert.equal(await page.locator('#confirm, #audio').count(), 0);
    await choose('#resume');
    assert.equal(await page.innerText('#sentence'), messages.photos.text);
    assert.equal(await page.innerText('#status'), ui.review);
    await choose('#choice-more_time');
    await choose('#reset');
    await page.locator('#choice-photos:focus').waitFor();
    await choose('#choice-water');
    await choose('#confirm');
    assert.equal(await page.innerText('#sentence'), messages.water.text);
    assert.equal(await page.innerText('#status'), ui.showing);
    assert.equal(await page.evaluate(() => window.spoke), undefined);
    await layout(page);

    // Create the featured personal message locally and verify that it requires confirmation.
    await choose('#reset');
    await choose('#settings');
    await page.fill('#card-label', personal);
    await page.fill('#card-text', personal);
    await choose('#review-board');
    assert.equal(await page.innerText('#board-preview p'), personal);
    await choose('#save-board');
    await page.getByText(ui.board_saved).waitFor();
    await choose('#back-board');
    await choose('#personal-cards button');
    assert.equal(await page.innerText('#sentence'), personal);
    assert.equal(await page.innerText('#status'), ui.review);
    await choose('#confirm');
    assert.equal(await page.innerText('#status'), ui.showing);
    assert.equal(await page.innerText('#sentence'), personal);
    assert.equal(await page.evaluate(() => window.spoke), undefined);
    await layout(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

module.exports = checkFirstTurn;
