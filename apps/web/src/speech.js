// Only the current utterance belongs to Talk. Never queue a second request.
let active;
let received;
let previewing;
let report;

function localVoice(requested) {
  try {
    if (typeof window.SpeechSynthesisUtterance !== 'function') return;
    const language = requested.toLowerCase();
    const voices = window.speechSynthesis
      .getVoices()
      .filter((voice) => voice.localService === true && typeof voice.lang === 'string');
    return (
      voices.find((voice) => voice.lang.toLowerCase() === language) ||
      voices.find((voice) => voice.lang.toLowerCase().split('-')[0] === language.split('-')[0])
    );
  } catch {
    return undefined;
  }
}

// A personal phrase may fall back to a different language than the controls.
export function refresh(failed) {
  report(failed !== 'en' && !!localVoice('en'), failed !== 'pt-BR' && !!localVoice('pt-BR'), !!active);
}

export function watchSpeech(callback) {
  report = callback;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  try {
    window.speechSynthesis?.addEventListener('voiceschanged', () => refresh());
  } catch {
    // Some browsers deny access to speech or provide no voice notifications.
  }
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
    report(false, false, false);
  }
}

export function stopReceived() {
  if (received) stop();
}

export function stopPreview() {
  if (previewing) stop();
}

export function preview(text, language) {
  speak(text, false, language, true);
}

export function speak(text, fromPartner, language, isPreview = false) {
  if (active || document.hidden) return;
  const voice = localVoice(language);
  if (!voice) return refresh(language);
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
      refresh(language);
    };
    received = fromPartner;
    previewing = isPreview;
    active = utterance;
    refresh();
    window.speechSynthesis.speak(utterance);
  } catch {
    active = undefined;
    refresh(language);
  }
}
