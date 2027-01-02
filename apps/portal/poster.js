'use strict';

// Both the picture and its text alternative come from content.js.
function posterFile(locale) {
  return locale === 'pt' ? 'OpenVez-PT-BR' : 'OpenVez-EN';
}
function showPoster(locale) {
  const copy = data[locale],
    file = posterFile(locale);
  const items = products
    .map(([name, pt, en]) => '<dt>OpenVez ' + name + '</dt><dd>' + (locale === 'pt' ? pt : en)[0] + '</dd>')
    .join('');
  show(
    'poster',
    '<h2 id="modal-title">' +
      copy.poster +
      '</h2>' +
      '<div class="poster-actions"><a class="btn primary" id="save-poster" href="assets/' +
      file +
      '.png" download="' +
      file +
      '.png">' +
      icon('download') +
      copy.download +
      '</a>' +
      '<button class="btn secondary" id="zoom" aria-pressed="false" aria-controls="poster-frame">' +
      icon('plus') +
      copy.zoom +
      '</button></div>' +
      '<details><summary>' +
      copy.posterAccessible +
      icon('plus') +
      '</summary>' +
      '<p><strong>' +
      copy.motto +
      '</strong> ' +
      copy.posterSubtitle +
      '</p><dl>' +
      items +
      '</dl><p>' +
      copy.posterStatus +
      '</p>' +
      '<dl><dt>' +
      copy.missionTitle +
      '</dt><dd>' +
      copy.mission +
      '</dd><dt>' +
      copy.visionTitle +
      '</dt><dd>' +
      copy.vision +
      '</dd>' +
      '<dt>' +
      copy.valuesTitle +
      '</dt><dd>' +
      copy.principles.map((p) => p[1]).join(' · ') +
      '</dd></dl></details>' +
      '<div id="poster-frame" tabindex="0" role="region" aria-label="' +
      copy.poster +
      '"><img width="2160" height="2880" alt="' +
      copy.posterAlt +
      '" src="assets/' +
      file +
      '.png"></div>'
  );
  const frame = $('#poster-frame'),
    zoom = $('#zoom');
  zoom.onclick = () => {
    const on = frame.classList.toggle('zoomed');
    zoom.setAttribute('aria-pressed', String(on));
    zoom.innerHTML = on ? icon('minus') + copy.fit : icon('plus') + copy.zoom;
    frame.scrollTo(0, 0);
  };
}
