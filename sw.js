const SHELL = 'nitzanim-race03-shell-v5-ux12';
// Intentionally not deleted with the shell; URLs include the pinned version.
const RUNTIME = 'nitzanim-race03-model-runtime';
const scope = new URL(self.registration.scope);
const modelRuntime = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/';
const runtimeFiles = new Set(['transformers.min.js','ort-wasm-simd-threaded.jsep.mjs','ort-wasm-simd-threaded.jsep.wasm'].map(p => new URL(p, modelRuntime).href));
const files = new Set(['./','./index.html','./press.css','./js/prompt-builder.css','./css/tokens.css','./css/v4.css','./js/v4.js','./css/v5.css','./css/nitzi-v5.svg', './css/race-free-entry.css', './css/race-assist.css', './js/race-assist.js', './css/race-practice.css', './js/race-practice.js', './js/race-free-entry.js', './css/nitzanim-official.png','./css/secular-one-he.woff2','./js/experience-v5.js','./js/station-v5.js','./js/ai-engine-v4.js','./js/model-worker-v4.js','./data/manifesto-prompts.json'].map(file=>new URL(file,scope).href));
self.addEventListener('install', event => event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(Array.from(files, file => new Request(file, {cache:'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('nitzanim-race03-shell-') && key !== SHELL).map(key => caches.delete(key)))).then(() => self.clients.claim())));
async function refresh(cache, key, request) {
  const response = await fetch(request);
  if (response.ok && response.status === 200) {
    try { await cache.put(key, response.clone()); } catch (error) { /* Network result is still useful. */ }
  }
  return response;
}
async function cacheFirst(name, key, request) {
  const cache = await caches.open(name);
  return await cache.match(key) || refresh(cache, key, request);
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (runtimeFiles.has(url.href)) {
    // The station only caches the runtime files, not large model weights twice.
    // The versioned model artifacts remain managed by Transformers.js Cache Storage.
    event.respondWith(cacheFirst(RUNTIME, url.href, request));
    return;
  }
  url.search = '';
  url.hash = '';
  const key = url.href;
  const navigation = request.mode === 'navigate' && (key === scope.href || key === new URL('index.html',scope).href);
  if (!files.has(key)) return;
  if (navigation) {
    event.respondWith(caches.open(SHELL).then(async cache => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
        return await cache.match(key) || response;
      } catch (error) { return await cache.match(key) || Response.error(); }
    }));
  } else if (url.pathname.endsWith('.json')) {
    const cache = caches.open(SHELL);
    const network = cache.then(c => refresh(c, key, request));
    event.waitUntil(network.catch(() => {}));
    event.respondWith(cache.then(c => c.match(key)).then(cached => cached || network));
  } else {
    event.respondWith(cacheFirst(SHELL, key, request));
  }
});
