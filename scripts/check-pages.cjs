'use strict';

// Exercise the actual Pages tree over HTTPS, including the repository path.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash, X509Certificate } = require('node:crypto');
const { once } = require('node:events');
const { readFileSync, readdirSync } = require('node:fs');
const { createServer } = require('node:https');
const { extname, join } = require('node:path');
const { chromium } = require('playwright-core');
const en = require('../docs/architecture/examples/en.json');
const pt = require('../docs/architecture/examples/pt-BR.json');
const checkFirstTurn = require('./check-first-turn.cjs');

const root = process.argv[2];
const types = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.txt': 'text/plain',
};
const files = new Map(
  readdirSync(root, { recursive: true })
    .filter((path) => types[extname(path)])
    .map((path) => ['/openvez/' + path, readFileSync(join(root, path))])
);
assert.equal(readFileSync(join(root, '.nojekyll')).length, 0);
assert.ok(!files.has('/openvez/sw.js'));
const index = '/openvez/talk/index.html';
const worker = '/openvez/talk/sw.js';
const html = files.get(index).toString();
const script = files.get(worker).toString();
const revision = html.match(/data-ov-revision="([a-f0-9]{12,64})"/)[1];
const hash = (data) => createHash('sha256').update(data).digest('base64');

// Stand in for a second complete deployment without modifying the staged files.
function deploy(id) {
  const next = html.replace(`data-ov-revision="${revision}"`, `data-ov-revision="${id}"`);
  files.set(index, next);
  files.set(
    worker,
    id === revision
      ? script
      : script.replace(hash(html), hash(next)).replace(/^const release = .*?;/, `const release = "${hash(next)}";`)
  );
}

async function turn(page, catalog) {
  assert.equal(await page.locator('#turn, #pair, #pair-camera').count(), 0);
  await page.press('#choice-water', 'Space');
  await page.press('#confirm', 'Enter');
  assert.equal(await page.innerText('#sentence'), catalog.messages.water.text);
  await page.getByText(catalog.ui.audio_unavailable).waitFor();
}

