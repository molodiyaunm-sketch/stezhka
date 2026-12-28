/* Лише сповіщення. Нічого не зберігає для роботи без інтернету. Сповіщення приходить порожнім, текст складаю тут:
   сум і назв справ у ньому немає, бо його видно на заблокованому екрані. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const text=h=>h>=20?{t:'Рев\'ю готове',b:'Витрати й справи разом. Торкнись, щоб глянути.',go:'./?z=review'}:h>=9&&h<14?{t:'Що сьогодні в планах?',b:'Торкнись, щоб наговорити або написати.',go:'./?z=ask'}:{t:'Стежка',b:'Сповіщення працюють.',go:'./'};
self.addEventListener('push',e=>{const m=text(new Date().getHours());e.waitUntil(self.registration.showNotification(m.t,{body:m.b,icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:'stezhka',renotify:true,lang:'uk',data:{go:m.go}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const go=new URL(e.notification.data?.go||'./',self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(c=>c.url.startsWith(self.registration.scope));if(w){w.postMessage({go});return w.focus()}return self.clients.openWindow(go)}))});
