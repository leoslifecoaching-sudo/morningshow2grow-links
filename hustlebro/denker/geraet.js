/* App und Browser (oder zweites Handy) derselben Person. Nach dem Verbinden teilen sie Briefkasten S.ib und einen stillen Kanal S.sy.
   Darüber gehen: v:'d' ein Spiel, 's' Punkte und Kleinkram, 'q' gesehene Fragen, 'm' Gemerktes, 'r' Rangliste, 'h' „bin neu, schick mir alles“.
   Punkte: jedes Gerät zählt selbst, S.fr = Stand der anderen Geräte. S.nul = letztes Zurücksetzen, der neuere gewinnt. */
S.fr=S.fr||{};S.mw=S.mw||{};S.sg=S.sg||{};S.kt=S.kt||[];
const gZahl=k=>S[k]+Object.values(S.fr).reduce((n,x)=>n+(x[{p:0,n:1,r:2}[k]]||0),0);
const neuKanal=()=>({t:'hb'+[...crypto.getRandomValues(new Uint8Array(14))].map(x=>x.toString(16).padStart(2,'0')).join(''),k:b64(crypto.getRandomValues(new Uint8Array(16)))});
let gMsg='',gCode='',gBis=0,gWarten=false;
async function gSend(o,halt){if(!S.sy)return false;try{const r=await fetch(NT+'/'+S.sy.t,{method:'POST',body:await pZu(S.sy.k,{...o,u:S.u}),keepalive:!!halt});return r.ok}catch(e){return false}}
/* Wie weit ist ein Spiel? Der weitere Stand gewinnt */
const gRang=D=>(D.g.x!=null?1e6:0)+zuege(D.g)*1e4+D.g.r.length*100+(D.g.P.length>1?50:0)+(D.pl?1+D.pl.a.length:0);
const gSpiel=D=>({v:'d',i:D.g.i,g:D.g,me:D.me,pl:D.pl||0,th:D.th||0,t:D.t,ab:D.ab||0});
const gPack=M=>Object.entries(M).map(([i,[ok,t]])=>i+(ok?1:0)+Math.floor(t/1000).toString(36).padStart(6,'0')).join(''),gAus=t=>(String(t).match(/.{13}/g)||[]).map(x=>[x.slice(0,6),[+x[6],parseInt(x.slice(7),36)*1000||0]]).filter(x=>B[x[0]]);
const gStand=()=>({v:'s',nul:S.nul||0,z:[S.p,S.n,S.r],be:S.be,t:S.t,ts:S.ts,tot:S.tot.slice(-40),weg:(S.weg||[]).slice(-20),pd:S.push?1:0,kt:S.kt.slice(0,12),alt:(S.alt||[]).slice(-3)});
const gSig=()=>JSON.stringify([S.nul||0,S.p,S.n,S.r,S.be,S.t,S.ts,S.tot.length,S.push?1:0,S.games.length,Object.values(S.mw).reduce((n,x)=>Math.max(n,x[1]),0),S.kt.map(k=>k.a)]);
const stueck=(o,n)=>{const e=Object.entries(o),r=[];for(let i=0;i<e.length;i+=n)r.push(Object.fromEntries(e.slice(i,i+n)));return r};
let gL=null;
/* alles = komplett, sonst nur was sich seit dem letzten Mal geändert hat */
function gAb(alles,halt){if(!S.sy)return Promise.resolve();if(gL&&!halt)return gL;return gL=(async()=>{
 for(const D of Object.values(S.duo)){const k=gRang(D)+':'+(D.g.P[1]||'');if(!alles&&(S.sg[D.g.i]===k||D.pl&&!halt&&String(S.sg[D.g.i]).startsWith(gRang({...D,pl:{a:[]}})+':')))continue;if(await gSend(gSpiel(D),halt)){S.sg[D.g.i]=k}else return}
 const s=gSig();if(alles||S.ss!==s&&(v!=='spiel'||S.c?.fertig||halt)){if(!await gSend(gStand(),halt))return;const von=alles?0:S.sq||0,bis=Date.now(),q=Object.fromEntries(Object.entries(S.q).filter(x=>x[1][1]>von)),m=Object.fromEntries(Object.entries(S.mw).filter(x=>x[1][1]>von)),r=S.games.filter(g=>g.t>von).slice(-60);let gut=true;
  for(const c of stueck(q,130))gut=await gSend({v:'q',nul:S.nul||0,q:gPack(c)},halt)&&gut;for(const c of stueck(m,130))gut=await gSend({v:'m',q:gPack(c)},halt)&&gut;for(let i=0;i<r.length;i+=12)gut=await gSend({v:'r',nul:S.nul||0,r:r.slice(i,i+12)},halt)&&gut;
  if(gut){S.ss=s;S.sq=bis;if(alles)S.sa=bis}}save()})().finally(()=>gL=null)}
