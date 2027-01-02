'use strict';

const assert = require('node:assert/strict');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');
const { checkLayout } = require('./check-editor.cjs');

// Synthetic red and blue halves. EXIF orientation 6 puts red above blue.
// The GPS IFD points at fictional coordinates, never a camera or user file.
async function pictures(page) {
  const [jpeg, png] = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'red';
    ctx.fillRect(0, 0, 400, 400);
    ctx.fillStyle = 'blue';
    ctx.fillRect(400, 0, 400, 400);
    return ['image/jpeg', 'image/png'].map((type) => canvas.toDataURL(type).split(',')[1]);
  });
  const tiff = Buffer.alloc(140);
  tiff.write('II');
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(2, 8);
  function field(offset, tag, type, count, value) {
    tiff.writeUInt16LE(tag, offset);
    tiff.writeUInt16LE(type, offset + 2);
    tiff.writeUInt32LE(count, offset + 4);
    tiff.writeUInt32LE(value, offset + 8);
  }
  field(10, 0x0112, 3, 1, 6);
  field(22, 0x8825, 4, 1, 38);
  tiff.writeUInt16LE(4, 38);
  field(40, 1, 2, 2, 78); // N
  field(52, 2, 5, 3, 92);
  field(64, 3, 2, 2, 69); // E
  field(76, 4, 5, 3, 116);
  [11, 22, 33, 44, 55, 0].forEach((value, i) => {
    tiff.writeUInt32LE(value, 92 + i * 8);
    tiff.writeUInt32LE(1, 96 + i * 8);
  });
  const app = Buffer.from([0xff, 0xe1, 0, tiff.length + 8, 69, 120, 105, 102, 0, 0]);
  const source = Buffer.from(jpeg, 'base64');
  return [
    {
      name: 'private-name.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.concat([source.subarray(0, 2), app, tiff, source.subarray(2)]),
    },
    { name: 'second.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') },
  ];
}

async function rows(page, damage = false) {
  return page.evaluate(async (damage) => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('openvez-talk-boards');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('revisions', 'readwrite');
        const store = tx.objectStore('revisions');
        const read = store.getAll();
        if (damage) {
          const keys = store.getAllKeys();
          keys.onsuccess = () => {
            const doc = JSON.parse(read.result.at(-1));
            doc.pictures['2'] = 'https://example.invalid/not-a-picture';
            store.put(JSON.stringify(doc), keys.result.at(-1));
          };
        }
        tx.oncomplete = () => resolve(read.result.map((row) => JSON.parse(row)));
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }, damage);
}

