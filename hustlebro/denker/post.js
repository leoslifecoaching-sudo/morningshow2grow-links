/* Post zwischen den Handys: verschlüsselt über ntfy.sh (frei, ohne Konto). Jedes Gerät hat einen zufälligen Briefkasten S.ib={t:Kanal,k:Schlüssel}.
   Ist die App offen, kommt die Post über eine stehende Verbindung, sonst als Push über sw.js. ntfy hebt Nachrichten 12 Stunden auf. */
const NT=window.NTFY||'https://ntfy.sh',VAPID='BEMjM0sNxh41x0a6Lz3YaqkJ7AUhZefxsOQgw-at69i0fM1CybVBcj7-QQXf4N_tPCgFnOXdRbQ5jrSrr9Yg9Lc';
const ADR=/^hb[0-9a-f]{28}\.[\w-]{22}(\.p)?$/,b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
if(!S.ib)S.ib={t:'hb'+[...crypto.getRandomValues(new Uint8Array(14))].map(x=>x.toString(16).padStart(2,'0')).join(''),k:b64(crypto.getRandomValues(new Uint8Array(16)))};
S.aus=S.aus||[];S.tot=S.tot||[];save();
const kaesten=()=>[S.ib,...(S.alt||[])];
const meine=()=>S.ib.t+'.'+S.ib.k+(S.push||Object.values(S.pd||{}).some(Boolean)?'.p':''),istMeine=a=>!!a&&kaesten().some(k=>k.t===a.split('.')[0]);
const aes=k=>crypto.subtle.importKey('raw',un64(k),'AES-GCM',false,['encrypt','decrypt']);
async function pZu(k,o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(k),new TextEncoder().encode(JSON.stringify(o))));return b64(new Uint8Array([...iv,...c]))}
async function auf1(t,k){const u=un64(t);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},await aes(k),u.slice(12))))}
/* Ausgang: bleibt liegen, bis es geklappt hat. Je Spiel zählt nur der neueste Stand */
let pLauf=null;
function sende(adr,o){S.aus=S.aus.filter(x=>x.o.i!==o.i||x.a!==adr).concat({a:adr,o,t:Date.now()});save();return leeren()}
const leeren=()=>pLauf||(pLauf=(async()=>{let gut=true;for(const x of[...S.aus]){try{const[t,k]=x.a.split('.'),r=await fetch(NT+'/'+t,{method:'POST',body:await pZu(k,x.o)});if(!r.ok)throw r.status;S.aus=S.aus.filter(y=>y!==x);save()}catch(e){gut=false}}return gut})().finally(()=>{pLauf=null;if(['zug','freunde'].includes(v)&&!Z?.pl&&document.activeElement?.tagName!=='INPUT')draw()}));
const liegt=i=>S.aus.some(x=>x.o.i===i);
/* Eingang */
let es=null,pTest='',pKette=Promise.resolve();
async function post(t,kanal){let o;const s=S.sy?.t===kanal;for(const k of s?[S.sy]:kaesten())try{o=await auf1(t,k.k);break}catch(e){}if(!o)return;if(s)return gPost(o);if(o.test){if(pTest==='wartet'){pTest='kanal';pZeig()}return}if(typeof zPost==='function')zPost(o)}
const pZeig=()=>{if(v==='freunde'&&document.activeElement?.tagName!=='INPUT')draw()};
async function abholen(){if(!self.caches)return;try{const c=await caches.open('hb-post');for(const q of await c.keys()){if(!q.url.includes('/_p/'))continue;const t=await(await c.match(q)).text();await c.delete(q);await post(t)}}catch(e){}}
function horch(){if(document.hidden){es?.close();es=null;return}leeren();if(es||!(Object.keys(S.duo).length||S.push||S.sy))return;
 es=new EventSource(`${NT}/${[...kaesten(),...(S.sy?[S.sy]:[])].map(k=>k.t).join()}/sse?since=${S.ibz||'12h'}`);es.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.event!=='message')return;S.ibz=Math.max(S.ibz||0,m.time);save();pKette=pKette.then(()=>post(m.message,m.topic)).catch(()=>{})}catch(x){}}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)abholen();horch()});addEventListener('online',()=>leeren());
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.push){if(e.data.test){pTest='da';pZeig()}abholen()}if(e.data?.spiel)abholen().then(()=>zHin(e.data.spiel))});
/* Push an- und ausschalten */
const pGeht=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
async function pReg(){const r=await navigator.serviceWorker.register('sw.js');if(!r.active)await new Promise(j=>{const w=r.installing||r.waiting;if(!w)return j();w.addEventListener('statechange',()=>w.state==='activated'&&j())});return r}
async function pAn(){const r=await pReg();const c=await caches.open('hb-post');await c.put(new Request(new URL('_ib',location.href)),new Response(JSON.stringify({l:kaesten()})));
 const s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:un64(VAPID)}),j=s.toJSON();
 const a=await fetch(NT+'/v1/webpush',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:j.endpoint,auth:j.keys.auth,p256dh:j.keys.p256dh,topics:kaesten().map(k=>k.t)})});if(!a.ok)throw Error('Dienst '+a.status);S.push=1;S.pt=Date.now();save()}
