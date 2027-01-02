'use strict';

// Two independent browser contexts share only the real session service.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

async function layout(page) {
  assert.deepEqual(
    await page.evaluate(() => {
      const issues = [];
      if (document.documentElement.scrollWidth > innerWidth) issues.push('overflow');
      for (const el of document.querySelectorAll('button, input, select')) {
        const { width, height } = el.getBoundingClientRect();
        if (width < 48 || height < 48 || el.scrollWidth > el.clientWidth + 1) issues.push(el.id);
      }
      return issues;
    }),
    []
  );
}

async function client(browser, address, catalog, width) {
  const context = await browser.newContext({
    locale: catalog.locale,
    viewport: { width, height: 880 },
    hasTouch: true,
  });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  const frames = [],
    sockets = [],
    errors = [],
    traffic = [];
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('websocket', (socket) => {
    sockets.push(socket.url());
    socket.on('framesent', ({ payload }) => frames.push(JSON.parse(payload)));
  });
  await page.addInitScript(() => {
    // Re-deliver an old frame to the client without altering the service.
    window.WebSocket = class extends WebSocket {
      send(data) {
        if (!window.holdReceipt || JSON.parse(data).op !== 'ack') super.send(data);
      }
      constructor(...args) {
        super(...args);
        this.addEventListener('message', ({ data }) => {
          if (JSON.parse(data).op === 'data') {
            window.repeatFrame = () => this.dispatchEvent(new MessageEvent('message', { data }));
          }
        });
      }
    };
    Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true });
  });
  await page.goto(address);
  await page.getByText(catalog.ui.offline_ready).waitFor();
  await page.evaluate(() => {
    window.alerts = [];
    const live = document.querySelector('#pair-live');
    new MutationObserver(() => alerts.push(live.textContent)).observe(live, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  context.on('request', (request) => traffic.push(request.resourceType()));
  const sent = () => frames.filter((item) => item.op === 'send').map((item) => item.frame);
  async function privacy() {
    assert.equal(page.url(), address);
    assert.ok(sockets.every((url) => url === address.replace('http', 'ws') + 'session'));
    assert.deepEqual(errors, []);
    assert.deepEqual(traffic, []);
    assert.deepEqual(
      await page.evaluate(async () => [
        history.state,
        document.cookie,
        localStorage.length,
        sessionStorage.length,
        await indexedDB.databases(),
        (await caches.keys()).length,
        (await (await caches.open((await caches.keys())[0])).keys()).some(
          (request) => new URL(request.url).search || request.url.endsWith('/session')
        ),
      ]),
      [null, '', 0, 0, [], 1, false]
    );
  }
  return { page, context, frames, sockets, sent, privacy };
}

async function pair(a, b, camera) {
  await a.focus('#pair');
  await a.keyboard.press('Enter');
  await a.keyboard.press('Tab');
  assert.equal(await a.getAttribute(':focus', 'id'), 'pair-name');
  await a.keyboard.type('Bia');
  await a.keyboard.press('Tab');
  await a.keyboard.press('Enter');
  const code = await a.innerText('#pair-invite');
  assert.match(code, /^([A-Z2-9]{4} ){3}[A-Z2-9]{4}$/);
  await b.tap('#pair');
  await b.fill('#pair-name', 'Ana');
  if (camera) {
    // The camera fixture contains the actual SVG pixels from the other client.
    const png = await a.locator('#pair-qr').screenshot();
    await b.evaluate(async (image) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 320;
      const img = new Image();
      img.src = 'data:image/png;base64,' + image;
      await img.decode();
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 320, 320);
      ctx.drawImage(img, 15, 15, 290, 290);
      const stream = canvas.captureStream(8);
      window.track = stream.getVideoTracks()[0];
      navigator.mediaDevices.getUserMedia = async () => stream;
    }, png.toString('base64'));
    await b.tap('#pair-scan');
    await b.locator('#pair-status').filter({ hasText: en.ui.scanned }).waitFor();
    assert.equal(await b.evaluate(() => track.readyState), 'ended');
    assert.ok((await b.inputValue('#pair-code')) === code.replaceAll(' ', ''));
  } else {
    await b.evaluate(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new Error('denied');
      };
    });
    await b.tap('#pair-scan');
    await b.locator('#pair-status').filter({ hasText: en.ui.camera_off }).waitFor();
    await b.fill('#pair-code', code.toLowerCase());
  }
  await b.tap('#pair-join');
  await a
    .locator('#pair-status')
    .filter({ hasText: pt.ui.consent.replace('{name}', 'Ana') })
    .waitFor();
  await b
    .locator('#pair-status')
    .filter({ hasText: en.ui.consent.replace('{name}', 'Bia') })
    .waitFor();
  await a.locator('#pair-accept').press('Enter');
  await a.locator('#pair-status').filter({ hasText: 'Aguardando' }).waitFor();
  assert.equal(await a.locator('#pair-peer, #send').count(), 0);
  await b.tap('#pair-accept');
  await a.locator('#pair-peer').waitFor();
  await b.locator('#pair-peer').waitFor();
  assert.equal(await a.innerText('#pair-peer'), 'Conectado com Ana');
  assert.equal(await b.innerText('#pair-peer'), 'Connected to Bia');
}

