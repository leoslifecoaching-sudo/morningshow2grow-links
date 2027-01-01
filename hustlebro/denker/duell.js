/* Gegen Freunde spielen. Ein Handy öffnet den Raum und führt Regie (R), alle anderen verbinden sich direkt damit.
   Jedes Handy, auch das vom Raum, zeigt nur seine eigene Sicht (W) und schickt Aktionen mit tu(). */
const OPT=window.PEER_OPT||{},PRE='denkq-mstg-',OKC=/^[A-HJ-NP-Z2-9]{5}$/;
const SP={doppelt:['Doppelte Punkte','Alles zählt zweimal.'],blitz:['Blitzrunde','Nur die halbe Zeit.'],risiko:['Risiko','Richtig zählt doppelt, falsch kostet 10. Du darfst passen.'],finale:['Finale','Letzte Frage, doppelte Punkte.']};
const MO={reihum:'Reihum',alle:'Alle gleichzeitig'},TE={1.5:'Locker',1:'Normal',0.7:'Schnell'},NN={reihum:[3,5,8],alle:[5,10,15]};
const J={half:'Halbe Auswahl',dbl:'Verdoppeln'};
let R=null,W=null,LV=null,conns={},heard={},peer=null,conn=null,linkT=0,net='',lastMsg=0,out=null,inv='',err='',clk={key:''},yy=1850,sigA='',pend=null,wl=null,leaveT=0;
try{LV=JSON.parse(localStorage['dq.live']||'null');R=JSON.parse(localStorage['dq.room']||'null')}catch(e){}
S.games=Array.isArray(S.games)?S.games:[];S.u=S.u||'g'+Math.random().toString(36).slice(2)+Date.now().toString(36);S.nm=S.nm||'';save();
const keepL=()=>{try{LV?localStorage['dq.live']=JSON.stringify({...LV,t:Date.now()}):localStorage.removeItem('dq.live');R?localStorage['dq.room']=JSON.stringify(R):localStorage.removeItem('dq.room')}catch(e){}};
const lib=()=>Promise.all(['peerjs.min.js','qrcode.js'].map((u,i)=>[window.Peer,window.qrcode][i]?0:new Promise((g,b)=>{const s=document.createElement('script');s.src=u;s.onload=g;s.onerror=()=>{s.remove();b()};document.head.append(s)})));
const wach=()=>{if(LV&&!document.hidden&&!wl)navigator.wakeLock?.request('screen').then(l=>{wl=l;l.addEventListener('release',()=>wl=null)},()=>{})};
const name=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,16);

/* ---------- Regie ---------- */
const an=p=>p.u===S.u||conns[p.u]?.open&&Date.now()-(heard[p.u]||0)<13000;
const dabei=()=>R.P.filter(an);
function punkte(f,sp,T,P,A,D,dr){ /* Punkte einer Frage: P Spielende, A Antworten {x,ms}, D wer verdoppelt hat */
 const o=P.map(p=>{const a=A[p.u],r={u:p.u,x:a?a.x:null,ms:a?.ms??null,ok:false,h:false,t:[],p:0};if(!a||a.x==null)return r;
  let b=0;if(f.k==='j'){r.d=Math.abs(a.x-f.j);b=r.d===0?15:r.d<=5?10:r.d<=20?5:0;r.ok=r.d<=5;r.h=!r.ok&&b>0}else{r.ok=a.x===f.a[0];b=r.ok?10:0}
  if(b)r.t.push([r.d===0?'Volltreffer':r.h?'Knapp dran':'Richtig',b]);if(r.ok){const s=Math.ceil(5*(1-Math.min(a.ms,T)/T));if(s>0)r.t.push(['Tempo',s]);if(f.h)r.t.push(['Schwere Frage',5])}return r});
 /* Reihum: nur wer dran ist, punktet. Liegt die Person falsch, klaut die schnellste (beim Jahr die nächste) richtige Antwort 5 */
 if(dr){const a=o.find(r=>r.u===dr),k=a?.ok?[]:o.filter(r=>r.u!==dr&&r.ok);for(const r of o)if(r!==a){r.t=[];r.se=P.find(x=>x.u===r.u).se||0}k.sort((a,b)=>f.k==='j'?a.d-b.d||a.ms-b.ms:a.ms-b.ms);if(k[0]){k[0].t.push(['Geklaut',5]);k[0].p=5}}
 const g=o.filter(r=>r.ok||r.h);if(!dr&&P.length>1&&g.length){g.sort((a,b)=>f.k==='j'?a.d-b.d||a.ms-b.ms:a.ms-b.ms);g[0].t.push([f.k==='j'?'Am nächsten':'Als Erstes richtig',3])}
 for(const r of o){if(dr&&r.u!==dr)continue;const p=P.find(x=>x.u===r.u);r.se=r.ok?(p.se||0)+1:0;if(r.se>=3)r.t.push([r.se+' am Stück',5]);
  let s=r.t.reduce((a,t)=>a+t[1],0);const fa=r.x!=null&&!r.ok&&!r.h;
  if(sp==='doppelt'||sp==='finale'||sp==='risiko'){if(s){r.t.push([SP[sp][0],s]);s*=2}}if(D[r.u]&&s){r.t.push(['Verdoppelt',s]);s*=2}
  if(fa&&sp==='risiko'){r.t.push(['Risiko',-10]);s-=10}if(fa&&D[r.u]){r.t.push(['Verdoppeln ging schief',-10]);s-=10}r.p=s}
 return o}
