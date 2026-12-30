/* 1. ЗАПУСК. Тримає на телефоні саму оболонку застосунку (сторінку, код, шрифт, значки), тож він відкривається одразу, навіть із поганим зв'язком.
   Сум і справ тут немає. Нову версію бере у фоні цілком і лише тоді замінює стару. */
const SHELL='stezhka-shell',PAGE=new URL('./',self.registration.scope).href,FONTS=['fonts/rubik-cyr-ext.woff2','fonts/rubik-cyr.woff2','fonts/rubik-lat.woff2','icons/icon-192.png'];
async function renew(){const r=await fetch(PAGE+'index.html',{cache:'no-cache'});if(!r.ok)throw Error('page');const h=await r.clone().text(),js=[...h.matchAll(/<script src="([\w.]+\.js\?v=\w+)"/g)].map(m=>PAGE+m[1]);if(!js.length)throw Error('shape');
 const c=await caches.open(SHELL),old=await c.match(PAGE);if(old&&await old.text()===h)return;
 const all=[...js,...FONTS.map(f=>PAGE+f)],got=await Promise.all(all.map(async u=>{if(js.includes(u)||!await c.match(u)){const x=await fetch(u);if(!x.ok)throw Error(u);return[u,x]}}));
 for(const g of got)if(g)await c.put(...g);await c.put(PAGE,r);
 for(const k of await c.keys())if(k.url!==PAGE&&!all.includes(k.url))await c.delete(k)}
self.addEventListener('message',e=>{if(e.data==='renew')e.waitUntil(renew().then(()=>e.ports[0]?.postMessage('ok'),()=>e.ports[0]?.postMessage('no')))});
self.addEventListener('fetch',e=>{const q=e.request,u=q.url.split('#')[0];if(q.method!=='GET'||!u.startsWith(PAGE))return;
 if(q.mode==='navigate'){const p=u.split('?')[0];if(p!==PAGE&&p!==PAGE+'index.html')return;const c=caches.open(SHELL).then(c=>c.match(PAGE));e.respondWith(c.then(r=>r||fetch(q)));e.waitUntil(c.then(()=>renew()).catch(()=>{}));return}
 if(/\.js\?v=\w+$/.test(u)||FONTS.some(f=>u===PAGE+f))e.respondWith(caches.open(SHELL).then(c=>c.match(u)).then(r=>r||fetch(q)))});

/* 2. СПОВІЩЕННЯ. Сповіщення приходить порожнім, тож через сервери Google чи Apple не йде ні сума, ні назва:
   телефон сам питає твій сервер, що сталося, і складає текст тут. Не вийшло спитати: текст без суми. */
self.window=self;try{importScripts('config.js')}catch(e){}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil?.(renew().catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const uah=x=>(Math.round(x*100)/100).toLocaleString('uk-UA',{minimumFractionDigits:Math.round(x*100)%100?2:0,maximumFractionDigits:2}).replace(/\s/g,'\u00a0')+'\u00a0₴',HOME='./';
/* ТЕКСТИ. Змінити слова можна тут */
const ASK={t:'Що сьогодні в планах?',b:'Торкнись, щоб наговорити або написати.',go:'./?z=ask',tag:'stezhka'},REV={t:'Рев\'ю готове',b:'Витрати й справи разом. Торкнись, щоб глянути.',go:'./?z=review',tag:'stezhka'},
 SOME={t:'Є нова витрата',b:'Торкнись, щоб побачити, скільки ще можна сьогодні.',go:HOME,tag:'stezhka-buy'};
const rest=v=>{if(v===null||v===undefined)return'Торкнись, щоб побачити, скільки ще можна сьогодні.';v=Math.round(v);return v>0?`Сьогодні ще можна ${uah(v)}.`:v<0?`Сьогодні вже на ${uah(-v)} більше за суму дня.`:'Суму на сьогодні використано.'};
const many=n=>`${n} ${n%10===1&&n%100!==11?'витрата':n%10>1&&n%10<5&&(n%100<12||n%100>14)?'витрати':'витрат'}`;
const buy=(l,v)=>({t:l.length===1?`${l[0].t}, ${uah(l[0].a)}`:`${many(l.length)}, ${uah(l.reduce((s,x)=>s+x.a,0))}`,b:(l.length===1?'':l.slice(0,4).map(x=>`${x.t} ${uah(x.a)}`).join(', ')+(l.length>4?' і ще':'')+'. ')+rest(v),go:HOME,tag:'stezhka-buy'});
const clock=d=>{const h=d.getHours(),m=h*60+d.getMinutes();return m>=22*60-3&&m<=22*60+15?REV:m>=597&&m<=615?ASK:SOME};
/* сервер попередньої версії цього питання не знає: тоді кажу за годиною, як раніше */
const before=h=>h>=20?REV:h>=9&&h<14?ASK:{t:'Стежка',b:'Сповіщення працюють.',go:HOME,tag:'stezhka'};
async function ask(){const c=await caches.open('stezhka'),k=await c.match('token');if(!k||!self.STEZHKA_API)throw Error('none');const a=new AbortController(),t=setTimeout(()=>a.abort(),20000);
 try{const x=await fetch(self.STEZHKA_API,{method:'POST',body:JSON.stringify({do:'news',t:await k.text()}),headers:{'Content-Type':'text/plain;charset=utf-8'},redirect:'follow',credentials:'omit',referrerPolicy:'no-referrer',signal:a.signal});return await x.json()}finally{clearTimeout(t)}}
async function notes(){const now=new Date();let r;try{r=await ask()}catch(e){return[clock(now)]}
 if(!r?.ok)return[r?.code==='bad_request'?before(now.getHours()):clock(now)];
 const l=r.news||[],out=[],b=l.filter(x=>x.k==='buy').flatMap(x=>x.l);if(l.some(x=>x.k==='rev'))out.push(REV);if(l.some(x=>x.k==='ten'))out.push(ASK);if(l.some(x=>x.k==='test'))out.push({t:'Сповіщення працюють',b:rest(r.left),go:HOME,tag:'stezhka'});if(b.length)out.push(buy(b,r.left));
 if(out.length)return out;
 /* друге сповіщення про вже показане: телефон вимагає щось показати, тож тихо повторюю суму на тому самому місці */
 const old=(await self.registration.getNotifications?.({tag:'stezhka-buy'}))?.[0];return[{t:old?.title||'Стежка',b:old?.body||rest(r.left),go:HOME,tag:'stezhka-buy',mute:true}]}
self.addEventListener('push',e=>e.waitUntil(notes().then(l=>{const h=new Date().getHours();return Promise.all(l.map(m=>{const mute=!!m.mute||h<7;return self.registration.showNotification(m.t,{body:m.b,icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:m.tag,renotify:!mute,silent:mute,lang:'uk',data:{go:m.go}})}))})));
self.addEventListener('notificationclick',e=>{e.notification.close();const go=new URL(e.notification.data?.go||'./',self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(c=>c.url.startsWith(self.registration.scope));if(w){w.postMessage({go});return w.focus()}return self.clients.openWindow(go)}))});
