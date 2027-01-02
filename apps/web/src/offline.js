export async function watchOffline(report) {
  // Only a production build ships a manifest and service worker.
  if (!document.querySelector('link[rel="manifest"]')) return;
  const url = new URL('./sw.js', document.baseURI).href;
  let pending;
  function unavailable() {
    pending?.close();
    report(false, false);
  }

  try {
    const workers = navigator.serviceWorker;
    const initial = workers.controller;
    function verify() {
      pending?.close();
      const worker = workers.controller;
      if (worker?.scriptURL !== url) return;
      const { port1, port2 } = new MessageChannel();
      pending = port1;
      port1.onmessage = (event) => {
        port1.close();
        if (workers.controller === worker) report(event.data === true, worker === initial);
      };
      worker.postMessage('check-offline', [port2]);
    }
    workers.addEventListener('controllerchange', verify);
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) verify();
    });

    const registration = await workers.register(url, { updateViaCache: 'none' });
    function watchInstall() {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'redundant') unavailable();
      });
    }
    registration.addEventListener('updatefound', watchInstall);
    watchInstall();
    if (workers.controller?.scriptURL === url) verify();
    else if (!registration.installing && !registration.active) unavailable();
  } catch {
    unavailable();
  }
}