/* Fragen, die niemand im Raum kennt, zuerst. Fragen aus der eigenen Redaktion (o) kommen nur selten, das wäre sonst unfair */
function auswahl(){const g=new Map(F.map(f=>[f,R.P.filter(p=>p.seen?.includes(f.i)).length*10+(R.alt.includes(f.i)?100:0)+(f.o&&Math.random()>.12?35:0)])),art=R.th==='mix'?mix([...'zdgwtlmj']).concat(mix([...'zdgwtl'])):[R.th],L=[],re=R.mode==='reihum',U=re?mix(R.P.map(p=>p.u)):[''];
 for(let n=0;n<R.N;n++){const k=art[n%art.length],sp=n===R.N-1?'finale':n%3===2?['doppelt','blitz','risiko'][Math.random()*3|0]:'';let h=null;
  if(F.filter(f=>f.k===k).length-L.filter(l=>B[l.i].k===k).length<U.length)break;
  for(const u of U){const c=mix(F.filter(f=>f.k===k&&!L.some(l=>l.i===f.i))).sort((a,b)=>g.get(a)-g.get(b)+(h===null?0:(!!a.h!==h)*20-(!!b.h!==h)*20))[0];h=!!c.h;L.push({i:c.i,a:ant(c),sp,u})}}for(const l of L.slice(-U.length))l.sp='finale';return L}
/* Zeit je Fragenart: antippen kurz, Jahr einstellen länger, dazu Lesezeit und etwas mehr bei schweren Fragen */
const zeit=(f,sp,tp)=>{const l=(f.z||'').length+f.q.length+(f.k==='j'?0:f.a.join('').length),s=({m:9,j:20}[f.k]||12)+Math.max(0,l-60)/22+(f.h?3:0);return Math.max(6,Math.round(s*(tp||R.tempo)*(sp==='blitz'?.5:1)))*1000};
function frage(){const q=R.L[R.n];R.ph='q';R.rid=R.gid+'-'+R.n;R.A={};R.H={};R.D={};R.rdy={};R.res=null;R.T=zeit(B[q.i],q.sp);R.at=Date.now()+3500;raus()}
function starten(){R.gid=Math.random().toString(36).slice(2,9);R.n=0;R.P=R.P.filter(an);R.P.forEach(p=>Object.assign(p,{p:0,se:0,max:0,fast:0,r:0,j:{half:1,dbl:1}}));R.alt=R.alt.slice(-80);R.L=auswahl();R.alt.push(...R.L.map(l=>l.i));frage()}
const dran=()=>R.mode==='reihum'?R.L[R.n].u:'';
function aufloesen(){const q=R.L[R.n],f=B[q.i],o=punkte(f,q.sp,R.T,R.P,R.A,R.D,dran());
 for(const r of o){const p=R.P.find(x=>x.u===r.u),v=p.p;p.p=Math.max(0,p.p+r.p);r.p=p.p-v;p.se=r.se;p.max=Math.max(p.max,r.se);if(r.ok&&(!dran()||r.u===dran())){p.r++;if(!p.fast||r.ms<p.fast)p.fast=r.ms}}
 R.res=o;R.ph='res';R.rdy={};raus()}
function weiterR(){while(++R.n<R.L.length){const u=dran(),p=u&&R.P.find(x=>x.u===u);if(!u||p&&an(p))return frage()}R.n=R.L.length-1;R.ph='end';R.t=Date.now();raus()}
function regie(){if(!R||LV?.role!=='host')return;const d=dabei();if(d.map(p=>p.u).join()!==R.on){R.on=d.map(p=>p.u).join();raus()}
 const q=R.ph==='q'&&R.L[R.n],u=q&&dran(),g=u&&R.A[u]?.x,f=q&&B[q.i],gut=!!u&&g!=null&&(f.k==='j'?Math.abs(g-f.j)<=5:g===f.a[0]);
 if(R.ph==='q'&&Date.now()>R.at&&(gut||d.every(p=>R.A[p.u])||Date.now()>R.at+R.T+1800))aufloesen();else if(R.ph==='res'&&d.every(p=>R.rdy[p.u]))weiterR()}
function nimm(u,m){const p=R.P.find(x=>x.u===u);if(!p)return;
 if(m.k==='set'&&u===S.u&&R.ph!=='q'&&R.ph!=='res'){if(m.f==='N'&&NN[R.mode].includes(m.v))R.N=m.v;if(m.f==='tempo'&&TE[m.v])R.tempo=m.v;if(m.f==='mode'&&MO[m.v]&&R.mode!==m.v){R.mode=m.v;R.N=NN[m.v][1]}if(m.f==='th'&&(m.v==='mix'||TH[m.v]))R.th=m.v}
 else if(m.k==='go'&&u===S.u&&R.ph!=='q'&&R.ph!=='res'&&dabei().length>1)return starten();
 else if(m.k==='skip'&&u===S.u&&R.ph==='res'&&m.rid===R.rid)return weiterR();
 else if(m.k==='raus'&&u===S.u&&R.ph==='lobby'){const q=R.P[m.no];if(!q||q.u===u)return;conns[q.u]?.send({k:'out'});R.P.splice(m.no,1)}
 else if(m.rid!==R.rid)return;
 else if(m.k==='ant'&&R.ph==='q'&&!R.A[u]){const q=R.L[R.n],f=B[q.i];let x=m.x;if(x!=null)if(f.k==='j'){x=Math.round(+x);if(!(x>=1400&&x<=2025))return}else if(!q.a.includes(x))return;R.A[u]={x,ms:Math.max(0,Math.min(R.T,+m.ms||0))}}
 else if(m.k==='jok'&&R.ph==='q'&&!R.A[u]&&p.j[m.j]&&(!dran()||dran()===u)){const q=R.L[R.n],f=B[q.i];if(m.j==='half'){if(f.k==='m')return;if(f.k==='j'){const lo=Math.max(1400,Math.min(1925,f.j-10-(Math.random()*80|0)));R.H[u]={lo,hi:lo+100}}else R.H[u]={hid:mix(f.a.slice(1)).slice(0,2)}}else R.D[u]=1;p.j[m.j]=0}
 else if(m.k==='rdy'&&R.ph==='res')R.rdy[u]=1;else return;
 raus();regie()}