async function checkPersonalCard(browser, address) {
  const left = await client(browser, address, pt, 900);
  const right = await client(browser, address, en, 390);
  const a = left.page,
    b = right.page;
  await pair(a, b, false);
  const before = left.frames.length;
  await b.tap('#choice-water');
  await b.tap('#confirm');
  await a.tap('#settings');
  await a.fill('#card-label', 'Papel');
  await a.fill('#card-text', 'Quero papel.');
  const [photo] = await require('./check-pictures.cjs').pictures(a);
  await a.setInputFiles('#card-picture', photo);
  await a.getByText(pt.ui.picture_ready).waitFor();
  await a.tap('#review-board');
  await a.tap('#save-board');
  await a.getByText(pt.ui.board_saved).waitFor();
  await a.tap('#choice-personal-2');
  await a.tap('#confirm');
  await a.tap('#choice-more_time');
  await a.tap('#edit_card-2');
  await a.fill('#card-text', 'Papel, por favor.');
  await a.tap('#review-board');
  await a.tap('#save-board');
  await a.getByText(pt.ui.board_saved).waitFor();
  await a.tap('#organize-cards');
  await a.tap('#rename-category-1');
  await a.fill('#category-name', 'Escola');
  await a.tap('#review-layout');
  await a.tap('#save-board');
  await a.getByText(pt.ui.board_saved).waitFor();
  assert.equal(await a.innerText('#sentence'), pt.messages.more_time.text);
  await a.tap('#back-board');
  await a.tap('#resume');
  assert.equal(await a.innerText('#sentence'), 'Quero papel.');
  assert.equal(await a.innerText('#category-1'), pt.ui.personal);
  await a.tap('#correct');
  await a.locator('#choice-personal-2:focus').waitFor();
  assert.equal(await a.innerText('#category-1'), 'Escola');
  await a.tap('#choice-personal-2');
  await a.tap('#confirm');
  assert.equal(await a.innerText('#sentence'), 'Papel, por favor.');
  await a.locator('#choice-personal-2 img').evaluate((img) => img.decode());
  assert.equal(await a.locator('#send, #delivery').count(), 0);
  assert.equal(left.frames.length, before);
  assert.equal(await b.locator('#shared, #personal-cards').count(), 0);
  assert.equal(await b.innerText('#sentence'), en.messages.water.text);
  await right.privacy();
  await a.tap('#choice-no');
  await a.tap('#confirm');
  await a.tap('#send');
  await b.locator('#shared-text').filter({ hasText: en.messages.no.text }).waitFor();
  assert.deepEqual(
    left.sent().map((frame) => frame.value),
    ['no']
  );
  await left.context.close();
  await right.context.close();
}

