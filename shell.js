/* ВХІД, НАЛАШТУВАННЯ, СПОВІЩЕННЯ: те, чого на сторінці в Claude не було. Малюється в тому самому стилі. */
{
const $=i=>document.getElementById(i),S=window.STEZHKA,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const home=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true,can='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const from=u=>{const z=new URL(u,location.href).searchParams.get('z');window.STEZHKA_FROM=z==='ask'||z==='review'?z:''};from(location.href);if(location.search)history.replaceState(null,'',location.pathname+location.hash);
let reg=null,install=null,busy=false,note='';
if('serviceWorker'in navigator){navigator.serviceWorker.register('sw.js').then(r=>{reg=r},()=>{});navigator.serviceWorker.addEventListener('message',e=>{if(typeof e.data?.go==='string'){from(e.data.go);dispatchEvent(new Event('stezhka-state'))}})}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e;hint();paint()});addEventListener('appinstalled',()=>{install=null;hint();paint()});

/* вхід */
const gate=$('gate');let step='load',err='';
/* заставка стоїть, доки екран не готовий цілком: і суми, і справи */
let slow=0,late=false;const wait=()=>{clearTimeout(slow);late=false;slow=setTimeout(()=>{late=true;if(step==='load')door();slow=setTimeout(()=>{if(step==='load'&&S.info())inn()},9000)},3000)},inn=()=>{if(step!=='load')return;clearTimeout(slow);step='in';door();after()};
addEventListener('stezhka-whole',()=>{if(S.info())inn()});addEventListener('stezhka-cover',()=>{if(step!=='in')return;step='load';wait();door()});
function door(){gate.hidden=step==='in';gate.classList.toggle('load',step==='load');document.querySelectorAll('main,footer').forEach(e=>{e.inert=step!=='in'});if(step==='in')return;
 $('gatef').innerHTML=step==='load'?`<img src="icons/icon-192.png" width="112" height="112" alt="Стежка"><p role="status">${late?'Збираю день…':''}</p>`:step==='net'?`<h1>Стежка</h1><p>${esc(err)}</p><button class="go" data-g="again">Спробувати ще раз</button>`
  :step==='ask'?`<h1>Стежка</h1><p>Щоб увійти, надішлю код на твою пошту. Адресу я знаю.</p>${err?`<p class="er" role="alert">${esc(err)}</p>`:''}<button class="go" data-g="send"${busy?' disabled':''}>${busy?'Надсилаю…':'Надіслати код'}</button>`
  :`<h1>Код із пошти</h1><p>Шість цифр, діє 10 хвилин.</p><form id="gform"><input id="gc" inputmode="numeric" autocomplete="one-time-code" maxlength="7" aria-label="Код"${busy?' disabled':''}>${err?`<p class="er" role="alert">${esc(err)}</p>`:''}<button class="go"${busy?' disabled':''}>${busy?'Входжу…':'Увійти'}</button></form><button class="x" data-g="send">Надіслати інший код</button>`;
 $('gc')?.focus()}
const nm=()=>`${S.phone?'iPhone':/Android/.test(navigator.userAgent)?'Android':'Комп\'ютер'}${home()?', застосунок':', браузер'}`;
async function run(f,next){busy=true;err='';door();try{await f();if(next==='in'){if(S.done){location.reload();return}step='load';wait()}else step=next}catch(e){err=e.code==='network'?'Немає зв\'язку. Перевір інтернет і спробуй ще раз.':e.message&&/[а-яіїє]/i.test(e.message)?e.message:'Не вийшло. Спробуй ще раз.'}busy=false;door();if(step==='in')after()}
async function begin(){if(!S.has()){step='ask';door();return}step='load';wait();door();if(S.done&&S.info())inn();try{await S.enter();if(S.done)inn();else hint()}catch(e){if(e.code==='needs_reauth'){step='ask';err='';door()}else if(!S.info()){clearTimeout(slow);step='net';err='Немає зв\'язку із сервером.';door()}else if(S.done)inn()}}
gate.addEventListener('click',e=>{const g=e.target.closest('[data-g]')?.dataset.g;if(busy||!g)return;if(g==='again')begin();else run(()=>S.code(),'code')});
gate.addEventListener('submit',e=>{e.preventDefault();const c=$('gc').value;if(!busy&&c.replace(/\D/g,'').length===6)run(()=>S.login(c,nm()),'in');else{err='Потрібні шість цифр.';door()}});
addEventListener('stezhka-login',()=>{if(step==='in'){$('set').close?.();step='ask';err='Вхід більше не діє, увійди ще раз.';door()}});

/* сповіщення */
const b64=s=>Uint8Array.from(atob((s+'==='.slice((s.length+3)%4)).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),perm=()=>can?Notification.permission:'none',on=()=>perm()==='granted'&&!!S.info()?.push;
async function subscribe(){const r=reg||await navigator.serviceWorker.ready,key=b64(S.info().vapid);let s=await r.pushManager.getSubscription();
 if(s){const k=new Uint8Array(s.options?.applicationServerKey||0);if(k.length!==key.length||k.some((x,i)=>x!==key[i])){await s.unsubscribe();s=null}}
 s=s||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});await S.call('push_on',{endpoint:s.endpoint});S.info().push=true}
