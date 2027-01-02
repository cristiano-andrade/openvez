'use strict';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const load = (k, f) => {
  try {
    return localStorage.getItem('ov-' + k) ?? f;
  } catch {
    return f;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem('ov-' + k, v);
  } catch {}
};
const preferred = load('lang', '');
const size = load('level', '0');
let lang = ['pt', 'en'].includes(preferred) ? preferred : /^en(-|$)/i.test(navigator.language) ? 'en' : 'pt';
let t = data[lang],
  level = /^[0-8]$/.test(size) ? Number(size) : 0;
let contrast = load('contrast', '0') === '1',
  quiet = load('quiet', '0') === '1';
const moreTime = choices.find((c) => c.id === 'more_time');
const icon = (n) => '<i aria-hidden="true">' + svg(n) + '</i>';
const art = (n) => '<span class="art"><img loading="lazy" src="assets/products/' + id(n) + '.webp" alt=""></span>';
const badge = (n) => '<span class="state">' + icon(n ? 'clock' : 'check') + (n ? t.soon : t.proto) + '</span>';
const title = (n) => 'OpenVez <span>' + products[n][0] + '</span>';
const textFor = (n) => products[n][lang === 'pt' ? 1 : 2];
const id = (n) => products[n][0].toLowerCase();
const groups = [
  ['communication', ['voice', 'listen']],
  ['learning', ['learn', 'focus']],
  ['gaze', ['sight']],
  ['care', ['memory', 'care']],
];

function talkExample(n) {
  return (
    '<span class="talk-example">' +
    art(n) +
    '<span class="personal-message">' +
    svg('heart') +
    t.personalMessage +
    '</span></span>'
  );
}

function productCard(key) {
  const n = products.findIndex((_, index) => id(index) === key);
  const plus = '<i class="plus" aria-hidden="true">' + svg('plus') + '</i>';
  const name = '<span class="prod-name">' + title(n) + '</span>';
  const caption = textFor(n)[0];
  const purpose =
    '<span class="prod-copy">' +
    (key === 'talk' ? '<strong>' + t.talkSituation + '</strong> ' + t.talkSupport : caption) +
    '</span>';
  const upcoming = key !== 'talk';
  const status = upcoming ? ' aria-describedby="coming-soon"' : '';
  const availability = key === 'talk' ? '<span class="availability">' + t.prototype + '</span>' : badge(n);
  const illustration = key === 'talk' ? talkExample(n) : art(n);
  const contents = upcoming
    ? illustration + purpose + name + plus
    : '<span class="prod-head">' + name + plus + '</span>' + illustration + purpose + availability;
  return (
    '<button class="product ' +
    key +
    '" data-product="' +
    n +
    '" aria-haspopup="dialog"' +
    status +
    '>' +
    contents +
    '</button>'
  );
}

function choiceButton(item) {
  return (
    '<button class="demo-card" data-choice="' +
    item.id +
    '">' +
    item.icon +
    '<span>' +
    item[lang][0] +
    '</span></button>'
  );
}

function catalog() {
  $('#catalog').innerHTML = productCard('talk');
  $('#groups').innerHTML = groups
    .map(
      ([need, keys]) =>
        '<section aria-labelledby="group-' +
        need +
        '"><h3 id="group-' +
        need +
        '">' +
        t[need] +
        '</h3>' +
        '<div class="products-row">' +
        keys.map(productCard).join('') +
        '</div></section>'
    )
    .join('');
}

