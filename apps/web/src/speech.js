// Only the current utterance belongs to Talk. Never queue a second request.
let active;
let received;
let locale;
let report;

function localVoice() {
  try {
    if (typeof window.SpeechSynthesisUtterance !== 'function') return;
    const language = locale.toLowerCase();
    const voices = window.speechSynthesis.getVoices().filter(voice =>
      voice.localService === true && typeof voice.lang === 'string');
    return voices.find(voice => voice.lang.toLowerCase() === language) ||
      voices.find(voice => voice.lang.toLowerCase().split('-')[0] === language.split('-')[0]);
  } catch {
    return undefined;
  }
}

function refresh() {
  if (!active) report(!!localVoice(), false);
}

export function watchSpeech(language, callback) {
  report = callback;
  locale = language;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  try {
    window.speechSynthesis?.addEventListener('voiceschanged', refresh);
  } catch {
    // Some browsers deny access to speech or provide no voice notifications.
  }
  refresh();
}

export function setLanguage(language) {
  stop();
  locale = language;
  refresh();
}

export function stop() {
  if (!active) return;
  // Ignore late end/error callbacks, including those fired synchronously by cancel.
  active = undefined;
  try {
    window.speechSynthesis.cancel();
    refresh();
  } catch {
    report(false, false);
  }
}

export function stopReceived() {
  if (received) stop();
}

export function speak(text, fromPartner) {
  if (active || document.hidden) return;
  const voice = localVoice();
  if (!voice) return report(false, false);
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = () => {
      if (active !== utterance) return;
      active = undefined;
      refresh();
    };
    utterance.onerror = () => {
      if (active !== utterance) return;
      active = undefined;
      report(false, false);
    };
    received = fromPartner;
    active = utterance;
    report(true, true);
    window.speechSynthesis.speak(utterance);
  } catch {
    active = undefined;
    report(false, false);
  }
}
