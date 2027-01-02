'use strict';

// Use a real HTTP origin. Browser routing mocks cannot intercept a worker's downloads.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { extname, join } = require('node:path');
const { readFileSync, readdirSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');
const checkSession = require('./check-session.cjs');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

const dir = process.env.OPENVEZ_DIST || join(__dirname, '../apps/web/dist');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};
const files = new Map(
  readdirSync(dir, { recursive: true })
    .filter((path) => types[extname(path)])
    .map((path) => [path, readFileSync(join(dir, path))])
);
assert.ok(files.has('sw.js'), 'Run trunk build --release first');

const revisionTag = /data-ov-revision="([a-f0-9]*)"/;
const [, revision] = files.get('index.html').toString().match(revisionTag);
if (process.env.GITHUB_SHA) {
  assert.ok(revision.length >= 12 && process.env.GITHUB_SHA.startsWith(revision));
}
// Exercise both a clean checkout and an unversioned build in either order.
const nextRevision = revision ? '' : '2a1b3c4d5e6f';

async function checkRevision(page, { ui }, id) {
  const settings = page.locator('#settings');
  await settings.press('Enter');
  const label = page.locator('#build-revision');
  assert.equal(await label.innerText(), id ? ui.build + ' ' + id : ui.build_unknown);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'settings');
  await settings.press('Enter');
  assert.equal(await label.count(), 0);
}

// A second deployment names a new Wasm file. Change the matching HTML integrity
// in the worker so that only withholding the new binary can break this install.
function nextBuild() {
  const previous = [...files.keys()].find((file) => file.endsWith('.wasm'));
  const next = 'next.wasm';
  const hash = (html) => createHash('sha256').update(html).digest('base64');
  const before = files.get('index.html').toString();
  const after = before.replaceAll(previous, next).replace(revisionTag, `data-ov-revision="${nextRevision}"`);
  files.set('index.html', after);
  files.set(
    'sw.js',
    files
      .get('sw.js')
      .toString()
      .replace(/const release = .*?;/, 'const release = "next";')
      .replaceAll(previous, next)
      .replace(hash(before), hash(after))
  );
  files.set(next, files.get(previous));
  files.delete(previous);
  return next;
}

async function checkCache(page, scope) {
  const [names, urls] = await page.evaluate(async () => {
    const names = await caches.keys();
    const entries = await (await caches.open(names[0])).keys();
    return [names, entries.map((entry) => entry.url).sort()];
  });
  assert.equal(names.length, 1);
  assert.deepEqual(
    urls,
    [...files.keys()]
      .filter((file) => file !== 'sw.js')
      .map((file) => scope + file)
      .sort()
  );
  return names[0];
}

async function checkInstall(page, scope) {
  // Read the cached manifest and decode each icon with the server stopped.
  const link = await page.locator('link[rel="manifest"]').evaluate((el) => el.href);
  assert.equal(link, scope + 'manifest.webmanifest');
  const manifest = await page.evaluate(async (url) => (await fetch(url)).json(), link);
  for (const key of ['start_url', 'scope']) {
    assert.equal(new URL(manifest[key], link).href, scope, key);
  }
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.name, 'OpenVez Talk');
  async function checkIcon(url, size) {
    assert.ok(url.startsWith(scope));
    const dimensions = await page.evaluate(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }, url);
    assert.deepEqual(dimensions, [size, size]);
  }
  for (const [size, purpose] of [
    [192, 'any'],
    [512, 'any'],
    [512, 'maskable'],
  ]) {
    const icon = manifest.icons.find(
      (item) =>
        item.sizes === size + 'x' + size &&
        item.type === 'image/png' &&
        (item.purpose || 'any').split(' ').includes(purpose)
    );
    assert.ok(icon, 'Missing ' + purpose + ' icon at ' + size);
    await checkIcon(new URL(icon.src, link).href, size);
  }
  const touch = page.locator('link[rel="apple-touch-icon"][sizes="180x180"]');
  await checkIcon(await touch.evaluate((el) => el.href), 180);
}