function translate() {
  t = data[lang];
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.title = 'OpenVez — ' + t.motto;
  $('meta[name=description]').content = t.intro;
  $('#infographic-thumb').src = 'assets/' + posterFile(lang) + '-thumb.webp';
  $$('[data-i]').forEach((el) => (el.textContent = t[el.dataset.i]));
  $('#lang-code').textContent = lang === 'pt' ? 'PT-BR' : 'EN';
  $$('[data-locale]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.locale === lang)));
  $('#lang-toggle').setAttribute('aria-label', t.language + ' · ' + $('#lang-code').textContent);
  for (const [sel, key] of [
    ['#access', 'access'],
    ['#mobile-toggle', 'menu'],
    ['#close-modal', 'close'],
    ['#links', 'menu'],
  ])
    $(sel).setAttribute('aria-label', t[key]);
  $('#product-menu').innerHTML =
    products
      .map((_, n) => {
        return (
          '<button class="' +
          id(n) +
          '" aria-haspopup="dialog" data-product="' +
          n +
          '"><span class="mini">' +
          icon(id(n)) +
          '</span>OpenVez ' +
          products[n][0] +
          '</button>'
        );
      })
      .join('') +
    '<a href="#products" class="all">' +
    t.all +
    '</a>';
  catalog();
  $('#principles').innerHTML = t.principles
    .map(([ic, h, p]) => '<div>' + icon(ic) + '<div><h4>' + h + '</h4><p>' + p + '</p></div></div>')
    .join('');
  $('#questions').innerHTML = t.qa
    .map(([h, p]) => '<details><summary>' + h + icon('plus') + '</summary><p>' + p + '</p></details>')
    .join('');
}
const modal = $('#modal'),
  body = $('#modal-body'),
  mobile = $('#mobile-toggle');
const buttons = ['#lang-toggle', '#products-toggle', '#mobile-toggle'].map($);
function setOpen(b, v) {
  b.setAttribute('aria-expanded', v);
  if (b === mobile) {
    $('#links').classList.toggle('open', v);
    b.innerHTML = icon(v ? 'x' : 'menu');
  } else document.getElementById(b.getAttribute('aria-controls')).hidden = !v;
}
function closeMenus() {
  buttons.forEach((b) => setOpen(b, false));
}
let utter;
function stopVoice() {
  if (!utter) return;
  utter = null;
  try {
    window.speechSynthesis.cancel();
  } catch {}
  if ($('#speak')) $('#speak').innerHTML = icon('volume') + t.speak;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopVoice();
});
window.addEventListener('pagehide', () => {
  stopVoice();
  if (modal.open) modal.close();
  body.replaceChildren();
});
function show(name, content) {
  stopVoice();
  closeMenus();
  modal.className = name;
  body.innerHTML = content;
  modal.setAttribute('aria-labelledby', name === 'demo' ? 'demo-title' : 'modal-title');
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  const h = $('#modal-title');
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
  if (h.getBoundingClientRect().bottom > modal.getBoundingClientRect().bottom) {
    h.scrollIntoView({ block: 'start' });
  }
}
function talkLink() {
  const link = $('#open-talk').cloneNode(true);
  link.removeAttribute('id');
  return link.hidden ? '' : link.outerHTML;
}

function detail(n) {
  const [, description, example] = textFor(n);
  const actions =
    n === 0
      ? talkLink() +
        '<button class="btn ' +
        ($('#open-talk').hidden ? 'primary' : 'secondary') +
        '" data-demo>' +
        t.try +
        '</button>'
      : '<button class="btn secondary" id="back" data-back="' + n + '">' + t.back + '</button>';
  show(
    'detail ' + id(n),
    '<div class="picture">' +
      art(n) +
      '</div>' +
      badge(n) +
      '<h2 class="prod-name" id="modal-title">' +
      title(n) +
      '</h2>' +
      '<div class="example"><h3>' +
      t.example +
      '</h3><p>' +
      example +
      '</p></div>' +
      '<p>' +
      description +
      '</p>' +
      actions
  );
}

function demoTag() {
  return '<strong class="kicker" id="demo-title">OpenVez Talk · ' + t.name + '</strong>';
}

function demo(focusId) {
  show(
    'demo',
    demoTag() +
      '<h2 id="modal-title">' +
      t.ask +
      '</h2><p>' +
      t.hint +
      '</p>' +
      '<div class="board">' +
      choices.map(choiceButton).join('') +
      '</div>'
  );
  if (focusId) body.querySelector('[data-choice="' + focusId + '"]').focus();
}