function sicht(p){const q=R.L?.[R.n],f=q&&B[q.i],v={k:'st',code:R.code,ph:R.ph,rid:R.rid,n:R.n,N:R.N,G:R.L?.length||0,mode:R.mode,tempo:R.tempo,th:R.th,me:R.P.indexOf(p),host:p.u===S.u,
  P:R.P.map(x=>({n:x.n,p:x.p||0,on:!!an(x),h:x.u===S.u,done:!!(R.ph==='q'?R.A[x.u]:R.rdy?.[x.u]),r:x.r,max:x.max,fast:x.fast}))};
 if(R.ph==='q'||R.ph==='res')Object.assign(v,{q:{k:f.k,z:f.z,w:f.w,q:f.q,a:q.a},sp:q.sp,h:!!f.h,dr:dran()?R.P.findIndex(x=>x.u===dran()):-1,T:R.T,st:R.at-Date.now(),at:R.at,...(R.A[p.u]?{x:R.A[p.u].x}:{}),j:p.j,H:R.H[p.u],D:!!R.D[p.u]});
 if(R.ph==='res')v.res={i:f.i,a:f.k==='j'?f.j:f.a[0],e:f.e,g:f.g,s:f.s,o:R.res.map(r=>({no:R.P.findIndex(x=>x.u===r.u),x:r.x,ms:r.ms,ok:r.ok,h:r.h,t:r.t,p:r.p}))};
 if(R.ph==='end'){v.gid=R.gid;v.t=R.t}return v}
function raus(){keepL();for(const p of R.P)if(p.u===S.u)zeigW(sicht(p));else if(conns[p.u]?.open)try{conns[p.u].send(sicht(p))}catch(e){}}
function beitritt(c,d){let u=String(d.u||'');if(!/^g[a-z0-9]{5,40}$/.test(u)||u===S.u)return'';let p=R.P.find(x=>x.u===u);
 if(!p){const n=name(d.n)||'Gast',alt=R.P.find(x=>x.n.toLowerCase()===n.toLowerCase()&&!an(x));
  if(alt){for(const m of[R.A,R.H,R.D,R.rdy])if(m&&alt.u in m){m[u]=m[alt.u];delete m[alt.u]}R.res?.forEach(r=>{if(r.u===alt.u)r.u=u});R.L?.forEach(l=>{if(l.u===alt.u)l.u=u});alt.u=u;p=alt}
  else{if(R.P.length>=12){c.send({k:'voll'});return''}let m=n,i=2;while(R.P.some(x=>x.n.toLowerCase()===m.toLowerCase()))m=n+' '+i++;p={u,n:m,p:0,se:0,max:0,fast:0,r:0,j:{half:1,dbl:1}};R.P.push(p);R.res?.push({u,x:null,ms:null,ok:false,h:false,t:[],p:0})}}
 p.seen=Array.isArray(d.s)?d.s.filter(x=>typeof x==='string').slice(0,600):[];if(conns[u]&&conns[u]!==c)try{conns[u].close()}catch(e){}conns[u]=c;heard[u]=Date.now();return u}

/* ---------- Leitungen ---------- */
const netz=t=>{net=t;const e=$('#net');if(e){e.textContent=t;e.hidden=!t}};
const zu=()=>{clearTimeout(linkT);const p=peer;peer=conn=null;conns={};try{p?.destroy()}catch(e){}};
const nochmal=ms=>{clearTimeout(linkT);linkT=setTimeout(auf,ms)};
async function auf(){clearTimeout(linkT);if(!LV)return;try{await lib()}catch(e){netz('Kein Internet. Ich versuche es weiter.');return nochmal(3000)}if(!LV)return;zu();wach();if(v==='live'&&W?.ph==='lobby'&&!$('.qr'))draw();
 const host=LV.role==='host',p=peer=host?new Peer(PRE+R.code,OPT):new Peer(undefined,OPT);
 const weg=(t,ms=2000)=>{if(p!==peer)return;netz(t);nochmal(ms)};
 p.on('error',e=>{if(host&&['peer-unavailable','webrtc'].includes(e.type))return;weg(e.type==='peer-unavailable'?'Das Handy mit dem Raum ist gerade nicht da. Ich versuche es weiter.':e.type==='unavailable-id'?'Der Raum wird wieder geöffnet …':e.type==='browser-incompatible'?'Dieser Browser kann das leider nicht. Nimm Safari oder Chrome.':'Keine Verbindung. Ich versuche es weiter.',host?3500:2000)});
 if(host){p.on('open',()=>p===peer&&netz(''));p.on('disconnected',()=>setTimeout(()=>{if(p===peer&&p.disconnected&&!p.destroyed)try{p.reconnect()}catch(e){}},1500));
  p.on('connection',c=>{let u='';c.on('data',d=>{if(!R||p!==peer||!d||typeof d!=='object')return;if(d.k==='join'){u=beitritt(c,d);if(u)raus();return}if(!u||conns[u]!==c)return;heard[u]=Date.now();
   if(d.k==='hi'){const q=R.P.find(x=>x.u===u);return q?c.send(sicht(q)):c.send({k:'out'})}
   if(d.k==='bye'){delete conns[u];if(R.ph==='lobby')R.P=R.P.filter(x=>x.u!==u);return regie(),raus()}nimm(u,d)});
   const fort=()=>{if(u&&conns[u]===c){delete conns[u];if(R)regie()}};c.on('close',fort);c.on('error',fort)});return}
 p.on('open',()=>{if(p!==peer)return;const c=conn=p.connect(PRE+LV.code,{reliable:true}),t=setTimeout(()=>{if(!c.open)weg('Noch keine Antwort. Ich versuche es weiter.',200)},9000);
  c.on('open',()=>{clearTimeout(t);if(p!==peer)return;lastMsg=Date.now();netz('');c.send({k:'join',u:S.u,n:S.nm,s:Object.keys(S.q)});if(out)c.send(out)});
  c.on('data',d=>{if(p!==peer||!d)return;lastMsg=Date.now();if(d.k==='st')zeigW(d);else if(d.k==='out'||d.k==='voll'){ende(d.k==='voll'?'Der Raum ist schon voll.':'Der Raum ist geschlossen.')}});
  c.on('close',()=>weg('Verbindung weg. Ich verbinde neu.',800));c.on('error',()=>weg('Verbindung weg. Ich verbinde neu.'))})}
