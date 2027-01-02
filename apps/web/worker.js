// build-offline.mjs supplies release and assets for this build only.
const scope = self.registration.scope;
const prefix = 'openvez-talk:' + scope + ':';
const name = prefix + release;
const urls = new Map(Object.entries(assets).map(([file, integrity]) => [new URL(file, scope).href, integrity]));

async function complete() {
  const cache = await caches.open(name);
  for (const [url, integrity] of urls) {
    const response = await cache.match(url);
    if (!response?.ok) return false;
    const type = response.headers.get('content-type')?.split(';')[0];
    if (url.endsWith('.js') && !['text/javascript', 'application/javascript'].includes(type)) return false;
    if (url.endsWith('.html') && type !== 'text/html') return false;
    if (url.endsWith('.css') && type !== 'text/css') return false;
    if (url.endsWith('.wasm') && type !== 'application/wasm') return false;
    if (url.endsWith('.png') && type !== 'image/png') return false;
    const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
    if ('sha256-' + btoa(String.fromCharCode(...new Uint8Array(digest))) !== integrity) return false;
  }
  return true;
}

async function download() {
  const cache = await caches.open(name);
  const requests = [...urls].map(
    ([url, integrity]) =>
      new Request(url, {
        integrity,
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
      })
  );
  await cache.addAll(requests);
  if (!(await complete())) throw new Error('Incomplete offline release');
  return true;
}

self.addEventListener('install', (event) =>
  event.waitUntil(
    download().catch(async (error) => {
      await caches.delete(name);
      throw error;
    })
  )
);

// Let the browser wait for every tab using the previous worker to close.
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
      await self.clients.claim();
    })()
  )
);

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = request.url === scope ? new URL('index.html', scope).href : request.url;
  if (!urls.has(url)) return;
  event.respondWith(caches.match(url, { cacheName: name }).then((hit) => hit || fetch(request)));
});

self.addEventListener('message', (event) => {
  if (event.data !== 'check-offline' || !event.ports[0]) return;
  // Refill an evicted entry only from the same release. addAll commits atomically.
  event.waitUntil(
    complete()
      .then((ok) => ok || download())
      .catch(() => false)
      .then((ok) => event.ports[0].postMessage(ok))
  );
});