// Keep the choice and its phase only in the current dialog's handlers.
// Resume restores that phase. Only the explicit confirmation advances it.
function turn(choice, confirmed = false, paused = false) {
  const item = paused ? moreTime : choice;
  const message = item[lang][1];
  const status = paused ? t.paused : confirmed ? t.done : t.confirm;
  const action = (id, label, symbol, primary = false) =>
    '<button id="' +
    id +
    '" class="btn ' +
    (primary ? 'primary' : 'secondary') +
    '">' +
    (symbol ? icon(symbol) : '') +
    label +
    '</button>';
  let actions = '';
  if (paused) {
    actions = action('resume', t.resume, 'reset', true);
  } else if (!confirmed) {
    actions = action('confirm', t.yes, 'check', true);
  }
  if (choice) actions += action('correct', t.no, 'reset');
  if (!paused) actions += action('pause', moreTime[lang][0], 'clock');
  const showing = confirmed && !paused;
  show(
    'demo',
    demoTag() +
      '<h2 id="modal-title" class="selected"><span>' +
      status +
      '</span>' +
      item.icon +
      '<strong>' +
      message +
      '</strong></h2>' +
      '<div class="actions">' +
      actions +
      '</div>' +
      (showing
        ? '<div class="playback">' +
          action('speak', t.speak, 'volume') +
          '<button class="big-message">' +
          t.expand +
          '</button></div><p role="status" id="audio-state"></p>' +
          '<div class="actions">' +
          action('again', t.again, 'grid') +
          talkLink() +
          '</div>'
        : '')
  );

  if (choice) $('#correct').onclick = () => demo(choice.id);
  if (paused) {
    $('#resume').onclick = () => (choice ? turn(choice, confirmed) : demo('more_time'));
    return;
  }
  $('#pause').onclick = () => turn(choice, confirmed, true);
  if (!confirmed) {
    $('#confirm').onclick = () => turn(choice, true);
    return;
  }
  $('#again').onclick = () => demo();
  $('#speak').onclick = () => play(message);
  $('.big-message').onclick = () => {
    show('bigview', item.icon + '<h2 id="modal-title">' + message + '</h2>' + action('back-message', t.backMessage));
    $('#back-message').onclick = () => turn(choice, true);
  };
}

function play(message) {
  const button = $('#speak');
  const status = $('#audio-state');
  const failed = () => {
    stopVoice();
    status.textContent = t.unavailable;
  };
  if (utter) return stopVoice();
  status.textContent = '';
  try {
    const voices = window.speechSynthesis.getVoices().filter((v) => v.localService === true);
    const locale = lang === 'pt' ? 'pt-BR' : 'en-US';
    const voice =
      voices.find((v) => v.lang === locale) || voices.find((v) => v.lang.toLowerCase().split('-')[0] === lang);
    if (!voice) return failed();
    const speech = new SpeechSynthesisUtterance(message);
    utter = speech;
    speech.voice = voice;
    speech.lang = voice.lang;
    speech.onend = () => {
      if (utter === speech) stopVoice();
    };
    speech.onerror = () => {
      if (utter === speech) failed();
    };
    button.innerHTML = icon('volume') + t.stop;
    window.speechSynthesis.speak(speech);
  } catch {
    failed();
  }
}