function gNull(t){S.nul=t;Object.assign(S,{p:0,n:0,r:0,se:0,be:0,q:{},t:null,ts:0,games:[],fr:{}})}
const tagZ=t=>t?t.split('-').reduce((n,x)=>n*100+ +x,0):0;
function gPost(o){if(!o.u||o.u===S.u)return;S.sz=Date.now();const sauber=S.ss===gSig();let neuZ=false;
 if(o.v==='h'){if(!(S.sh||[]).includes(o.h)){S.sh=(S.sh||[]).concat(o.h).slice(-20);if(gWarten){gWarten=false;gCode='';gMsg='Verbunden! Ab jetzt zeigen beide Geräte dasselbe.'}gAb(true)}}
 if(o.v==='weg'){S.fr={...S.fr};gMsg='Das andere Gerät hat die Verbindung getrennt.';gTrenn(false)}
 if(['s','q','r'].includes(o.v)){if((o.nul||0)>(S.nul||0))gNull(o.nul);else if((o.nul||0)<(S.nul||0)&&o.v!=='s')return}
 if(o.v==='s'){if((o.nul||0)===(S.nul||0)){S.fr[o.u]=o.z.map(x=>+x||0);S.be=Math.max(S.be,+o.be||0);if(tagZ(o.t)>tagZ(S.t)){S.t=o.t;S.ts=o.ts}else if(o.t===S.t)S.ts=Math.max(S.ts,o.ts)}
  S.weg=[...new Set((S.weg||[]).concat(o.weg||[]))].slice(-50);for(const i of o.tot||[])if(!S.tot.includes(i)){S.tot.push(i);if(S.duo[i]){delete S.duo[i];if(Z?.g.i===i){Z=null;if(v==='zug')v='freunde'}}}S.tot=S.tot.slice(-200);S.pd={...S.pd,[o.u]:o.pd};for(const k of o.kt||[])kenn(k.n,k.a,k.t);
  for(const a of o.alt||[])if(!kaesten().some(x=>x.t===a.t)){S.alt=(S.alt||[]).concat(a).slice(-6);neuZ=true}}
 if(o.v==='q')for(const[i,w]of gAus(o.q))if(!S.q[i]||S.q[i][1]<w[1])S.q[i]=w;
 if(o.v==='m')for(const[i,w]of gAus(o.q))if(!S.mw[i]||S.mw[i][1]<w[1]){S.mw[i]=w;const n=S.m.indexOf(i);if(w[0]&&n<0)S.m.push(i);if(!w[0]&&n>=0)S.m.splice(n,1)}
 if(o.v==='r')for(const g of o.r||[])if(!S.games.some(x=>x.id===g.id))S.games.push(g);
 if(o.v==='d'&&o.g?.r&&!S.tot.includes(o.i)&&o.g.r.every(r=>r.q.every(i=>B[i]))){const A=S.duo[o.i],N={g:o.g,me:o.me,t:o.t,ab:o.ab};if(o.pl)N.pl=o.pl;if(o.th)N.th=o.th;
  if(!A||A.me===N.me&&gRang(N)>gRang(A)){if(N.g.b)N.g.b[N.me]=meine();S.duo[o.i]=N;zFertig(N);S.sg[o.i]=gRang(N)+':'+(N.g.P[1]||'');if(Z?.g.i===o.i){Z=N;if(v==='zug'){save();return zAuf(o.i)}}}}
 if(sauber)S.ss=gSig();save();if(neuZ){es?.close();es=null;horch()}gZeig()}