async function checkPendingReplies(browser, address) {
  const left = await client(browser, address, pt, 900);
  const right = await client(browser, address, en, 390);
  const a = left.page,
    b = right.page;
  await b.clock.install();
  await pair(a, b, false);
  // Let the speaker see each reply but withhold its delivery receipt.
  await a.evaluate(() => {
    window.holdReceipt = true;
  });

  async function sendChoice(id) {
    await a.tap('#choice-' + id);
    await a.tap('#confirm');
    await a.tap('#send');
    await a.locator('#delivery').filter({ hasText: pt.ui.delivered }).waitFor();
    await b.locator('#shared-text').filter({ hasText: en.messages[id].text }).waitFor();
  }

  async function reply() {
    await b.tap('#reply-bring');
    await a.locator('#shared-reply').filter({ hasText: pt.ui.bring }).waitFor();
    await b.locator('#shared-status').filter({ hasText: en.ui.pending }).waitFor();
  }

  await sendChoice('water');
  await reply();
  await a.tap('#withdraw');
  await b.locator('#shared-status').filter({ hasText: en.ui.withdrawn }).waitFor();
  await b.clock.fastForward(16000);
  assert.equal(await b.locator('#pair-peer').count(), 1, 'Withdrawal must keep the session open');

  await sendChoice('water');
  await reply();
  await sendChoice('no');
  await b.clock.fastForward(16000);
  assert.equal(await b.locator('#pair-peer').count(), 1, 'A new turn must keep the session open');
  assert.equal(await b.locator('#shared-reply').count(), 0);

  // Repeating a frame must not cancel the current reply's deadline.
  await reply();
  await b.evaluate(() => repeatFrame());
  await b.clock.fastForward(16000);
  await b.locator('#pair-status').filter({ hasText: en.ui.failed_offline }).waitFor();
  const turns = left
    .sent()
    .filter((f) => f.event === 'phrase')
    .map((f) => f.turn);
  assert.deepEqual(
    right.sent().map((f) => f.turn),
    turns
  );
  await left.privacy();
  await right.privacy();
  await left.context.close();
  await right.context.close();
}

async function checkRepeatedMessages(speaker, partner) {
  const regions = partner.locator('#pair-live [aria-live="polite"]');
  for (const catalog of [pt, en]) {
    await partner.selectOption('#language', catalog.locale);
    await partner.focus('#choice-rest');
    await partner.evaluate(() => {
      window.alerts.length = 0;
    });
    const notice = catalog.ui.received.replace('{name}', 'Bia') + '. ' + catalog.messages.water.text;
    let previous = -1;
    for (let turn = 1; turn <= 3; turn++) {
      await speaker.tap('#reset');
      await speaker.tap('#choice-water');
      await speaker.tap('#confirm');
      await speaker.tap('#send');
      await speaker.locator('#delivery').filter({ hasText: en.ui.delivered }).waitFor();
      // Each new turn deserves its own announcement. A copy of its frame does not.
      await partner.evaluate(() => repeatFrame());
      assert.deepEqual(await partner.evaluate(() => alerts.filter(Boolean)), Array(turn).fill(notice));
      // Writing identical text back to the same region can be silent in Orca.
      const contents = await regions.allTextContents();
      assert.deepEqual(contents.filter(Boolean), [notice]);
      assert.notEqual(contents.indexOf(notice), previous);
      previous = contents.indexOf(notice);
      assert.equal(await partner.getAttribute(':focus', 'id'), 'choice-rest');
    }
  }
}