function tu(m){if(!LV)return;if(LV.role==='host')return nimm(S.u,m);if(m.k==='ant'||m.k==='rdy'||m.k==='jok')out=m;if(conn?.open)conn.send(m)}
function ende(t){if(LV?.role==='host')for(const c of Object.values(conns))try{c.send({k:'out'})}catch(e){}else if(!t&&conn?.open)conn.send({k:'bye'});
 const p=peer;peer=conn=null;conns={};clearTimeout(linkT);setTimeout(()=>{try{p?.destroy()}catch(e){}},400);LV=R=W=out=null;net='';err=t||'';keepL();try{wl?.release()}catch(e){}zeig('freunde')}
function raum(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(5));R={code:[...r].map(x=>a[x%32]).join(''),ph:'lobby',rid:'',n:0,N:5,mode:'reihum',tempo:1,th:'mix',alt:[],P:[{u:S.u,n:S.nm,p:0,seen:Object.keys(S.q)}]};LV={role:'host',code:R.code};net='Raum wird geöffnet …';keepL();raus();auf()}
function rein(c){LV={role:'gast',code:c};W=null;net='Verbinde …';out=null;keepL();inv='';if(location.hash)history.replaceState(null,'',location.pathname);zeig('live');auf()}
setInterval(()=>{if(!LV)return;if(LV.role==='host')regie();else if(conn?.open){if(Date.now()-lastMsg>12000){netz('Verbindung weg. Ich verbinde neu.');auf()}}uhr()},250);
setInterval(()=>{if(LV?.role==='gast'&&conn?.open&&!document.hidden)conn.send({k:'hi'})},4000);
/* Nach einer Pause (Link verschickt, Handy gesperrt): Leitung neu, laufende Frage bekommt frische Zeit */
let hid=0;const da=ms=>{if(!LV)return;wach();if(ms<3000&&(LV.role==='host'?peer&&!peer.disconnected:conn?.open))return;if(LV.role==='host'&&R.ph==='q'&&ms>4000)R.at=Date.now()+5000;if(LV.role==='host')raus();auf()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)hid=Date.now();else{const d=hid?Date.now()-hid:0;hid=0;da(d)}});addEventListener('pageshow',e=>{if(e.persisted)da(99999)});addEventListener('online',()=>da(99999));

/* ---------- Anzeige ---------- */
function zeigW(w){W=w;if(out&&(out.rid!==w.rid||out.k==='ant'&&w.x!==undefined||out.k==='rdy'&&w.P[w.me]?.done))out=null;
 if(w.ph==='q'&&clk.key!==w.rid+w.at){const neu=clk.rid!==w.rid;clk={key:w.rid+w.at,rid:w.rid,at:Date.now()+w.st};if(neu){pend=null;yy=1850}}
 if(w.ph==='res'&&clk.q!==w.rid){clk.q=w.rid;const o=w.res.o.find(r=>r.no===w.me);if(o&&o.x!=null&&B[w.res.i]){S.q[w.res.i]=[o.ok?1:0,Date.now()];save()}}
 if(w.ph==='end'&&w.gid&&!S.games.some(g=>g.id===w.gid)){S.games.push({id:w.gid,t:Date.now(),me:w.P[w.me].n,r:w.P.map(p=>[String(p.n),+p.p||0])});S.games=S.games.slice(-500);save()}
 if(w.H?.lo)yy=Math.max(w.H.lo,Math.min(w.H.hi,yy));
 const sig=JSON.stringify([w.ph,w.rid,w.at,w.x,w.H,w.D,w.j,w.ph==='lobby'||w.ph==='end'?[w.P,w.N,w.tempo,w.th,w.mode]:0,w.ph==='res'?[w.P[w.me]?.done,w.P.length]:0]);
 if(v!=='live'){if(v==='zug'||w.ph==='lobby'&&v==='start')return;zeig('live');sigA=sig;return}
 if(sig!==sigA){const s=sigA&&JSON.parse(sigA),nu=!s||s[0]!==w.ph||s[1]!==w.rid;sigA=sig;nu?zeig('live'):draw()}else{const e=$('#pl');if(e)e.innerHTML=leute()}}
