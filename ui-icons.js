function svg(name) {
  const shapes = {
    shield: '<path d="M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8.5 11.5l2.5 2.4 4.5-5"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/>',
    learn: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5.4 9l3.2.5M15.4 9.5l3.2-.5"/>',
    focus: '<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    listen: '<rect x="2" y="4" width="20" height="16" rx="4"/><path d="M6 14h2m3 0h6m-6-4h6M6 10h2"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M3 12h18"/>',
    access: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="6.8" r="1.4" fill="currentColor" stroke="none"/><path d="m6.8 9.6 5.2.9 5.2-.9M12 10.5v3.1m-3 4.6 3-4.6 3 4.6"/>',
    menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/>',
    play: '<circle cx="12" cy="12" r="9.5"/><path d="M10 8.5v7l5.5-3.5z" fill="currentColor" stroke-width="1.3"/>',
    rays: '<path stroke-width="2.9" d="M18 7 13 2.7M14 12 4 11M17 17l-6 3.5"/>',
    image: '<rect x="2.5" y="3.5" width="19" height="17" rx="3"/><circle cx="8" cy="9" r="1.6"/><path d="m4 19 5-5 3 3 5-6 4 4"/>',
    x: '<path d="M5 5 19 19M5 19 19 5"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.8 2.1"/>',
    talk: '<path d="M7 3.5h10a4.5 4.5 0 0 1 4.5 4.5v5a4.5 4.5 0 0 1-4.5 4.5h-7L4 21v-4.7A4.5 4.5 0 0 1 2.5 13V8A4.5 4.5 0 0 1 7 3.5Z"/><path stroke-width="2.6" d="M7.5 10.5h.01m4.49 0h.01m4.49 0h.01"/>',
    sight: '<path d="M2 12S5.5 5 12 5s10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3.2"/>',
    voice: '<path d="M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4"/>',
    memory: '<rect x="3" y="4.5" width="18" height="17" rx="3"/><path d="M7.5 2v5m9-5v5M3 10h18m-13 5 2.5 2.5L16 13"/>',
    care: '<path d="M12 11C3 5 9 0 12 4c3-4 9 1 0 7ZM3 14h3l4-1 4 1a2 2 0 0 1 0 4h-4m5-1 4-3c2-1.5 4 1.2 2 3l-6 4H9l-4-1H3M2 13v8"/>',
    core: '<path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    minus: '<path d="M5 12h14"/>',
    volume: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
    heart: '<path d="M12 21 4 13C-2.5 6.5 6.3-1.7 12 5.5 17.7-1.7 26.5 6.5 20 13Z"/>',
    code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2c0-5.5 14-5.5 14 0v2m0-17a4 4 0 0 1 0 8m2 3c3 1 4 2.1 4 4v2"/>'
  };
  return Object.prototype.hasOwnProperty.call(shapes, name)
    ? '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">' + shapes[name] + '</svg>'
    : '';
}