const gZeig=()=>{if(['freunde','start','geraet','punkte','samm'].includes(v)&&!['INPUT','SELECT'].includes(document.activeElement?.tagName))draw();else if(v!=='spiel'&&v!=='live'&&!Z?.pl)zahl()};
/* Verbinden: kurzer Code → Kanal und Schlüssel. Nur wer den Code hat, kann die Zugangsdaten lesen */
const CA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',cNorm=t=>String(t).toUpperCase().replace(/[^A-Z0-9]/g,'');
async function cKanal(c){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveBits']),u=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('hustlebro-geraet'),iterations:400000},k,256));return{t:'hb'+[...u.slice(0,14)].map(x=>x.toString(16).padStart(2,'0')).join(''),k:b64(u.slice(16,32))}}
async function gZeigCode(){gMsg='Code wird erstellt …';draw();const c=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>CA[x%32]).join('');if(!S.sy){S.sy=neuKanal();save()}
 for(const i of S.m)S.mw[i]=S.mw[i]||[1,1e12];
 try{const k=await cKanal(c),r=await fetch(NT+'/'+k.t,{method:'POST',body:await pZu(k.k,{b:Date.now()+9e5,ib:S.ib,sy:S.sy,alt:S.alt||[],nm:S.nm})});if(!r.ok)throw 0;gCode=c;gBis=Date.now()+9e5;gWarten=true;gMsg='';es?.close();es=null;horch()}catch(e){gMsg='Das hat nicht geklappt. Prüf dein Internet und versuch es noch mal.'}draw()}
async function gVerbinde(t){const c=cNorm(t);if(c.length!==8){gMsg='Der Code hat 8 Zeichen.';return draw()}if(c===gCode){gMsg='Das ist der Code von diesem Gerät. Gib ihn auf dem anderen ein.';return draw()}gMsg='Verbinde …';draw();
 try{const k=await cKanal(c),r=await fetch(`${NT}/${k.t}/json?poll=1&since=20m`);if(!r.ok)throw'netz';const z=(await r.text()).trim().split('\n').filter(Boolean).map(x=>JSON.parse(x)).filter(m=>m.event==='message').pop();if(!z)throw'code';const o=await auf1(z.message,k.k);if(o.b<Date.now())throw'code';
  if(o.ib.t!==S.ib.t)S.alt=(S.alt||[]).concat(S.ib,o.alt||[]).filter(a=>a.t!==o.ib.t).slice(-6);S.ib=o.ib;S.sy=o.sy;if(o.nm)S.nm=o.nm;S.sg={};S.ss='';S.sq=0;delete S.ibz;for(const D of Object.values(S.duo))if(D.g.b)D.g.b[D.me]=meine();
  for(const i of S.m)S.mw[i]=S.mw[i]||[1,1e12];save();es?.close();es=null;horch();await gSend({v:'h',h:Math.random().toString(36).slice(2)});await gAb(true);if(S.push)pAn().catch(()=>{});gMsg='Verbunden! Ab jetzt zeigen beide Geräte dasselbe.'}
 catch(e){gMsg=e==='code'?'Diesen Code gibt es nicht, oder er ist abgelaufen. Lass dir einen neuen anzeigen.':'Das hat nicht geklappt. Prüf dein Internet und versuch es noch mal.'}draw()}