async function turnOn(){if(S.demo){note='У прикладі сповіщень немає: вони з\'являться разом із сервером.';paint();return}
 /* дозвіл питаю прямо з дотику: інакше iPhone відмовляє */
 let p;try{p=await Notification.requestPermission()}catch(e){p='denied'}note=p==='granted'?'Вмикаю…':'Телефон не дозволив. Увімкни сповіщення для «Стежки» в налаштуваннях телефона.';paint();if(p!=='granted')return;
 try{await subscribe();await S.call('push_test');note='Увімкнено. Зараз прийде пробне.'}catch(e){note=on()?'Увімкнено, але пробне не пішло.':'Не вийшло ввімкнути. Спробуй ще раз.'}hint();paint()}
function after(){hint();if(!S.demo&&perm()==='granted')subscribe().catch(()=>{})}
/* один тихий рядок над планом, доки сповіщення не ввімкнено */
function hint(){const h=$('hint'),off=(()=>{try{return localStorage.getItem('stezhka-hint')}catch(e){}})();const need=step==='in'&&!S.demo&&!off&&!on()&&(can||S.phone);h.hidden=!need;if(need)h.innerHTML=`<button data-s="${S.phone&&!home()?'open':'push'}">${S.phone&&!home()?'Додай «Стежку» на початковий екран, тоді зможу нагадувати':'Увімкнути сповіщення про витрати, плани й рев\'ю'}</button><button class="hx" data-s="nohint" aria-label="Не зараз"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg></button>`}

/* налаштування */
const D=$('set'),row=(k,t)=>`<label class="sw"><span>${t}</span><input type="checkbox" role="switch" data-p="${k}"${S.info()?.prefs?.[k]?' checked':''}></label>`;
function paint(){if(!D.open)return;const y=D.scrollTop;D.innerHTML=`<h2 id="seth" tabindex="-1">Налаштування</h2><h3>Сповіщення</h3>${S.phone&&!home()?'<p>На iPhone вони працюють лише в застосунку з початкового екрана. У Safari торкнись «Поділитися», потім «На початковий екран», і відкрий «Стежку» звідти.</p>'
  :!can&&!S.demo?'<p>Цей браузер сповіщень не вміє.</p>':on()?`${S.info().prefs.buy===undefined?'':row('buy','Після кожної витрати: скільки ще можна сьогодні')}${row('ten','Щодня о 10:00: що в планах')}${row('week','Неділя о 22:00: рев\'ю тижня')}${row('month','Останній день місяця о 22:00: рев\'ю місяця')}<button class="del" data-s="test">Надіслати пробне</button>`:'<p>Після витрати скажу, скільки ще можна сьогодні, о 10:00 спитаю про плани, у неділю о 22:00 покажу рев\'ю.</p><button class="go" data-s="push">Увімкнути</button>'}${note?`<p class="nt" role="status">${esc(note)}</p>`:''}
 ${install?'<h3>На екран телефона</h3><button class="del" data-s="install">Встановити «Стежку»</button>':''}<h3>Інше</h3><button class="del" data-exs="1">Приклади з вигаданими даними</button>${S.demo?'<p>Зараз усе вигадане: адреси сервера ще немає.</p>':`<button class="del" data-s="out">Вийти на цьому пристрої</button>${S.info()?.devices>1?`<button class="del" data-s="outall">Вийти на всіх пристроях, їх ${S.info().devices}</button>`:''}`}<button class="x" data-s="close">Закрити</button>`;D.scrollTop=y}
const openSet=()=>{note='';if(!D.open)D.showModal();paint();$('seth').focus()};
document.addEventListener('click',async e=>{if(e.target===D){D.close();return}const b=e.target.closest('[data-s],#setb');if(!b){if(D.open&&e.target.closest('[data-exs]'))D.close();return}
 const s=b.dataset.s;if(b.id==='setb'||s==='open')openSet();else if(s==='close')D.close();else if(s==='push')turnOn().then(()=>{if(!D.open&&!on())openSet()});
 else if(s==='nohint'){try{localStorage.setItem('stezhka-hint','1')}catch(x){}hint()}
 else if(s==='test'){note='Надсилаю…';paint();S.call('push_test').then(()=>{note='Надіслано. Якщо не прийшло, перевір сповіщення в налаштуваннях телефона.'},()=>{note='Не надіслалось. Спробуй вимкнути й увімкнути сповіщення.'}).then(paint)}
 else if(s==='install'){const i=install;install=null;i.prompt();paint()}else if(s==='out')S.out();else if(s==='outall')S.out(true)},true);
D.addEventListener('change',e=>{const k=e.target.dataset.p;if(!k)return;const v=e.target.checked;S.info().prefs[k]=v;S.call('prefs',{[k]:v}).then(r=>{S.info().prefs=r.prefs},()=>{S.info().prefs[k]=!v;note='Не збереглось. Спробуй ще раз.'}).then(paint)});
/* нова версія підхоплюється сама: питаю сторінку, коли застосунок відкрили або повернулись до нього */
const V=x=>(x.match(/shell\.js\?v=(\w+)/)||[])[1],mineV=V(document.documentElement.innerHTML);let seenV=0;
async function fresh(){if(!mineV||document.hidden||Date.now()-seenV<3e5)return;seenV=Date.now();
 try{const v=V(await(await fetch('./index.html',{cache:'no-cache'})).text());if(!v||v===mineV||document.querySelector('dialog[open]')||sessionStorage.getItem('stezhka-v')===v)return;sessionStorage.setItem('stezhka-v',v);
 const w=navigator.serviceWorker?.controller;if(w)await new Promise(z=>{const c=new MessageChannel();c.port1.onmessage=z;setTimeout(z,15000);w.postMessage('renew',[c.port2])});if(!document.querySelector('dialog[open]'))location.reload()}catch(e){}}
document.addEventListener('visibilitychange',fresh);
door();begin();setTimeout(fresh,4000);
}
