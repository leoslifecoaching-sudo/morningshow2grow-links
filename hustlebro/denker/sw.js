/* Erst das Netz, dann der Speicher: immer die neueste Version, und ohne Internet geht es trotzdem. */
const C='denker';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','fragen.json','duell.js','zug.js','peerjs.min.js','qrcode.js','logo.svg','gesicht.svg','/fonts/anton-latin.woff2','/fonts/inter-latin.woff2'])))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