const leute=()=>W.P.map((p,i)=>`<span class="${!p.on?'off':p.done?'ok':''}">${E(p.n)} <b>${+p.p||0}</b>${!p.on?' getrennt':p.done?(W.ph==='q'?' fertig':' bereit'):W.ph==='q'&&i===W.dr?' ist dran':''}</span>`).join('');
const rang=()=>{const m=new Map();for(const g of S.games){const w=Math.max(...g.r.map(r=>r[1]));for(const[n,p]of g.r){const k=n.toLowerCase(),x=m.get(k)||{n,p:0,s:0,g:0,b:0};x.n=n;x.p+=p;x.g++;x.b=Math.max(x.b,p);if(p===w&&w>0)x.s++;m.set(k,x)}}return[...m.values()].sort((a,b)=>b.p-a.p||b.s-a.s)};
const tab=()=>{const r=rang();return r.length?`<div class="tw"><table><thead><tr><th>Name</th><th>Punkte</th><th>Siege</th><th>Spiele</th></tr></thead><tbody>${r.map((x,i)=>`<tr><td>${i+1}. ${E(x.n)}</td><td>${x.p}</td><td>${x.s}</td><td>${x.g}</td></tr>`).join('')}</tbody></table></div>`:'<p>Noch kein Spiel. Nach der ersten Runde stehen hier alle, die mitgespielt haben.</p>'};
const regeln=`<h3>Regeln und Punkte</h3><ul class="re"><li><b>Reihum:</b> Immer eine Person ist dran. Alle anderen tippen heimlich mit. Liegt sie falsch, klaut die schnellste richtige Antwort 5 Punkte, beim Jahr die nächste. Oder ihr spielt alle gleichzeitig.</li><li><b>Richtig:</b> 10 Punkte, bei schweren Fragen 15. Beim Jahr zählen bis zu 5 Jahre daneben als richtig, ein Volltreffer bringt 5 mehr. Bis 20 Jahre daneben gibt es 5.</li><li><b>Tempo:</b> bis zu 5 extra, je schneller du richtig liegst. Die Zeit läuft immer, googeln lohnt sich nicht.</li><li><b>Serie:</b> ab der dritten richtigen am Stück jedes Mal 5 extra.</li><li><b>Zwei Joker pro Spiel:</b> „Halbe Auswahl“ nimmt zwei falsche Antworten weg. „Verdoppeln“ zählt deine Punkte doppelt, aber falsch kostet 10.</li><li><b>Sonderrunden:</b> Jede dritte Runde ist Doppelte Punkte, Blitzrunde oder Risiko. Das Finale zählt immer doppelt.</li><li><b>Alle gleichzeitig:</b> Wer als Erstes richtig liegt, bekommt 3 extra. Beim Jahr bekommt sie, wer am nächsten dran ist.</li></ul>`;
const seg=(f,o)=>`<div class="seg">${o.map(([k,t])=>`<button data-sf="${f}" data-sv="${k}" aria-pressed="${W[f]===k}">${t}</button>`).join('')}</div>`;
const einst=()=>W.host?`<h3>So spielt ihr</h3>${seg('mode',Object.entries(MO))}<p class="small" style="margin-top:8px">${W.mode==='reihum'?'Immer eine Person ist dran. Liegt sie falsch, können die anderen 5 Punkte klauen.':'Alle beantworten jede Frage, Tempo entscheidet.'}</p><h3>Thema</h3>${seg('th',[['mix','Bunt gemischt'],...Object.entries(TH).map(([k,t])=>[k,t[0]])])}<h3>${W.mode==='reihum'?'Fragen pro Person':'Fragen'}</h3>${seg('N',NN[W.mode].map(n=>[n,n]))}<h3>Tempo</h3>${seg('tempo',[[1.5,'Locker'],[1,'Normal'],[.7,'Schnell']])}<p class="small" style="margin-top:8px">Die Zeit richtet sich nach der Frage: Mythos oder wahr ist am kürzesten, beim Jahr gibt es am meisten.</p>`:`<p class="small" style="margin-top:14px">${MO[W.mode]||''}, ${+W.N} Fragen${W.mode==='reihum'?' pro Person':''}, ${W.th==='mix'?'bunt gemischt':E(TH[W.th]?.[0]||'')}.</p>`;
V.freunde=()=>{const nm=`<label class="lb" for="nm">Dein Name</label><input class="in" id="nm" maxlength="16" autocomplete="nickname" value="${E(S.nm)}" placeholder="Zum Beispiel Leo">`,f=err?`<p class="msg" role="alert">${E(err)}</p>`:'';
 if(inv)return`<section class="hero"><div class="w"><div class="disc"><b><img src="gesicht.svg" alt=""></b></div><h2>Du bist eingeladen</h2><p>Ein Quiz-Duell über Denker, Zitate und Wissen. Du brauchst nur einen Namen.</p></div></section><div class="w">${f}${nm}<button class="btn pri" data-f="rein">Mitspielen</button><button class="btn" data-f="nein">Lieber allein spielen</button>${regeln}</div>`;
 return`<section class="hero"><div class="w"><h2>Deine Spiele</h2><p>${LV?'Dein Live-Raum ist noch offen. ':''}${zLage()}</p><button class="btn pri" data-v="neues">Neues Spiel starten</button>${LV?'<button class="btn" data-f="zur">Zurück in den Raum</button>':''}</div></section><div class="w">${f}${zListe()}${S.nm||S.push?pBox(1):''}<h3>Link oder Code bekommen?</h3><p>Füg ihn hier ein, dann geht das Spiel auf.</p>${S.nm?'':nm}<label class="lb" for="cd">Link oder Code</label><div class="zl"><input class="in" id="cd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Hier einfügen"><button class="btn" data-f="code">Los</button></div><h3>Ewige Rangliste</h3>${tab()}<details><summary>Regeln und Punkte</summary>${regeln}</details><h3>App und Browser</h3><p>${S.sy?'Verbunden. Beide zeigen dieselben Spiele und Punkte.':'Spielst du mal in der App und mal im Browser? Verbinde beide, dann siehst du überall dieselben Spiele.'}</p><button class="btn" data-v="geraet">App und Browser verbinden</button><p class="small" style="margin-top:16px">Namen und Antworten gehen direkt von Handy zu Handy. Die Verbindung vermittelt der Dienst PeerJS. Beim Abwechselnd-Spielen gehen Züge und Benachrichtigungen verschlüsselt über den Dienst ntfy.sh. <a href="/#impressum">Impressum</a>, <a href="/#datenschutz">Datenschutz</a></p></div>`};