async function main() {
  let blocked,
    disconnected = false;
  const requests = [];
  const server = createServer((request, response) => {
    const path = request.url.slice('/talk/'.length) || 'index.html';
    requests.push(request.url);
    if (disconnected) return response.destroy();
    if (request.url === '/outside')
      return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<p>Outside the board</p>');
    if (path === 'api') return response.end('{}');
    if (path === blocked || !files.has(path)) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-cache' });
    response.end(files.get(path));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const scope = 'http://127.0.0.1:' + server.address().port + '/talk/';
  const options = {
    ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }),
    ignoreDefaultArgs: ['--disable-back-forward-cache'],
  };
  const browser = await chromium.launch(options);
  let profile;
  try {
    await checkSession(browser, scope, files, checkCache);
    await require('./check-revisions.cjs')(browser, scope);
    await require('./check-editor.cjs')(browser, scope);
    await require('./check-categories.cjs')(browser, scope);
    await require('./check-pictures.cjs')(browser, scope);
    // Chromium blocks installation in private contexts. Use a disposable profile.
    profile = await chromium.launchPersistentContext('', { ...options, locale: 'pt-BR' });
    profile.setDefaultTimeout(10000);
    const visit = async (file = '') => {
      const page = await profile.newPage();
      await page.goto(scope + file, { waitUntil: 'domcontentloaded' });
      await page.locator('#language').waitFor();
      return page;
    };

    // A first install fails while the loaded board still works with system fonts.
    blocked = 'fonts/nunito-bold.ttf';
    let page = await visit();
    await page.getByText(pt.ui.offline_unavailable).waitFor();
    assert.equal(await page.evaluate(() => !!navigator.serviceWorker.controller), false);
    assert.deepEqual(await page.evaluate(() => caches.keys()), []);
    await page.selectOption('#language', 'en');
    await page.getByText(en.ui.offline_unavailable).waitFor();
    await page.close();

    blocked = undefined;
    page = await visit('index.html');
    await page.getByText(pt.ui.offline_ready).waitFor();
    assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller));
    const cdp = await profile.newCDPSession(page);
    assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors, []);
    // The browser resolves an explicit manifest ID against the origin, even
    // when the start URL and the service worker live in a subdirectory.
    const { manifest } = await cdp.send('Page.getAppManifest');
    assert.equal(manifest.startUrl, scope);
    assert.equal(manifest.scope, scope);
    assert.equal(new URL(manifest.id).origin, new URL(scope).origin);
    await cdp.detach();
    const app = await profile.browser().newBrowserCDPSession();
    const manifestId = manifest.id;
    await app.send('PWA.install', { manifestId, installUrlOrBundleUrl: scope });
    await app.send('PWA.changeAppUserSettings', { manifestId, displayMode: 'standalone' });
    await page.evaluate(() => fetch('./api').then((response) => response.json()));
    assert.ok(requests.includes('/talk/api'));
    const original = await checkCache(page, scope);
    await page.close();

    disconnected = true;
    await profile.setOffline(true);
    // Launch the installed app with the server unavailable, without a manual goto.
    [page] = await Promise.all([profile.waitForEvent('page'), app.send('PWA.launch', { manifestId })]);
    await page.getByText(pt.ui.offline_ready).waitFor();
    assert.equal(page.url(), scope);
    assert.ok(await page.evaluate(() => !navigator.onLine && matchMedia('(display-mode: standalone)').matches));
    await checkInstall(page, scope);
    await checkRevision(page, pt, revision);
    await page.selectOption('#language', 'en');
    await page.getByText(en.ui.offline_ready).waitFor();
    await checkRevision(page, en, revision);
    await page.click('#choice-water');
    await page.click('#confirm');
    assert.equal(await page.innerText('#sentence'), en.messages.water.text);

    // The current page and the next cold start must survive a partial update.
    disconnected = false;
    await profile.setOffline(false);
    blocked = nextBuild();
    const update = () =>
      page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        await registration.update();
      });
    await update();
    await page.getByText(en.ui.offline_unavailable).waitFor();
    assert.ok(requests.includes('/talk/' + blocked));
    assert.deepEqual(await page.evaluate(() => caches.keys()), [original]);
    await checkRevision(page, en, revision);
    assert.equal(await page.innerText('#sentence'), en.messages.water.text);
    await page.close();
    disconnected = true;
    await profile.setOffline(true);
    page = await visit('index.html');
    await page.getByText(pt.ui.offline_ready).waitFor();
    assert.equal(await page.locator('#turn').count(), 0);

    // A successful update waits for the old client. Activation can then retire its cache.
    disconnected = false;
    blocked = undefined;
    await profile.setOffline(false);
    await page.click('#choice-no');
    await update();
    // Observe the new worker from outside /talk/ so the observer cannot delay
    // activation. Closing the last controlled page only starts that transition.
    const observer = await profile.newPage();
    await observer.goto(new URL('/outside', scope).href);
    const registration = await observer.evaluateHandle((url) => navigator.serviceWorker.getRegistration(url), scope);
    const waiting = await observer.waitForFunction((reg) => reg.waiting, registration);
    assert.equal((await page.evaluate(() => caches.keys())).length, 2);
    await checkRevision(page, pt, revision);
    assert.equal(await page.innerText('#sentence'), pt.messages.no.text);
    await page.close();
    disconnected = true;
    await profile.setOffline(true);
    await observer.waitForFunction((worker) => worker.state === 'activated', waiting);
    await observer.close();
    page = await visit();
    await page.getByText(pt.ui.offline_ready).waitFor();
    assert.notEqual(await checkCache(page, scope), original);
    assert.equal(await page.locator('link[as="fetch"]').getAttribute('href'), './next.wasm');
    await checkInstall(page, scope);
    await checkRevision(page, pt, nextRevision);
    await page.selectOption('#language', 'en');
    await checkRevision(page, en, nextRevision);
    // An evicted asset must invalidate readiness until a connected visit repairs it.
    await page.evaluate(async () => {
      const cache = await caches.open((await caches.keys())[0]);
      await cache.delete('./icons/talk-512.png');
    });
    await page.reload();
    await page.getByText(pt.ui.offline_unavailable).waitFor();
    disconnected = false;
    await profile.setOffline(false);
    await page.reload();
    await page.getByText(pt.ui.offline_ready).waitFor();
    await checkCache(page, scope);
    await page.close();
    await app.send('PWA.uninstall', { manifestId });
    await app.detach();
    console.log('Installed Talk and launched it offline from a nested path with cached icons.');
    console.log('Cold offline start, bilingual board, failed install, partial update and activation passed.');
  } finally {
    await profile?.close();
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
