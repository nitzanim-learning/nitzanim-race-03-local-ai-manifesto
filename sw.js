const CACHE='nitzanim-race03-shell-v6';
const scope=new URL(self.registration.scope);
const files=['./','./index.html','./press.css','./js/prompt-builder.css','./js/prompt-builder.js','./js/ai-engine.js','./js/model-worker.js','./js/gatekeeper.js','./data/manifesto-prompts.json'].map(file=>new URL(file,scope).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('nitzanim-race03-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);url.search='';
  const navigation=event.request.mode==='navigate'&&(url.href===files[0]||url.href===files[1]);
  if(navigation){event.respondWith(fetch(event.request).then(response=>{if(response.ok)return response;return caches.open(CACHE).then(cache=>cache.match(files[0])).then(cached=>cached||response);}).catch(()=>caches.open(CACHE).then(cache=>cache.match(files[0]))));return;}
  if(files.includes(url.href))event.respondWith(caches.open(CACHE).then(cache=>cache.match(url.href)).then(cached=>cached||fetch(event.request)));
});