V.live=()=>{const n=`<p class="msg" id="net" role="status" ${net?'':'hidden'}>${E(net)}</p>`;if(!W)return`<div class="w" style="padding-top:20px">${n}<p>Gleich geht es los.</p></div>`;return V['l_'+W.ph]?.(n)||n};
V.l_lobby=n=>{const u=location.origin+location.pathname+'#'+W.code;let q='';if(W.host&&window.qrcode){const c=qrcode(0,'M');c.addData(u);c.make();q=`<div class="qr">${c.createSvgTag({scalable:true,margin:2})}</div>`}
 return`<section class="hero"><div class="w"><h2>${W.host?'Dein Raum ist offen':'Du bist drin'}</h2>${q}<p class="code" aria-label="Code">${E(W.code)}</p>${W.host?`<button class="btn pri" data-f="teil">Link verschicken</button><p class="small">Oder den QR-Code scannen lassen.</p>`:`<p>Gleich startet die Runde.</p>`}</div></section><div class="w">${n}<h3>Dabei</h3><div class="who">${W.P.map((p,i)=>W.host&&!p.h?`<button class="${p.on?'ok':'off'}" data-kick="${i}" aria-label="${E(p.n)} entfernen">${E(p.n)}${p.on?'':' getrennt'} ×</button>`:`<span class="${p.on?'ok':'off'}">${E(p.n)}</span>`).join('')}</div>${W.host?`<button class="btn pri" data-f="go" ${W.P.filter(p=>p.on).length<2?'disabled':''}>${W.P.filter(p=>p.on).length<2?'Warte auf Mitspieler':'Spiel starten'}</button>`:''}${einst()}${regeln}</div>`};
V.l_q=n=>{const q=W.q,rest=clk.at-Date.now(),s=SP[W.sp],done=W.x!==undefined||pend,dr=W.P[W.dr],ich=!dr||W.dr===W.me,sk=Math.round(W.T/1000)+' Sekunden';
 if(rest>0&&!done)return`<section class="hero"><div class="w"><div class="disc"><b id="ct">${Math.ceil(rest/1000)}</b></div><h2>${dr?ich?'Du bist dran!':E(dr.n)+' ist dran':s?s[0]:`Frage ${W.n+1} von ${W.G}`}</h2><p><b>${E(TH[q.k]?.[0]||'')}${W.h?', schwer':''}, ${sk}</b></p>${s?`<p>${dr?s[0]+': ':''}${s[1]}</p>`:''}${ich?'':'<p>Tipp heimlich mit. Vielleicht kannst du klauen.</p>'}</div></section><div class="w">${n}<div class="who" id="pl" style="margin-top:16px">${leute()}</div></div>`;
 const H=W.H||{},mx=pend?pend.x:W.x;let r;
 if(q.k==='j'){const lo=H.lo||1400,hi=H.hi||2025;r=done?(mx==null?'':`<div class="ja">${+mx}</div>`):`<div class="ja" id="ja">${yy}</div><input type="range" id="lra" min="${lo}" max="${hi}" value="${yy}" aria-label="Jahr"><div class="st">${[-10,-1,1,10].map(d=>`<button data-ld="${d}" aria-label="${Math.abs(d)} ${Math.abs(d)===1?'Jahr':'Jahre'} ${d<0?'früher':'später'}">${d<0?'−':'+'}${Math.abs(d)}</button>`).join('')}</div>${H.lo?`<p class="small" style="margin-top:8px">Joker: Es war zwischen ${+H.lo} und ${+H.hi}.</p>`:''}<button class="btn pri" data-f="jahr">Jahr festlegen</button>`}
 else r=q.a.map(a=>`<button class="a ${done&&mx===a?'my':''}" data-lx="${E(a)}" ${done||H.hid?.includes(a)?'disabled':''}><span>${E(a)}</span>${done&&mx===a?'<em>Deine Wahl</em>':H.hid?.includes(a)?'<em>Fällt weg</em>':''}</button>`).join('');
 const jo=done?`<p class="fr" role="status">${mx==null?'Du passt.':'Gespeichert.'} Warte auf die anderen …</p>`:!ich?'':`<div class="jo">${W.sp==='risiko'?'<button data-f="pass">Passen</button>':''}${Object.keys(J).filter(k=>W.j?.[k]&&!(k==='half'&&q.k==='m')).map(k=>`<button data-jk="${k}">${J[k]}</button>`).join('')}${W.D?'<span>Verdoppelt</span>':''}</div>`;
 return`<div class="w"><div class="pos"><span>${dr?ich?'Du bist dran':E(dr.n)+' ist dran, tipp mit':`Frage ${W.n+1} von ${W.G}`}${s?' · '+s[0]:W.h?' · Schwer':''}</span><span id="ct" role="timer"></span></div><div class="bar"><i id="tb"></i></div>${n}<div class="q2"><div>${zitat(q)}<h2 class="fr ${q.z?'':'gr'}" id="fr" tabindex="-1">${E(q.q)}</h2></div><div>${q.k==='j'?'<p class="fr">In welchem Jahr war das?</p>':''}${r}${jo}</div></div><div class="who" id="pl" style="margin-top:16px">${leute()}</div></div>`};
