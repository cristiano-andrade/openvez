const release = "F8aybpie0Iwo5gPp8XsrQd+vbCkORK0MO3gaZt0zUU8=";
const assets = {
  "app-f689948f6f8249c9.css": "sha256-8na2MYB7ReVDgjR7EO5xziXH4hMn43KVWlc03olspwo=",
  "controls-06f312cd20245aa0.css": "sha256-VhEstVpcalOy4NXvZwbtP+zYQ+JQwhRG2bN0OZjLcHc=",
  "fonts/DMSans_400Regular.ttf": "sha256-IMy5BJjYylEbsL4xp07M1fKfvhFhhS73J4G3A5KemOw=",
  "fonts/DMSans_700Bold.ttf": "sha256-N2SizmL6lVlsMxXBoMo3nnz4J+05fJf8A2klubILdNw=",
  "fonts/nunito-bold.ttf": "sha256-rUQ+R5kMX8SyY2k7MBi3gHhoJjuMQsyxEV4DAViTGWA=",
  "icons/talk-180.png": "sha256-WMaIRyZsVb/rmE6pEzjb5QVEXPeFQH2EsKbWC19P11g=",
  "icons/talk-192.png": "sha256-ckyinvgjPftkb7Caz38vbK0jEdlcL9vVJTOYr6AkLf4=",
  "icons/talk-512.png": "sha256-zgvhIpY5F0nRODJIFaxEJo2PmgOwZE7g2S7Nju1mVgM=",
  "index.html": "sha256-bW2SVF0ayckjxkOZsOvnNZqgufqzvcVURi5sZzHHBAc=",
  "manifest.webmanifest": "sha256-ZwLbMQ9pW2TLqGZDaoBNLcbZersZ672NS+AGQ8MCuQs=",
  "mark.svg": "sha256-84Xlh2xn3rsA45Usp09krqmujvP/eLur7fi58YrGTNc=",
  "openvez-web-09078711ee1d8651.js": "sha256-QSPt7YOKpfwC+CSPBVbCFt1+niKImd6SA2CgfaGB31o=",
  "openvez-web-b0c4576c1fd49bc0_bg.wasm": "sha256-8ZLP79qziFi0dVYG9vhfL7eQ7deRLyriSHjhfgYyTQg=",
  "openvez.svg": "sha256-5Qk2mK435lkC7iP0OHjEM2Ni9eXzfLywxih8h5c9sFM=",
  "snippets/openvez-web-8ec9f1c5f9947655/src/connection.js": "sha256-xIK1mQqld+ykwQ3LgIiCIHJjwhZsjzHxrVFBwffNL0o=",
  "snippets/openvez-web-8ec9f1c5f9947655/src/offline.js": "sha256-yF+ofRgmCYNkUYf+l0QdqLrwyPDnB5dsJQje4NdyjRE=",
  "snippets/openvez-web-8ec9f1c5f9947655/src/pictures.js": "sha256-LkAAAVHPjlOlIsylbpXy2aZ00xug38YqG3keuj8zwoM=",
  "snippets/openvez-web-8ec9f1c5f9947655/src/speech.js": "sha256-SdcIUvViZnklk7zyp4L0ej/olHZxmmF8VEOVQ6m6+Ak=",
  "snippets/openvez-web-8ec9f1c5f9947655/src/storage.js": "sha256-SSShK11RLFCDma6fwisX8wL2lljR4WkZ8XG63opBnXA=",
  "tokens-8a4a66b5d593d139.css": "sha256-UqzpQTOGOhAXA06gvUqDE/FlQVrAPihr6jl1bqLLcFY="
};
// build-offline.mjs supplies release and assets for this build only.
const scope = self.registration.scope;
const prefix = 'openvez-talk:' + scope + ':';
const name = prefix + release;
const urls = new Map(Object.entries(assets).map(([file, integrity]) =>
  [new URL(file, scope).href, integrity]));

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
  const requests = [...urls].map(([url, integrity]) => new Request(url, {
    integrity, cache: 'no-store', credentials: 'omit', redirect: 'error'
  }));
  await cache.addAll(requests);
  if (!await complete()) throw new Error('Incomplete offline release');
  return true;
}

self.addEventListener('install', event => event.waitUntil(download().catch(async error => {
  await caches.delete(name);
  throw error;
})));

// Let the browser wait for every tab using the previous worker to close.
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== name) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = request.url === scope ? new URL('index.html', scope).href : request.url;
  if (!urls.has(url)) return;
  event.respondWith(caches.match(url, { cacheName: name }).then(hit => hit || fetch(request)));
});

self.addEventListener('message', event => {
  if (event.data !== 'check-offline' || !event.ports[0]) return;
  // Refill an evicted entry only from the same release. addAll commits atomically.
  event.waitUntil(complete().then(ok => ok || download()).catch(() => false)
    .then(ok => event.ports[0].postMessage(ok)));
});
