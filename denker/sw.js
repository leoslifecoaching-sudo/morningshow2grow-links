/* Erst das Netz, dann der Speicher: immer die neueste Version, und ohne Internet geht es trotzdem. */
const C='denker';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','fragen.json','duell.js','neu.js','post.js','geraet.js','zug.js','app-180.png','peerjs.min.js','qrcode.js','logo.svg','gesicht.svg','/fonts/anton-latin.woff2','/fonts/inter-latin.woff2'])))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
/* Push: entschlüsseln, für die App hinlegen, Bescheid sagen. Safari verlangt zu jedem Push eine sichtbare Meldung */
const un64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
self.addEventListener('push',e=>e.waitUntil((async()=>{let o={m:'Es gibt etwas Neues in deinen Spielen.'};
 try{const d=e.data.json();if(d.event==='subscription_expiring')o={m:'Öffne die Spielefabrik kurz, damit du weiter Bescheid bekommst.'};
 else{const c=await caches.open('hb-post'),ib=await(await c.match(new URL('_ib',self.registration.scope))).json(),u=un64(d.message.message),k=await crypto.subtle.importKey('raw',un64((ib.l.find(x=>x.t===d.message.topic)||ib.l[0]).k),'AES-GCM',false,['decrypt']);
  o=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12))));
  if(!o.test&&/^[a-z0-9]{6,12}$/.test(o.i))await c.put(new URL('_p/'+o.i,self.registration.scope),new Response(d.message.message,{headers:{'x-dran':o.d?'1':'0'}}))}}catch(x){}
 await self.registration.showNotification('Spielefabrik',{body:String(o.m||'Du bist dran!').slice(0,140),icon:'app-180.png',badge:'app-180.png',tag:o.i||'info',renotify:true,data:{i:o.test?'':o.i||''}});
 for(const w of await clients.matchAll({type:'window',includeUncontrolled:true}))w.postMessage({push:1,test:o.test||0});
 try{const n=(await(await caches.open('hb-post')).keys()).filter(q=>q.url.includes('/_p/')).length;if(n)await navigator.setAppBadge?.(n)}catch(x){}})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const i=e.notification.data?.i||'';e.waitUntil((async()=>{const w=(await clients.matchAll({type:'window',includeUncontrolled:true})).find(w=>w.url.startsWith(self.registration.scope));
 if(w){await w.focus();return w.postMessage({spiel:i||'-'})}return clients.openWindow(self.registration.scope+(i?'#spiel='+i:''))})())});
