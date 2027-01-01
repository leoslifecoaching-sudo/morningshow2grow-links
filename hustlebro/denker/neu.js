/* Aktualisieren: nach unten ziehen, Knopf [data-neu] oder Hinweis, wenn eine neue Version da ist. Liegt neben jedem Spiel und im Menü (bau/app.py) */
(()=>{const hub=!!document.getElementById('l')&&typeof SPIELE!=='undefined',app=navigator.standalone||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches,meta=document.querySelector('meta[name=stand]')?.content;
const hol=async u=>{const r=await fetch(u,{cache:'reload'});if(!r.ok)throw r.status;return r.text()};
/* Seite, ihre Skripte und Daten frisch holen, am Browser-Speicher vorbei */
async function seite(b){const h=await hol(b),L=[...h.matchAll(/<script src="([\w.-]+\.js)"/g)].map(m=>m[1]);if(b.includes('denker'))L.push('fragen.json','logo.svg');if(!/hit|denker/.test(b))L.push('logo.svg');if(b.includes('hit'))L.push('songs.json');await Promise.all(L.map(f=>hol(new URL(f,new URL(b,location.href)))))}
let laeuft=false;
async function los(){if(laeuft)return;laeuft=true;try{await seite(location.pathname);if(hub)await Promise.all(SPIELE.map(s=>seite(new URL(s.o,location.href).pathname)));navigator.serviceWorker?.getRegistration().then(r=>r?.update()).catch(()=>{});location.reload();return true}catch(e){laeuft=false;return false}}
window.aktualisieren=los;
const st=document.createElement('style');st.textContent='#zieh{position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translate(-50%,-90px);background:#075c33;color:#fff;border:0;border-radius:22px;min-height:44px;padding:10px 18px;font:600 15px/1.4 Inter,system-ui,sans-serif;z-index:20;white-space:nowrap;width:auto;margin:0;display:block;max-width:94vw}#zieh.ruhe{transition:transform .25s}#zieh.neu{cursor:pointer}@media(prefers-reduced-motion:reduce){#zieh.ruhe{transition:none}}'+(app?'html{overscroll-behavior-y:contain}':'');document.head.append(st);
const z=document.createElement('button');z.id='zieh';z.className='ruhe';z.type='button';z.tabIndex=-1;z.setAttribute('aria-live','polite');document.body.append(z);
let da=false;const weg=()=>{z.className='ruhe'+(da?' neu':'');z.style.transform=da?'translate(-50%,0)':'';if(da)z.textContent='Neue Version da. Jetzt laden'},hin=(y,t)=>{z.style.transform=`translate(-50%,${y}px)`;z.textContent=t};
async function lade(){z.className='ruhe';hin(0,'Wird aktualisiert …');if(!await los()){hin(0,'Kein Internet. Versuch es später noch mal');setTimeout(weg,2500)}}
z.addEventListener('click',()=>da&&lade());
/* Nicht mitten in einer Frage oder einem laufenden Musikspiel */
const spielt=()=>document.body.classList.contains('sp')||!hub&&/\/hit\//.test(location.pathname)&&!!location.hash;
if(app){let y0=null,x0=0,d=0;
addEventListener('touchstart',e=>{y0=e.touches.length===1&&scrollY<=0&&!spielt()&&!laeuft&&!e.target.closest('input,textarea')?e.touches[0].clientY:null;x0=e.touches[0].clientX;d=0},{passive:true});
addEventListener('touchmove',e=>{if(y0===null)return;d=e.touches[0].clientY-y0;if(d<0&&d>-5)return;if(d<0||scrollY>0||Math.abs(e.touches[0].clientX-x0)>Math.max(40,d)){y0=null;return weg()}if(d>12){z.className='';hin(Math.min(0,d*.6-70),d>110?'Loslassen zum Aktualisieren':'Zum Aktualisieren ziehen')}},{passive:true});
const ab=e=>{if(y0===null)return;y0=null;e.type==='touchend'&&d>110?lade():weg()};addEventListener('touchend',ab);addEventListener('touchcancel',ab)}
/* Gibt es eine neue Version? Beim Öffnen und beim Zurückkommen, höchstens alle 2 Minuten */
let t0=0;async function schau(){if(!meta||document.hidden||Date.now()-t0<12e4)return;t0=Date.now();try{const r=await fetch('/hustlebro/stand.txt',{cache:'no-store'});if(r.ok&&(await r.text()).split('|')[0]!==meta.split('|')[0]){da=true;const f=()=>spielt()?setTimeout(f,3000):weg();f()}}catch(e){}}
schau();document.addEventListener('visibilitychange',schau);
const vs=document.getElementById('stand');if(vs&&meta)vs.textContent='Version vom '+meta.split('|')[1]})();