async function exercise(browser, address) {
  const left = await client(browser, address, pt, 1180);
  const right = await client(browser, address, en, 390);
  const a = left.page,
    b = right.page;
  await a.tap('#choice-water');
  await a.tap('#confirm');
  assert.equal(left.sockets.length + right.sockets.length, 0);
  await pair(a, b, true);
  // Both browsers have their own language and audio settings.
  const before = left.frames.length;
  await a.tap('#correct');
  await a.tap('#choice-water');
  assert.equal(await a.locator('#send').count(), 0);
  await a.tap('#confirm');
  await a.tap('#choice-more_time');
  assert.equal(await a.locator('#send').count(), 0);
  await a.tap('#resume');
  assert.equal(await a.innerText('#delivery'), pt.ui.private);
  assert.equal(await a.innerText('#send'), 'Enviar para Ana');
  assert.equal(await a.isDisabled('#audio'), true);
  assert.equal(left.frames.length, before);
  assert.equal(await b.locator('#shared').count(), 0);
  await layout(a);
  await b.focus('#choice-rest');
  await a.focus('#turn');
  for (const id of ['correct', 'reset', 'send']) {
    await a.keyboard.press('Tab');
    assert.equal(await a.getAttribute(':focus', 'id'), id);
  }
  await a.keyboard.press('Enter');
  await b.locator('#shared-text').filter({ hasText: en.messages.water.text }).waitFor();
  await a.locator('#delivery').filter({ hasText: pt.ui.delivered }).waitFor();
  assert.equal(await b.getAttribute('#shared use', 'href'), '#water_drop');
  assert.equal(await b.getAttribute(':focus', 'id'), 'choice-rest');
  assert.equal(await b.isDisabled('#pair-play'), true);
  assert.equal(await b.locator('#send').count(), 0);
  await a.keyboard.press('Enter');
  await b.evaluate(() => repeatFrame());
  assert.equal(left.sent().length, 1);
  assert.equal(await b.evaluate(() => alerts.filter((t) => t.includes('drink water')).length), 1);
  assert.equal(right.frames.filter((f) => f.op === 'ack').length, 1);
  assert.deepEqual(Object.keys(left.sent()[0]).sort(), [
    'event',
    'product',
    'seq',
    'session',
    'turn',
    'value',
    'version',
  ]);
  assert.equal(left.sent()[0].value, 'water');
  await b.tap('#large');
  await b.tap('#contrast');
  await b.setViewportSize({ width: 320, height: 720 });
  await layout(b);
  await b.tap('#reply-bring');
  await a.locator('#shared-reply').filter({ hasText: pt.ui.bring }).waitFor();
  await b.locator('#shared-status').filter({ hasText: en.ui.delivered }).waitFor();
  assert.equal(right.sent()[0].turn, left.sent()[0].turn);
  assert.equal(await a.getAttribute(':focus', 'id'), 'send');
  await a.tap('#correct');
  await a.tap('#choice-no');
  await a.tap('#confirm');
  assert.equal(left.sent().length, 1);
  assert.equal(await a.innerText('#delivery'), pt.ui.private);
  await a.tap('#withdraw');
  await b.locator('#shared-status').filter({ hasText: en.ui.withdrawn }).waitFor();
  assert.equal(await b.innerText('#shared-text'), en.messages.water.text);
  assert.equal(await b.locator('#reply-bring').count(), 0);
  assert.equal(await a.innerText('#sentence'), pt.messages.no.text);
  await a.tap('#send');
  await b.locator('#shared-text').filter({ hasText: en.messages.no.text }).waitFor();
  await a.evaluate(() => repeatFrame());
  assert.equal(await a.locator('#shared-reply').count(), 0);
  assert.deepEqual(
    left.sent().map((f) => [f.event, f.value]),
    [
      ['phrase', 'water'],
      ['withdraw', null],
      ['phrase', 'no'],
    ]
  );
  await b.tap('#reply-understood');
  await a.locator('#shared-reply').filter({ hasText: pt.ui.understood }).waitFor();
  await left.privacy();
  await right.privacy();

  // The saved Send button disappears if the partner goes offline during a pause.
  await a.focus('#send');
  await a.tap('#choice-more_time');
  await right.context.setOffline(true);
  await b.locator('#pair-reconnect').waitFor();
  await a.getByText(pt.ui.await_peer.replace('{name}', 'Ana')).waitFor();
  await a.locator('#resume').press('Enter');
  assert.equal(await a.evaluate(() => document.activeElement.id), 'turn');
  assert.equal(await a.innerText('#sentence'), pt.messages.no.text);
  assert.equal(await a.getByRole('status').textContent(), '');
  await a.keyboard.press('Tab');
  assert.equal(await a.getAttribute(':focus', 'id'), 'correct');
  for (const page of [a, b]) assert.equal(await page.locator('#shared, #send').count(), 0);
  await b.tap('#choice-music');
  await b.tap('#confirm');
  assert.equal(await b.innerText('#sentence'), en.messages.music.text);
  await right.context.setOffline(false);
  await b.tap('#pair-reconnect');
  for (const page of [a, b]) {
    await page.locator('#pair-peer').waitFor();
    assert.equal(await page.locator('#shared').count(), 0);
  }
  assert.equal(left.sent().length, 3);
  assert.equal(right.sent().length, 2);
  await b.evaluate(() => {
    window.holdReceipt = true;
  });
  await a.tap('#send');
  await b.locator('#shared').waitFor();
  await a.locator('#delivery').filter({ hasText: pt.ui.pending }).waitFor();
  await right.context.setOffline(true);
  await a.locator('#pair-status').filter({ hasText: pt.ui.failed_offline }).waitFor();
  await a.getByText(pt.ui.await_peer.replace('{name}', 'Ana')).waitFor();
  await a.tap('#pair');
  await right.context.setOffline(false);
  await b.tap('#pair-reconnect');
  await b.locator('#pair-status').filter({ hasText: en.ui.invalid }).waitFor();
  assert.equal(await b.locator('#shared, #pair-peer').count(), 0);
  await b.evaluate(() => {
    window.holdReceipt = false;
  });
  await pair(a, b, false);
  for (const page of [a, b]) {
    await page.evaluate(() => {
      window.plays = [];
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          getVoices: () => ['pt-BR', 'en'].map((lang) => ({ localService: true, lang })),
          speak: (utterance) => {
            plays.push(utterance.text);
            queueMicrotask(() => utterance.onend());
          },
        },
      });
    });
  }
  await a.selectOption('#language', 'en');
  await b.selectOption('#language', 'pt-BR');
  const count = left.frames.length;
  await a.tap('#audio');
  assert.deepEqual(await a.evaluate(() => plays), [en.messages.no.text]);
  assert.equal(left.frames.length, count);
  await a.tap('#send');
  await b.locator('#shared-text').filter({ hasText: pt.messages.no.text }).waitFor();
  assert.deepEqual(await b.evaluate(() => plays), []);
  await b.tap('#pair-play');
  assert.deepEqual(await b.evaluate(() => plays), [pt.messages.no.text]);
  await b.tap('#reply-repeat');
  await a.locator('#shared-reply').filter({ hasText: en.ui.repeat }).waitFor();
  await b.locator('#shared-status').filter({ hasText: pt.ui.delivered }).waitFor();
  await checkRepeatedMessages(a, b);
  assert.deepEqual(await b.evaluate(() => plays), [pt.messages.no.text]);
  await b.tap('#pair');
  await a.locator('#pair-status').filter({ hasText: en.ui.ended }).waitFor();
  for (const page of [a, b]) assert.equal(await page.locator('#pair-peer, #shared, #send').count(), 0);
  await left.privacy();
  await right.privacy();
}

(async () => {
  const bin = join(process.env.CARGO_TARGET_DIR || 'target', 'debug/openvez-session-host');
  const host = spawn(bin, [], { env: { PORT: '0' } });
  let browser;
  try {
    const [line] = await once(host.stdout, 'data');
    const address = line.toString().trim().split(' ').pop() + '/';
    browser = await chromium.launch(
      process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }
    );
    await exercise(browser, address);
    await checkPendingReplies(browser, address);
    await checkPersonalCard(browser, address);
    console.log('Two clients passed manual and QR pairing, consent, exchange, recovery and privacy checks.');
  } finally {
    await browser?.close();
    host.kill();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
