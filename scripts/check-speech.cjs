'use strict';

const assert = require('node:assert/strict');
const pt = require('../docs/architecture/examples/pt-BR.json');
const en = require('../docs/architecture/examples/en.json');

function fakeSpeech() {
  const synth = new EventTarget();
  Object.defineProperty(window, 'speechSynthesis', { value: synth });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  synth.voices = [{ lang: 'en', localService: false }, { lang: 'pt-BR' }, { lang: 'es', localService: true }];
  synth.getVoices = () => synth.voices;
  synth.calls = [];
  synth.cancels = 0;
  synth.speak = (utterance) => synth.calls.push(utterance);
  synth.cancel = () => {
    synth.cancels++;
  };
}

module.exports = async function checkSpeech(browser, loadApp) {
  for (const catalog of [pt, en]) {
    const { locale, ui, messages } = catalog;
    const other = catalog === pt ? en : pt;
    const page = await browser.newPage({ locale });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.name));
    await page.addInitScript(fakeSpeech);
    await loadApp(page);
    page.on('request', () => errors.push('network'));
    const audio = page.locator('#audio');
    const counts = () => page.evaluate(() => [speechSynthesis.calls.length, speechSynthesis.cancels]);
    const confirm = async () => {
      await page.click('#choice-water');
      assert.equal(await audio.count(), 0);
      await page.click('#confirm');
      assert.equal(await page.innerText('#sentence'), messages.water.text);
    };
    await confirm();
    assert.ok(await audio.isDisabled());
    assert.equal(await page.innerText('#unavailable'), ui.audio_unavailable);
    const addVoices = () =>
      page.evaluate(() => {
        speechSynthesis.voices.push({ lang: 'en-GB', localService: true }, { lang: 'pt-BR', localService: true });
        speechSynthesis.dispatchEvent(new Event('voiceschanged'));
      });
    await addVoices();
    assert.ok(await audio.isEnabled());
    // Play still exists after Resume, but can no longer take focus without a voice.
    await audio.focus();
    await page.click('#choice-more_time');
    await page.evaluate(() => {
      speechSynthesis.voices = [];
      speechSynthesis.dispatchEvent(new Event('voiceschanged'));
    });
    await page.locator('#resume').press('Enter');
    assert.ok(await audio.isDisabled());
    assert.equal(await page.evaluate(() => document.activeElement.id), 'turn');
    assert.equal(await page.innerText('#sentence'), messages.water.text);
    assert.equal(await page.getByRole('status').textContent(), '');
    await addVoices();
    assert.deepEqual(await counts(), [0, 0]);
    await page.focus('#reset');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    assert.equal(await audio.innerText(), ui.stop);
    assert.deepEqual(
      await page.evaluate(() => {
        const [utterance] = speechSynthesis.calls;
        return [utterance.voice.localService, utterance.lang, utterance.text];
      }),
      [true, catalog === en ? 'en-GB' : 'pt-BR', messages.water.text]
    );
    await page.keyboard.press('Enter');
    assert.equal(await audio.innerText(), ui.play);
    assert.deepEqual(await counts(), [1, 1]);

    await audio.click();
    await page.evaluate(() => speechSynthesis.calls[0].onerror()); // Stale cancellation.
    assert.equal(await audio.innerText(), ui.stop);
    await page.click('#choice-more_time');
    assert.equal(await audio.count(), 0);
    await page.click('#resume');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'audio');
    assert.deepEqual(await counts(), [2, 2]);
    await audio.click();
    await page.selectOption('#language', other.locale);
    assert.equal(await page.innerText('#sentence'), other.messages.water.text);
    assert.deepEqual(await counts(), [3, 3]);
    await page.selectOption('#language', locale);
    await audio.click();
    await page.click('#correct');
    assert.deepEqual(await counts(), [4, 4]);

    await confirm();
    await audio.click();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.deepEqual(await counts(), [5, 5]);
    await audio.click();
    await page.click('#reset');
    assert.deepEqual(await counts(), [6, 6]);

    await confirm();
    await audio.click();
    await page.evaluate(() => speechSynthesis.calls.at(-1).onend());
    assert.equal(await audio.innerText(), ui.play);
    await audio.click();
    await page.evaluate(() => speechSynthesis.calls.at(-1).onerror());
    assert.deepEqual(await counts(), [8, 6]);
    assert.ok(await audio.isDisabled());
    assert.equal(await page.innerText('#sentence'), messages.water.text);
    assert.equal(await page.innerText('#unavailable'), ui.audio_unavailable);
    await page.click('#correct');

    // Changing the interface language must not change the voice for a fallback phrase.
    await page.selectOption('#language', locale);
    await page.click('#settings');
    await page.fill('#card-label', 'A');
    await page.fill('#card-text', 'A.');
    await addVoices();
    await page.click('#review-board');
    assert.deepEqual(await counts(), [8, 6], 'Opening a preview must be silent');
    await page.click('#play-preview');
    assert.equal(await page.innerText('#play-preview'), ui.stop);
    assert.equal(await page.evaluate(() => speechSynthesis.calls.at(-1).text), 'A.');
    await page.click('#back-board');
    assert.deepEqual(await counts(), [9, 7], 'Leaving the editor stops its own speech');
    await page.click('#settings');
    await page.click('#save-board');
    await page.getByText(ui.board_saved).waitFor();
    await page.click('#settings');
    await page.selectOption('#language', other.locale);
    await addVoices();
    await page.click('#choice-personal-2');
    await page.click('#confirm');
    assert.equal(await page.getAttribute('#sentence', 'lang'), locale);
    assert.equal((await counts())[0], 9);
    await page.evaluate((tag) => {
      speechSynthesis.voices = speechSynthesis.voices.filter((v) => !v.lang.startsWith(tag));
      speechSynthesis.dispatchEvent(new Event('voiceschanged'));
    }, locale);
    assert.ok(await audio.isDisabled(), 'Only the interface language has a local voice');
    await page.evaluate(() => {
      speechSynthesis.voices = [];
    });
    await addVoices();
    await audio.click();
    assert.equal(await page.evaluate(() => speechSynthesis.calls.at(-1).lang), locale === 'en' ? 'en-GB' : 'pt-BR');
    await page.click('#correct');
    await page.selectOption('#language', locale);

    await page.evaluate(() => {
      speechSynthesis.speak = () => {
        throw new DOMException('Playback failed');
      };
      speechSynthesis.dispatchEvent(new Event('voiceschanged'));
    });
    await confirm();
    await audio.click();
    assert.ok(await audio.isDisabled());
    assert.equal(await page.innerText('#sentence'), messages.water.text);
    await page.click('#reset');
    assert.equal(await page.locator('#turn').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Explicit local speech, cancellation, delayed voices and playback failures passed.');
};
