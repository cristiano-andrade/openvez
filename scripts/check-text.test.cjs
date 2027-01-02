'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { checkText } = require('./check-text.cjs');

test('accepts localized text, combining accents, emoji sequences and escaped examples', () => {
  const sample =
    'Ouvir música\tNão foi isso.\nA\u0301gua, 日本語, مرحبا, 👩\u200d💻, ❤\ufe0f, 🏳\ufe0f\u200d🌈, \\u202E\n';
  assert.deepEqual(checkText(Buffer.from(sample)), []);
});

test('rejects malformed UTF-8 and the byte order mark', () => {
  assert.deepEqual(checkText(Buffer.from([0xc3, 0x28])), ['Invalid UTF-8']);
  assert.deepEqual(checkText(Buffer.from('\uFEFFa')), ['1:1: invisible character U+FEFF']);
});

test('locates hidden controls, direction changes and special spaces without printing content', () => {
  for (const code of ['0000', '00A0', '00AD', '200B', '200C', '200D', '200F', '202E', '2066', '2069', 'FE0F']) {
    const data = Buffer.from('first line\n👩\u200d💻a' + String.fromCodePoint(parseInt(code, 16)) + 'b');
    assert.deepEqual(checkText(data), [`2:5: invisible character U+${code}`]);
  }
});
