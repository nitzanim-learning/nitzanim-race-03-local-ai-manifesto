const PREFIX = 'nitzanim-race03-shell-';
const SHELL = `${PREFIX}design-lab-v5`;
const root = new URL(self.registration.scope);
const entry = new URL('index.html',root).href;
const assets = new Set(['./','index.html','css/design-lab.css','css/race-free-entry.css','css/race-assist.css','css/nitzanim-official.webp','css/nitzi-v5.svg','css/secular-one-he.woff2','js/design-rules.mjs','js/design-lab.mjs','js/race-free-entry.js','js/race-assist.js'].map(file=>new URL(file,root).href));
self.addEventListener('install', event => event.waitUntil(caches.open(SHELL).then(cache => cache.addAll([...assets].map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==SHELL).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event => {
  const request=event.request, url=new URL(request.url);
  if (request.method!=='GET' || request.headers.has('range') || url.origin!==root.origin) return;
  const nav=request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL(entry).pathname);
  const key=nav?entry:url.href;
  if (!assets.has(key)) return;
  event.respondWith(caches.open(SHELL).then(async cache => (await cache.match(key)) || fetch(request)));
});