V.l_res=n=>{const r=W.res,q=W.q,me=r.o.find(o=>o.no===W.me)||{t:[],p:0},rd=W.P[W.me]?.done,o=[...r.o].filter(x=>W.P[x.no]).sort((a,b)=>W.P[b.no].p-W.P[a.no].p),vor=p=>(p>0?'+':p<0?'−':'')+Math.abs(p),dr=W.P[W.dr],frd=dr&&W.dr!==W.me,dO=dr&&r.o.find(x=>x.no===W.dr),kl=dr&&r.o.find(x=>x.no!==W.dr&&x.p>0);
 const kopf=frd?me.p>0?'Geklaut!':dO?.ok?E(dr.n)+' lag richtig':kl?E(W.P[kl.no].n)+' klaut 5 Punkte':E(dr.n)+(dO?.h?' war knapp dran':' lag daneben'):me.x==null?'Keine Antwort':me.ok?'Richtig!':me.h?'Knapp!':'Leider nein';
 const ts=q.k==='j'?[...r.o.filter(x=>x.x!=null&&W.P[x.no]).map(x=>[+x.x,E(W.P[x.no].n)]),[+r.a,'']].sort((a,b)=>a[0]-b[0]||(a[1]?1:-1)):[];
 return`<div class="w">${n}<div class="er ${me.ok||me.h||frd?'':'no'}" style="margin-top:14px"><h2 id="fr" tabindex="-1">${kopf} ${me.p?vor(me.p)+' Punkte':''}</h2><p><b>${q.k==='j'?'Es war '+ +r.a:'Richtig ist: '+E(r.a)}.</b></p>${me.t.length>1||me.p<0?`<div class="who" style="margin-top:10px">${me.t.map(t=>`<span>${E(t[0])} <b>${vor(+t[1])}</b></span>`).join('')}</div>`:''}</div>
 ${ts.length>1?`<h3>Zeitstrahl</h3><ol class="ts">${ts.map(x=>`<li class="${x[1]?'':'r'}"><b>${x[0]}</b> ${x[1]||'Richtig'}</li>`).join('')}</ol>`:''}<h3>Zwischenstand</h3><div class="tw"><table><tbody>${o.map((x,i)=>{const p=W.P[x.no];return`<tr class="${x.no===W.me?'ich':''}"><td>${i+1}. ${E(p.n)}<small>${x.x==null?'keine Antwort':E(x.x)}${x.ms!=null&&x.x!=null?`, ${(x.ms/1000).toFixed(1).replace('.',',')} s`:''}</small></td><td>${vor(x.p)||0}</td><td><b>${+p.p}</b></td></tr>`}).join('')}</tbody></table></div>
 ${q.z?`<h3>Darum ging es</h3>${zitat(q)}`:`<h3>${E(q.q)}</h3>`}<p style="margin-top:10px">${E(r.e)}</p>${r.g?`<div class="er" style="padding:0;border:0"><p class="ge" style="margin:0"><small>Zum Mitnehmen</small>${E(r.g)}</p></div>`:''}<div class="lk">${B[r.i]?merk(B[r.i]):''}${/^https:\/\//.test(r.s)?quelle(r):''}</div><div class="who" id="pl" style="margin-top:16px">${leute()}</div>${W.host&&rd?'<button class="btn" data-f="skip">Nicht länger warten</button>':''}</div><div class="un"><div class="w"><button class="btn pri" data-f="rdy" ${rd?'disabled':''}>${rd?'Warte auf die anderen …':W.n+1<W.G?'Bereit für die nächste Frage':'Zum Endstand'}</button></div></div>`};
V.l_end=n=>{const P=[...W.P].sort((a,b)=>b.p-a.p),m=P[0].p,w=P.filter(p=>p.p===m),f=W.P.filter(p=>p.fast).sort((a,b)=>a.fast-b.fast)[0],s=[...W.P].sort((a,b)=>b.max-a.max)[0];
 let bi='';if(P.length===2){const ns=P.map(p=>p.n.toLowerCase()),c=[0,0];for(const g of S.games)if(g.r.length===2&&ns.every(x=>g.r.some(r=>r[0].toLowerCase()===x))){const v=ns.map(x=>g.r.find(r=>r[0].toLowerCase()===x)[1]);if(v[0]!==v[1])c[v[0]>v[1]?0:1]++}bi=`<div class="er" style="margin-top:14px"><h2>${E(P[0].n)} ${c[0]} : ${c[1]} ${E(P[1].n)}</h2><p>Eure Siege gegeneinander</p></div>`}
 return`<section class="hero"><div class="w"><div class="disc"><b>${+m}</b></div><h2>${w.map(p=>E(p.n)).join(' und ')} ${w.length>1?'gewinnen':'gewinnt'}!</h2>${W.host?`<button class="btn pri" data-f="go" ${W.P.filter(p=>p.on).length<2?'disabled':''}>Revanche</button>`:'<p>Die Revanche startet das Handy mit dem Raum.</p>'}</div></section><div class="w">${n}${bi}<h3>Endstand</h3><div class="tw"><table><thead><tr><th>Name</th><th>Richtig</th><th>Punkte</th></tr></thead><tbody>${P.map((p,i)=>`<tr><td>${P.findIndex(x=>x.p===p.p)+1}. ${E(p.n)}</td><td>${+p.r||0}</td><td><b>${+p.p}</b></td></tr>`).join('')}</tbody></table></div>${f?`<p style="margin-top:10px"><b>Am schnellsten richtig:</b> ${E(f.n)} mit ${(f.fast/1000).toFixed(1).replace('.',',')} Sekunden</p>`:''}${s?.max>1?`<p><b>Längste Serie:</b> ${E(s.n)} mit ${+s.max} richtigen am Stück</p>`:''}<h3>Ewige Rangliste</h3>${tab()}${W.host?einst():''}</div>`};
