import board from '../../../docs/architecture/examples/board.json' with { type: 'json' };
import pt from '../../../docs/architecture/examples/pt-BR.json' with { type: 'json' };
import en from '../../../docs/architecture/examples/en.json' with { type: 'json' };

// Only the preview toolbar and captions are specific to this page.
const captions = {
  'pt-BR': {
    preview: 'Prévia dos controles', large: 'Texto maior', contrast: 'Alto contraste',
    language: 'Idioma', replies: 'Respostas rápidas', paused: 'Em pausa', empty: 'Escolha uma opção'
  },
  en: {
    preview: 'Control preview', large: 'Larger text', contrast: 'High contrast',
    language: 'Language', replies: 'Quick replies', paused: 'Paused', empty: 'Choose an option'
  }
};

const root = document.documentElement;
const language = document.querySelector('#language');
const reset = document.querySelector('#reset');
const status = document.querySelector('#status');
const sentence = document.querySelector('#sentence');

function addChoice(id, icon, reply) {
  const button = document.querySelector('#choice').content.firstElementChild.cloneNode(true);
  button.dataset.id = id;
  button.classList.add(reply ? 'talk-reply' : 'talk-card');
  button.querySelector('use').setAttribute('href', 'symbols.svg#' + icon);
  if (!reply) button.querySelector('svg').setAttribute('viewBox', '0 0 112 96');
  document.querySelector(reply ? '#replies' : '#cards').append(button);
}

// Shared choices get a single focus stop, in the quick replies.
for (const { id, icon } of board.cards) {
  if (!board.quick_replies.includes(id)) addChoice(id, icon, false);
}
for (const id of board.quick_replies) {
  addChoice(id, board.cards.find(card => card.id === id)?.icon ?? id, true);
}

// Exercise the control styles locally without starting a conversation or audio.
const choices = document.querySelectorAll('[data-id]');
let selected = choices[0];
let paused = false;
let catalog = pt;

function updateSample() {
  const { messages, ui } = catalog;
  const copy = captions[catalog.locale];
  for (const button of choices) {
    const id = button.dataset.id;
    button.ariaPressed = String(id === 'more_time' ? paused : button === selected);
  }
  status.classList.toggle('talk-paused', paused);
  status.textContent = paused ? copy.paused : ui.showing;
  const id = paused ? 'more_time' : selected?.dataset.id;
  sentence.textContent = id ? messages[id].text : copy.empty;
  reset.querySelector('span').textContent = paused ? ui.resume : ui.reset;
  reset.disabled = !paused && !selected;
}

function translate() {
  catalog = language.value === 'en' ? en : pt;
  const { locale, ui, messages } = catalog;
  const copy = captions[locale];
  root.lang = locale;
  document.title = copy.preview + ' · OpenVez Talk';
  language.setAttribute('aria-label', copy.language);
  for (const item of document.querySelectorAll('[data-copy]')) item.textContent = copy[item.dataset.copy];
  for (const item of document.querySelectorAll('[data-ui]')) item.textContent = ui[item.dataset.ui];
  for (const button of choices) {
    button.querySelector('span').textContent = messages[button.dataset.id].label;
  }
  updateSample();
}

for (const button of choices) {
  button.onclick = () => {
    paused = button.dataset.id === 'more_time';
    if (!paused) selected = button;
    updateSample();
  };
}
reset.onclick = () => {
  const target = selected ?? choices[0];
  if (!paused) selected = null;
  paused = false;
  updateSample();
  target.focus();
};
document.querySelector('#large').onclick = event => {
  event.currentTarget.ariaPressed = String(root.toggleAttribute('data-large'));
};
document.querySelector('#contrast').onclick = event => {
  const high = root.dataset.ovContrast !== 'high';
  root.dataset.ovContrast = high ? 'high' : 'normal';
  event.currentTarget.ariaPressed = String(high);
};
language.onchange = translate;
language.value = board.default_locale;
translate();