function settings() {
  const root = document.documentElement;
  root.style.setProperty('--ratio', 1 + level / 8);
  root.classList.toggle('large', level > 0);
  root.classList.toggle('contrast', contrast);
  root.classList.toggle('quiet', quiet);
  if ($('#percentage')) {
    $('#percentage').textContent = (100 + level * 12.5).toLocaleString(document.documentElement.lang) + '%';
    $('#smaller').disabled = level <= 0;
    $('#bigger').disabled = level >= 8;
    $('#contrast').checked = contrast;
    $('#quiet').checked = quiet;
  }
}
function access() {
  show(
    'preferences',
    '<h2 id="modal-title">' +
      t.access +
      '</h2><div class="setting"><strong>' +
      t.size +
      '</strong><div class="scale"><button id="smaller" aria-label="' +
      t.small +
      '">' +
      icon('minus') +
      '</button><output id="percentage"></output><button id="bigger" aria-label="' +
      t.big +
      '">' +
      icon('plus') +
      '</button></div></div><label class="setting"><strong>' +
      t.contrast +
      '</strong><input role="switch" type="checkbox" id="contrast"></label><label class="setting"><strong>' +
      t.less +
      '</strong><input role="switch" type="checkbox" id="quiet"></label><button id="reset" class="btn secondary">' +
      icon('reset') +
      t.reset +
      '</button>'
  );
  settings();
  function update() {
    const focus = document.activeElement;
    save('level', level);
    save('contrast', +contrast);
    save('quiet', +quiet);
    settings();
    if (focus.disabled) $(level === 0 ? '#bigger' : '#smaller').focus();
  }
  $('#smaller').onclick = () => {
    level = Math.max(0, level - 1);
    update();
  };
  $('#bigger').onclick = () => {
    level = Math.min(8, level + 1);
    update();
  };
  $('#contrast').onchange = (e) => {
    contrast = e.target.checked;
    update();
  };
  $('#quiet').onchange = (e) => {
    quiet = e.target.checked;
    update();
  };
  $('#reset').onclick = () => {
    level = 0;
    contrast = quiet = false;
    update();
  };
}
document.addEventListener('click', (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
    return;
  }
  const b = e.target.closest('button,a');
  if (!b) {
    if (!e.target.closest('.dropdown')) closeMenus();
    return;
  }
  if (buttons.includes(b)) {
    const next = b.getAttribute('aria-expanded') !== 'true';
    buttons.filter((x) => x !== b && !(x === mobile && b.id === 'products-toggle')).forEach((x) => setOpen(x, false));
    setOpen(b, next);
    if (next && b === mobile) $('#links a').focus();
    return;
  }
  if (b.closest('#product-menu') && b.dataset.product !== undefined)
    ($('#links').classList.contains('open') ? mobile : $('#products-toggle')).focus();
  closeMenus();
  if (b.dataset.locale) {
    lang = b.dataset.locale;
    save('lang', lang);
    translate();
    $('#lang-toggle').focus();
    active();
    return;
  }
  if (b.dataset.product !== undefined) detail(+b.dataset.product);
  if (b.hasAttribute('data-demo')) demo();
  if (b.hasAttribute('data-choice')) {
    const choice = choices.find((c) => c.id === b.dataset.choice);
    if (choice === moreTime) turn(null, false, true);
    else turn(choice);
  }
  if (b.id === 'access' || b.matches('.footer-access')) access();
  if (b.id === 'poster' || b.id === 'preview-poster') showPoster(lang);
  if (b.id === 'privacy') show('privacy', '<h2 id="modal-title">' + t.privacy + '</h2><p>' + t.private + '</p>');
  if (b.id === 'back') {
    const card = $('main .product[data-product="' + b.dataset.back + '"]');
    modal.close();
    card.focus();
  }
  if (b.id === 'close-modal') modal.close();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.repeat && modal.open) e.preventDefault();
  if (e.key === 'Escape' && !modal.open) {
    const b = buttons.find((btn) => btn.getAttribute('aria-expanded') === 'true');
    if (b) {
      setOpen(b, false);
      b.focus();
    }
  }
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('header')) closeMenus();
});
modal.onclose = () => {
  if (!modal.open) {
    stopVoice();
    body.replaceChildren();
  }
};
function active() {
  $('#header').classList.toggle('scrolled', scrollY > 6);
  const a = ['#home', '#products', '#about', '#faq'];
  let idx = 0;
  a.forEach((s, i) => {
    if ($(s).getBoundingClientRect().top <= innerHeight * 0.3) idx = i;
  });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) idx = 3;
  $$('#links>a,#products-toggle').forEach((b, i) => {
    b.classList.toggle('current', idx === i);
    if (idx === i) b.setAttribute('aria-current', 'location');
    else b.removeAttribute('aria-current');
  });
}
$$('[data-icon]').forEach((i) => {
  i.setAttribute('aria-hidden', 'true');
  i.innerHTML = svg(i.dataset.icon);
});
settings();
translate();
active();
window.addEventListener('scroll', active, { passive: true });
window.addEventListener('resize', active);