async function exercise(browser, portal, catalog, blocked) {
  const scope = portal + 'talk/';
  const context = await browser.newContext({
    locale: catalog.locale,
    viewport: { width: catalog === pt ? 390 : 1200, height: 844 },
  });
  context.setDefaultTimeout(10000);
  const unexpected = [];
  context.on('request', (request) => {
    if (!request.url().startsWith(portal)) unexpected.push(request.resourceType());
  });
  context.on('page', (page) => {
    page.on('websocket', () => unexpected.push('websocket'));
    page.on('pageerror', (error) => unexpected.push(error.name));
  });
  await context.addInitScript((deny) => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
    if (!deny) return;
    const denied = {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    };
    Object.defineProperty(window, 'indexedDB', denied);
    Object.defineProperty(window, 'localStorage', denied);
    Object.defineProperty(navigator, 'serviceWorker', denied);
  }, blocked);

  const board = async (id) => {
    const page = await context.newPage();
    await page.goto(scope);
    await page.getByText(blocked ? catalog.ui.offline_unavailable : catalog.ui.offline_ready).waitFor();
    assert.equal(await page.getAttribute('html', 'data-ov-revision'), id);
    assert.equal(await page.getAttribute('html', 'lang'), catalog.locale);
    assert.equal(await page.locator('a[href="../"]').innerText(), catalog.ui.portal);
    return page;
  };
  let page = await board(revision);
  await turn(page, catalog);
  assert.equal(page.url(), scope);
  if (blocked) {
    await page.click('#settings');
    await page.getByText(catalog.ui.settings_unavailable).waitFor();
  }
  await page.getByRole('link', { name: catalog.ui.portal }).press('Enter');
  await page.waitForURL(portal);
  if (catalog === en) {
    await page.click('#lang-toggle');
    await page.click('[data-locale="en"]');
  }
  const link = page.getByRole('link', { name: catalog === pt ? 'Abrir OpenVez Talk' : 'Launch OpenVez Talk' });
  assert.equal(await link.evaluate((el) => el.href), scope);
  await page.click('#catalog [data-product="0"]');
  assert.equal(await page.locator('dialog a').evaluate((el) => el.href), scope);
  // Both demo buttons need readable text from the first frame of the dialog.
  assert.ok(
    await page.locator('dialog [data-demo]').evaluate((button) => {
      const hero = getComputedStyle(document.querySelector('.hero [data-demo]'));
      const dialog = getComputedStyle(button);
      return dialog.backgroundColor === hero.backgroundColor && dialog.color === hero.color;
    })
  );
  await page.click('dialog [data-demo]');
  await page.locator('dialog [data-choice="music"]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({ state: 'hidden' });
  if (!blocked) {
    assert.deepEqual(
      await page.evaluate(async () => [
        navigator.serviceWorker.controller,
        (await navigator.serviceWorker.getRegistrations()).map((r) => r.scope),
      ]),
      [null, [scope]]
    );
    const observer = await context.newPage();
    await observer.goto(portal);
    await observer.evaluate(() => caches.open('unrelated').then(() => true));
    await link.press('Enter');
    await page.waitForURL(scope);
    await page.getByText(catalog.ui.offline_ready).waitFor();
    const registration = await observer.evaluateHandle((url) => navigator.serviceWorker.getRegistration(url), scope);
    let active = revision;
    for (const id of ['ab1234567890', revision]) {
      deploy(id);
      await turn(page, catalog);
      await registration.evaluate((reg) => reg.update().then(() => true));
      const waiting = await observer.waitForFunction((reg) => reg.waiting, registration);
      assert.equal(await page.getAttribute('html', 'data-ov-revision'), active);
      assert.equal(await page.innerText('#sentence'), catalog.messages.water.text);
      await page.close();
      await observer.waitForFunction((w) => w.state === 'activated', waiting);
      await context.setOffline(true);
      page = await board(id);
      assert.ok(
        await page.evaluate(async (scope) => {
          const names = await caches.keys();
          const key = names.find((name) => name.startsWith('openvez-talk:' + scope + ':'));
          return (
            names.length === 2 &&
            names.includes('unrelated') &&
            !!key &&
            (await (await caches.open(key)).keys()).every((entry) => entry.url.startsWith(scope))
          );
        }, scope)
      );
      await context.setOffline(false);
      active = id;
    }
    await context.setOffline(true);
    await turn(page, catalog);
  }
  assert.deepEqual(unexpected, []);
  await context.close();
}

async function main() {
  // Trust only this ephemeral loopback certificate inside the test browser.
  const pem = execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'ec',
      '-pkeyopt',
      'ec_paramgen_curve:prime256v1',
      '-nodes',
      '-subj',
      '/CN=localhost',
      '-days',
      '1',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
      '-keyout',
      '-',
      '-out',
      '-',
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  const cert = pem.slice(pem.indexOf('-----BEGIN CERTIFICATE-----'));
  const pin = hash(new X509Certificate(cert).publicKey.export({ type: 'spki', format: 'der' }));
  const server = createServer({ key: pem, cert }, (req, res) => {
    const [url] = req.url.split('?');
    const path = url.endsWith('/') ? url + 'index.html' : url;
    if (!files.has(path)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'max-age=600' });
    res.end(files.get(path));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = await chromium.launch({
      ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }),
      args: ['--ignore-certificate-errors-spki-list=' + pin],
    });
    const portal = 'https://127.0.0.1:' + server.address().port + '/openvez/';
    for (const catalog of [pt, en]) {
      await exercise(browser, portal, catalog, false);
      await exercise(browser, portal, catalog, true);
      for (const width of [390, 1280]) await checkFirstTurn(browser, portal, catalog, width);
    }
    console.log(
      'First turn, display inheritance, Pages HTTPS navigation, worker isolation, blocked storage, offline update and rollback passed.'
    );
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