module.exports = async function checkPictures(browser, scope) {
  for (const { locale, ui } of [pt, en]) {
    const context = await browser.newContext({ locale, hasTouch: true, viewport: { width: 320, height: 740 } });
    context.setDefaultTimeout(8000);
    const errors = [];
    context.on('weberror', (event) => errors.push(event.error().name));
    await context.exposeFunction('cameraRequested', () => errors.push('camera request'));
    await context.addInitScript(() => {
      Object.defineProperty(window, 'speechSynthesis', { value: undefined });
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = window.cameraRequested;
    });
    const page = await context.newPage();
    await page.goto(scope);
    await page.getByText(ui.offline_ready).waitFor();
    await context.setOffline(true);
    const [photo, png] = await pictures(page);
    const enter = (id) => page.locator('#' + id).press('Enter');
    const notice = (key) => page.locator('#board-notice').filter({ hasText: ui[key] }).waitFor();
    const input = page.locator('#card-picture');
    const pick = async (file, status = 'picture_ready') => {
      await input.setInputFiles(file);
      await notice(status);
      assert.equal(await input.inputValue(), '');
    };
    const save = async () => {
      await enter('save-board');
      await notice('board_saved');
    };
    const unexpected = (req) => errors.push(req.resourceType());
    const reload = async () => {
      page.off('request', unexpected);
      await page.reload();
      await page.locator('#choice-personal-2').waitFor();
      page.on('request', unexpected);
    };
    page.on('request', unexpected);
    await page.tap('#settings');
    await page.tap('#large');
    await page.fill('#card-label', 'A');
    await page.fill('#card-text', 'A.');
    await page.getByLabel(ui.picture_choose).waitFor();
    await page.evaluate(() => {
      const decode = window.createImageBitmap;
      window.createImageBitmap = async (...args) => {
        window.createImageBitmap = decode;
        const bitmap = await decode(...args);
        await new Promise((resolve) => {
          window.finishDecode = resolve;
        });
        return bitmap;
      };
    });
    await pick({ ...photo, buffer: Buffer.from('<svg/>') }, 'picture_invalid');
    await pick({ ...photo, buffer: Buffer.alloc(8 * 1024 * 1024 + 1) }, 'picture_size');
    const large = Buffer.from(png.buffer);
    large.writeUInt32BE(8000, 16);
    large.writeUInt32BE(8000, 20);
    await pick({ ...png, buffer: large }, 'picture_size');
    // Only valid input reaches the decoder. A late result cannot revive a draft.
    await input.setInputFiles(png);
    await page.waitForFunction(() => !!window.finishDecode);
    await notice('picture_loading');
    assert.ok(await page.isDisabled('#review-board'));
    await enter('discard-card');
    await page.evaluate(() => window.finishDecode());
    await page.locator('#card-label:focus').waitFor();
    assert.equal(await page.locator('.picture-controls img').count(), 0);
    await page.fill('#card-label', 'A');
    await page.fill('#card-text', 'A.');
    await pick(photo);
    await checkLayout(page);
    await page.getByLabel(ui.picture_replace).waitFor();
    await input.dispatchEvent('cancel');
    await enter('review-board');
    const preview = page.locator('#board-preview img');
    const result = await preview.evaluate(async (img) => {
      await img.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.drawImage(img, 0, 0, 1, 2);
      return [
        img.naturalWidth,
        img.naturalHeight,
        ctx.getImageData(0, 0, 1, 1).data[0] > 200,
        ctx.getImageData(0, 1, 1, 1).data[2] > 200,
      ];
    });
    assert.deepEqual(result, [256, 512, true, true]);
    assert.deepEqual(await page.evaluate(() => indexedDB.databases()), []);
    await save();
    const original = await rows(page);
    const bytes = Buffer.from(original[0].pictures['2'], 'base64');
    assert.ok(bytes.length <= 192 * 1024);
    assert.equal(bytes.includes(Buffer.from('Exif')), false);
    assert.equal(bytes.includes(Buffer.from([0xff, 0xe1])), false);
    assert.equal(JSON.stringify(original).includes(photo.name), false);
    await page.getByRole('button', { name: 'A', exact: true }).waitFor();
    await reload();
    await page.locator('#choice-personal-2 img').evaluate((img) => img.decode());
    await page.tap('#settings');
    await page.tap('#edit_card-2');
    await pick(png);
    await enter('review-board');
    await enter('cancel-board');
    assert.deepEqual(await rows(page), original);
    await page.tap('#choice-personal-2');
    await page.tap('#confirm');
    await page.tap('#edit_card-2');
    await pick(png);
    await enter('review-board');
    await page.evaluate(() => {
      const add = IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add = function (...args) {
        IDBObjectStore.prototype.add = add;
        throw new DOMException('Full', 'QuotaExceededError');
      };
    });
    await enter('save-board');
    await notice('board_quota');
    assert.deepEqual(await rows(page), original);
    await save();
    const changed = await rows(page);
    assert.equal(changed.length, 2);
    assert.ok(changed[1].pictures['2'] !== original[0].pictures['2']);
    const image = page.locator('#choice-personal-2 img');
    const current = () => image.evaluate((img) => img.src.split(',')[1]);
    assert.ok((await current()) === original[0].pictures['2']);
    await enter('correct');
    await page.locator('#choice-personal-2:focus').waitFor();
    assert.ok((await current()) === changed[1].pictures['2']);

    const remove = async () => {
      await enter('edit_card-2');
      await enter('remove-picture');
      await page.locator('#card-picture:focus').waitFor();
      await enter('review-board');
      await save();
      assert.equal(await image.count(), 0);
      assert.equal(await page.innerText('#choice-personal-2'), 'A');
      assert.ok(await page.locator('#choice-personal-2 svg').isVisible());
    };
    await remove();
    const removed = await rows(page);
    assert.deepEqual(removed[0], changed[1]);
    assert.equal(removed[1].pictures, undefined);
    await reload();
    await page.tap('#settings');
    await enter('organize-cards');
    await enter('undo-deletion');
    await save();
    assert.ok((await current()) === changed[1].pictures['2']);
    await enter('close-groups');
    await remove();
    await enter('edit_card-2');
    await page.fill('#card-text', 'B.');
    await enter('review-board');
    await save();
    assert.ok((await rows(page)).every((row) => !row.pictures));

    await enter('edit_card-2');
    await pick(photo);
    await enter('review-board');
    await save();
    await rows(page, true);
    await reload();
    assert.equal(await image.count(), 0);
    assert.equal(await page.innerText('#choice-personal-2'), 'A');
    await page.tap('#choice-personal-2');
    assert.equal(await page.innerText('#sentence'), 'B.');
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('Local photos, orientation, metadata removal, offline replacement, quota, undo and cleanup passed.');
};

module.exports.pictures = pictures;