async function pEin(){if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted'){pTest='nein';return draw()}pTest='laedt';draw();try{await pAn();horch();await pProbe()}catch(e){pTest='fehler';draw()}}
async function pProbe(){pTest='wartet';draw();const o={a:meine(),o:{i:'test',test:1,m:'Klappt! So sagen wir dir Bescheid, wenn du dran bist.'}};
 try{const[t,k]=o.a.split('.'),r=await fetch(NT+'/'+t,{method:'POST',body:await pZu(k,o.o)});if(!r.ok)throw 0}catch(e){pTest='fehler';return draw()}setTimeout(()=>{if(pTest==='wartet'||pTest==='kanal'){pTest='stumm';pZeig()}},20000)}
async function pAus(){try{const r=await pReg(),s=await r.pushManager.getSubscription();if(s){const j=s.toJSON();await fetch(NT+'/v1/webpush',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:j.endpoint,auth:j.keys.auth})}).catch(()=>{});await s.unsubscribe()}}catch(e){}delete S.push;pTest='';save();draw()}
const pText={laedt:'Wird eingeschaltet …',wartet:'Testnachricht ist unterwegs …',kanal:'Testnachricht ist unterwegs …',da:'Es klappt! Die Testnachricht ist angekommen.',stumm:'Die Testnachricht ist nicht angekommen. Prüf in den Einstellungen deines Handys, ob die Spielefabrik Mitteilungen senden darf. Tipp dann auf „Test senden“.',fehler:'Das hat gerade nicht geklappt. Versuch es später noch mal. Bis dahin könnt ihr euch den Link schicken.',nein:'Du hast Mitteilungen abgelehnt. Du kannst sie in den Einstellungen deines Handys für Spielefabrik erlauben.'};
function pBox(lang){const m=pTest?`<p class="msg" role="status">${pText[pTest]}</p>`:'';
 if(S.push&&(!pGeht()||Notification.permission==='granted'))return lang?`<h3>Benachrichtigungen</h3>${m||'<p>Sind an. Du bekommst Bescheid, sobald du dran bist.</p>'}<button class="btn" data-p="test">Test senden</button><button class="btn" data-p="aus">Ausschalten</button>`:'';
 if(!pGeht())return`<h3>Benachrichtigungen</h3><p>${/iPhone|iPad/.test(navigator.userAgent)&&!zAPP?'Auf dem iPhone geht das nur in der App. Leg die Spielefabrik auf den Home-Bildschirm: auf Teilen tippen, dann „Zum Home-Bildschirm“.':'Dieser Browser kann keine Benachrichtigungen empfangen.'}</p>`;
 return`<h3>Benachrichtigungen</h3><p>Lass dir Bescheid sagen, sobald du dran bist. Auch wenn die App zu ist.</p>${m}<button class="btn pri" data-p="ein">Benachrichtigungen einschalten</button>`}
document.addEventListener('click',e=>{const p=e.target.closest('[data-p]')?.dataset.p;if(p==='ein')pEin();if(p==='test')pProbe();if(p==='aus')pAus()});
let zZiel='';
function zHin(i){if(Z?.pl&&v==='zug')return;zZiel='';S.duo[i]?zAuf(i):zeig('freunde')}
async function pStart(){for(const D of Object.values(S.duo))if(D.g.P[1])kenn(geg(D),gAdr(D),D.t);await abholen();if(zZiel)zHin(zZiel);horch();gStart();if(S.push&&pGeht()&&Notification.permission==='granted'&&Date.now()-(S.pt||0)>864e5)pAn().catch(()=>{})}
