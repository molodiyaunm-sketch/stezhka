/* ВИГАДАНІ ДАНІ: працює, доки не вказано адреси сервера. Усе живе в пам'яті сторінки й зникає після оновлення. */
{
const Z='Europe/Kiev',kd=t=>new Date(t).toLocaleString('sv-SE',{timeZone:Z}),T=kd(Date.now()).slice(0,10),plus=(k,n)=>new Date(Date.parse(k+'T12:00Z')+n*864e5).toISOString().slice(0,10);
const off=(d,h)=>{const g=Date.parse(`${d}T${h}:00Z`);return g-(Date.parse(kd(g).replace(' ','T')+'Z')-g)},iso=(d,h)=>new Date(off(d,h)).toISOString();
let n=0;const ev=(d,h,m,t,x={})=>({id:'demo'+(++n),status:'confirmed',summary:t,created:'2026-12-01T10:00:00Z',organizer:{self:true},start:h?{dateTime:iso(d,h)}:{date:d},end:h?{dateTime:new Date(off(d,h)+m*6e4).toISOString()}:{date:plus(d,1)},...x});
const NAMES=['Подзвонити майстру','Забрати посилку','Дописати сцену 4','Оплатити інтернет','Стоматолог','Купити корм коту','Відправити кошторис','Полагодити полицю','Квитки на потяг','Зустріч з Олею'];
let list=[];for(let i=-34;i<9;i++){const d=plus(T,i),k=Math.abs(i*7+3)%4+1,past=i<0;for(let j=0;j<k;j++)list.push(ev(d,j?`${11+j*3}:30`:'',45,(past&&(i+j)%5?'✅ ':'')+NAMES[(Math.abs(i)*3+j*7)%NAMES.length],{colorId:'9'}));
 list.push(ev(d,'09:00',10,(past?'✅ ':'')+'Погодувати кота',{recurringEventId:'r1'}),ev(d,'21:00',20,(past&&i%3?'✅ ':'')+'Розминка',{recurringEventId:'r2'}))}
const SHOP=[['Кава','Кафе',65],['Продукти','Продукти',310],['Таксі','Таксі',140],['Обід','Кафе',180],['Аптека','Здоров\'я',220],['Кіно','Дозвілля',250]],ops=[],days={};
for(let i=0;i<40;i++){const d=plus(T,-i),k=i?i*5%3:2;let s=0;for(let j=0;j<k;j++){const x=SHOP[(i*2+j)%SHOP.length],v=x[2]+i*7%40;s+=v;ops.push({date:`${d} ${String(9+j*4).padStart(2,'0')}:20`,amount:-v,description:x[0],category:x[1]})}days[d]={limit:480,spent:s}}
const spent=days[T].spent,state={hidden:null,asked:null,removing:null,review:null},prefs={ten:true,week:true,month:false};
const no=(code,message)=>Object.assign(new Error(message||code),{code}),at=(s,all)=>all?{date:s.slice(0,10)}:{dateTime:iso(s.slice(0,10),s.slice(11,16))};
const get=id=>{const e=list.find(z=>z.id===id);if(!e)throw no('tool_error','not found');return e},copy=x=>JSON.parse(JSON.stringify(x));
const pots={privat:6800,cash:3600},hands=[];let mat=0;
const TOOL={read_file_content:()=>{const h=hands.reduce((a,x)=>a+(x.day===T?x.a:0),0),lim=Math.floor(480+(pots.privat+pots.cash+h-10400)/30),D=copy(days);D[T]={limit:lim,spent:spent+h};hands.forEach(x=>{if(x.day!==T&&D[x.day])D[x.day].spent+=x.a});
  return{fileContent:JSON.stringify({updated_at:kd(Date.now()).slice(0,16),monobank_ok:true,balances:{white:5400,jar:0,...pots},calc:{daily_limit:lim,spent_today:spent+h},operations_last_14_days:[...ops,...hands.map(x=>({date:x.day+' '+(x.h||'00:00'),amount:-x.a,description:x.t,category:x.c,hand:x.id,pot:x.from}))],from:plus(T,-39),days:D,manual:{at:mat,est:''}})}},
 list_events:a=>{const s=off(a.startTime.slice(0,10),'00:00'),f=off(a.endTime.slice(0,10),'00:00'),b=e=>e.start.dateTime?Date.parse(e.start.dateTime):off(e.start.date,'00:00');return{events:list.filter(e=>b(e)>=s&&b(e)<f).sort((x,y)=>b(x)-b(y))}},
 get_event:a=>get(a.eventId),create_event:a=>{const e=ev(T,'',0,a.summary);e.start=at(a.startTime,a.allDay);e.end=at(a.endTime,a.allDay);e.created=new Date().toISOString();list.push(e);return e},
 update_event:a=>{const e=get(a.eventId);if(a.summary)e.summary=a.summary;if(a.startTime){e.start=at(a.startTime,a.allDay);e.end=at(a.endTime,a.allDay)}return e},delete_event:a=>{get(a.eventId);list=list.filter(z=>z.id!==a.eventId);return{}}};
window.STEZHKA_DEMO=async(what,q)=>{await new Promise(z=>setTimeout(z,120));
 if(what==='boot')return copy({state,vapid:'',prefs,push:false,ai:false,hear:false,devices:1});if(what==='tool')return{payload:copy(TOOL[q.tool](q.args||{}))};
 const now=()=>({payload:copy(TOOL.read_file_content())});
 if(what==='manual'){const was={...pots};['privat','cash'].forEach(k=>{if(typeof q[k]==='number')pots[k]=q[k]});mat=Date.now();return{was,...now()}}
 if(what==='spend'){if(hands.some(x=>x.id===q.id))return now();if(q.take!=='no'){if(q.take!=='zero'&&q.a>pots[q.from])throw no('short','Не вистачає. Обери, як записати.');const v=Math.max(0,pots[q.from]-q.a);q.k=pots[q.from]-v;pots[q.from]=v}hands.push({...q,t:q.what||'Витрата'});mat=Date.now();return now()}
 if(what==='unspend'){const i=hands.findIndex(x=>x.id===q.id);let gave=null;if(i>=0){const x=hands.splice(i,1)[0];gave=x.k||0;pots[x.from]+=gave;mat=Date.now()}return{gave,...now()}}
 if(what==='save'){state[q.key]=q.value;return{}}if(what==='prefs'){Object.assign(prefs,q);return{prefs:copy(prefs)}}return{}};
}