function gTrenn(sag=true){const s=S.sy;if(sag&&s)gSend({v:'weg'});for(const x of Object.values(S.fr)){S.p+=x[0];S.n+=x[1];S.r+=x[2]}S.fr={};S.pd={};delete S.sy;if(sag){S.alt=(S.alt||[]).concat(S.ib).slice(-6);S.ib=neuKanal();if(S.push)pAn().catch(()=>{})}save();es?.close();es=null;horch()}
V.geraet=()=>{const m=gMsg?`<p class="msg" role="status">${gMsg}</p>`:'',c=gCode&&gBis>Date.now();
 return`<section class="hero"><div class="w"><h2>App und Browser verbinden</h2><p>${S.sy&&!gWarten?'Verbunden. Beide zeigen dieselben Spiele und Punkte.':'Danach zeigen beide dieselben Spiele und Punkte.'}</p>${c?`<p class="code" aria-label="Code">${gCode.slice(0,4)}-${gCode.slice(4)}</p><button class="btn pri" data-g="kop">Code kopieren</button>`:''}</div></section><div class="w">${m}${c?`<h3>So geht es weiter</h3><ol class="sl"><li>Öffne die Spielefabrik auf dem anderen Gerät oder im Browser.</li><li>Tipp auf „Freunde“ und dann ganz unten auf „App und Browser verbinden“.</li><li>Füg dort den Code ein. Er gilt 15 Minuten.</li></ol>`:`${S.sy&&!gWarten?`<p style="margin-top:14px">${S.sz?'Zuletzt abgeglichen: '+her(S.sz)+'.':'Noch nichts abgeglichen.'} Öffne beide Geräte ab und zu, mindestens alle 12 Stunden. So lange hebt der Dienst deine Daten auf.</p><button class="btn" data-g="jetzt">Jetzt abgleichen</button>`:''}<h3>${S.sy&&!gWarten?'Noch ein Gerät':'1. In der App'}</h3><p>Fang mit dem Gerät an, auf dem du meistens spielst.</p><button class="btn ${S.sy&&!gWarten?'':'pri'}" data-g="code">Code anzeigen</button>${S.sy&&!gWarten?'':`<h3>2. Auf dem anderen Gerät</h3><label class="lb" for="gc">Code eingeben</label><div class="zl"><input class="in" id="gc" maxlength="12" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="8 Zeichen"><button class="btn" data-g="rein">Verbinden</button></div>`}${S.sy&&!gWarten?'<button class="btn" data-g="weg" style="border-color:var(--line);color:var(--red)">Verbindung trennen</button>':''}`}<button class="btn" data-v="freunde">Zu deinen Spielen</button></div>`};
const her=t=>{const m=Math.round((Date.now()-t)/6e4);return m<2?'gerade eben':m<60?`vor ${m} Minuten`:m<1440?`vor ${Math.round(m/60)} ${Math.round(m/60)===1?'Stunde':'Stunden'}`:`vor ${Math.round(m/1440)} ${Math.round(m/1440)===1?'Tag':'Tagen'}`};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-g]'),g=b?.dataset.g;if(!g)return;if(g==='code')return gZeigCode();if(g==='rein')return gVerbinde($('#gc').value);if(g==='jetzt'){gMsg='';await gSend({v:'h',h:Math.random().toString(36).slice(2)});await gAb(true);gMsg='Alles abgeschickt.';return draw()}
 if(g==='kop'){try{await navigator.clipboard.writeText(gCode.slice(0,4)+'-'+gCode.slice(4));b.textContent='Kopiert'}catch(x){}return}
 if(g==='weg'){if(!b.dataset.ja){b.dataset.ja=1;b.textContent='Wirklich trennen?';return}gTrenn();gMsg='Getrennt. Jedes Gerät behält seine Spiele.';draw()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='gc')gVerbinde(e.target.value)});
setInterval(()=>{if(S.sy&&!document.hidden)gAb()},3000);
addEventListener('visibilitychange',()=>{if(document.hidden&&S.sy)gAb(false,true)});
function gStart(){if(!S.sy)return;if(Date.now()-(S.sz||0)>396e5)gSend({v:'h',h:Math.random().toString(36).slice(2)});gAb(Date.now()-(S.sa||0)>36e6)}
/* Kontakte: wer einmal mit dir gespielt hat, bleibt. Ein neues Spiel braucht dann keinen Link */
function kenn(n,a,t=Date.now()){if(!n||!ADR.test(a||'')||istMeine(a))return;const x=S.kt.find(k=>k.a.split('.')[0]===a.split('.')[0]);if(x){if(t>=x.t)Object.assign(x,{n,a,t})}else S.kt.push({n,a,t});S.kt.sort((p,q)=>q.t-p.t);S.kt=S.kt.slice(0,30)}
/* Kurze Info unten: was gerade passiert ist und was jetzt kommt */
let iT=0;function info(t){let e=$('#info');if(!e){e=document.createElement('div');e.id='info';e.setAttribute('role','status');document.body.append(e)}e.textContent=t;e.classList.add('da');clearTimeout(iT);iT=setTimeout(()=>e.classList.remove('da'),4200)}