function uhr(){if(v!=='live'||W?.ph!=='q')return;const e=$('#ct'),n=Date.now(),d=clk.at-n;if(!e)return;const b=$('#tb');if(d>0){if(b&&W.x===undefined&&!pend)return draw();e.textContent=Math.ceil(d/1000);return}if(!b)return draw();
 const r=Math.max(0,W.T+d);e.textContent=Math.ceil(r/1000)+' s';b.style.width=r/W.T*100+'%';if(r<=0&&W.x===undefined&&!pend)wahlL(W.q.k==='j'&&clk.y===W.rid?yy:null)}
function wahlL(x){if(pend||W.x!==undefined||W.ph!=='q'||Date.now()<clk.at)return;pend={x};tu({k:'ant',rid:W.rid,x,ms:Math.min(W.T,Date.now()-clk.at)});if(W.ph==='q')draw()}
const setY=y=>{const r=$('#lra');yy=Math.max(+r.min,Math.min(+r.max,y));clk.y=W.rid;r.value=yy;$('#ja').textContent=yy};
document.addEventListener('input',e=>{if(e.target.id==='lra')setY(+e.target.value);if(e.target.id==='nm'){S.nm=name(e.target.value);save()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='nm'||e.target.id==='cd'))$(e.target.id==='cd'?'[data-f=code]':inv?'[data-f=rein]':v==='zug'?'[data-z=ja]':'[data-z=neu]')?.click()});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const D=b.dataset,f=D.f;wach();
 if(D.lx!=null)return wahlL(D.lx);if(D.ld)return setY(yy+ +D.ld);if(D.jk){b.disabled=true;return tu({k:'jok',rid:W.rid,j:D.jk})}if(D.kick)return tu({k:'raus',no:+D.kick});
 if(D.sf)return tu({k:'set',f:D.sf,v:D.sf==='th'||D.sf==='mode'?D.sv:+D.sv});if(!f)return;
 if(f==='jahr')return wahlL(yy);if(f==='pass')return wahlL(null);if(f==='rdy'){b.disabled=true;return tu({k:'rdy',rid:W.rid})}if(f==='skip')return tu({k:'skip',rid:W.rid});if(f==='go')return tu({k:'go'});
 if(f==='zur')return zeig('live');if(f==='nein'){inv='';history.replaceState(null,'',location.pathname);return zeig('start')}
 if(f==='teil'){const u=location.origin+location.pathname+'#'+W.code;try{if(navigator.share)await navigator.share({title:'HustleBro Denker-Quiz',text:S.nm+' fordert dich zum HustleBro Denker-Quiz heraus:',url:u});else{await navigator.clipboard.writeText(u);b.textContent='Link kopiert'}}catch(x){if(x?.name!=='AbortError')b.textContent=u}return}
 const cdv=($('#cd')?.value||'').trim(),cod=t=>(t.match(/#([a-z0-9]{5})\s*$/i)?.[1]||t).toUpperCase(),zl=f==='code'&&cdv.match(/#z=([\w-]+)/);if(zl){err='';return zRein(zl[1])}
 if(!S.nm){err='Gib zuerst deinen Namen ein.';zeig(f==='neu'?'neues':'freunde');$('#nm').focus();return}
 if(f==='neu'){err='';return raum()}const c=f==='rein'?inv:cod(cdv);if(!OKC.test(c)){err='Füge den ganzen Link ein oder den Code mit 5 Zeichen vom Handy mit dem Raum.';return zeig('freunde')}err='';if(LV)ende();err='';rein(c)});
/* Verlassen braucht zwei Tipps */
function verlassen(b){if(b.dataset.ja){clearTimeout(leaveT);delete b.dataset.ja;return ende()}b.dataset.ja=1;b.textContent=LV?.role==='host'?'Raum schließen?':'Wirklich gehen?';leaveT=setTimeout(()=>{delete b.dataset.ja;b.textContent='Verlassen'},3500)}
function hashWeg(){const sp=location.hash.match(/^#spiel=([a-z0-9]{6,12})$/);if(sp){history.replaceState(null,'',location.pathname);inv='';zZiel=sp[1];return true}const z=location.hash.match(/^#z=([\w-]+)/);if(z){history.replaceState(null,'',location.pathname);inv='';zRein(z[1]);return true}const c=decodeURIComponent(location.hash.slice(1)).toUpperCase();if(!OKC.test(c))return false;if(LV?.code===c){history.replaceState(null,'',location.pathname);return false}inv=c;if(LV?.role==='gast'){LV=null;zu();W=null;keepL()}zeig('freunde');return true}
addEventListener('hashchange',hashWeg);
function los(){if(LV&&Date.now()-(LV.t||0)>3*36e5||LV?.role==='host'&&(!R||R.L?.some(l=>!B[l.i])||!MO[R.mode]||!TE[R.tempo])){LV=R=null;keepL()}
 if(hashWeg()){if(LV)auf();return}if(!LV)return;if(LV.role==='host'){if(R.ph==='q')R.at=Date.now()+5000;net='Raum wird geöffnet …';v='live';raus()}else{net='Verbinde …';zeig('live')}auf()}
