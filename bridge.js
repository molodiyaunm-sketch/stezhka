/* МІСТ. Екрани «Стежки» просять календар, суми, пам'ять і голос; тут ці прохання йдуть на твій сервер.
   Без адреси сервера відповідає вигадане: можна клацати все, нікуди нічого не йде. */
{
const API=window.STEZHKA_API||'',KEY='stezhka-key',store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const fail=(code,message,retryable)=>Object.assign(new Error(message||code),{code,retryable:!!retryable});
/* сповіщення складає окремий фоновий скрипт, а він бачить лише це сховище: кладу туди той самий ключ входу, на виході прибираю */
const share=v=>{try{if(API&&window.caches)caches.open('stezhka').then(c=>v?c.put('token',new Response(v)):c.delete('token')).catch(()=>{})}catch(e){}};
let token=store.get(KEY),boot=null,open;share(token);const ready=new Promise(z=>{open=z});
async function net(body,wait=45000){const c=new AbortController(),t=setTimeout(()=>c.abort(),wait);let r;
 /* text/plain: такий запит браузер шле без попередньої перевірки, якої Apps Script не вміє */
 try{const x=await fetch(API,{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'text/plain;charset=utf-8'},redirect:'follow',credentials:'omit',referrerPolicy:'no-referrer',signal:c.signal});r=await x.json()}
 catch(e){throw fail('network','Немає зв\'язку із сервером.',!['create_event'].includes(body.tool))}finally{clearTimeout(t)}
 if(r?.ok)return r;throw fail(r?.code||'server',r?.message,r?.retryable)}
async function call(what,more){if(!API)return window.STEZHKA_DEMO(what,more||{});
 try{return await net({...more,do:what,t:token})}catch(e){if(e.code==='login'){token=null;store.set(KEY,null);share(null);dispatchEvent(new Event('stezhka-login'));throw fail('needs_reauth')}throw e}}
/* той самий вигляд, до якого звикли екрани */
const mcp={callTool:async(s,tool,args)=>({payload:(await call('tool',{tool,args})).payload}),
 watchTool(s,tool,args,cb,o={}){let on=true,busy=false,at=Date.now();const go=async()=>{if(!on||busy||document.hidden)return;busy=true;try{const r=await mcp.callTool(s,tool,args);at=Date.now();if(on)cb({type:'data',result:r})}catch(error){if(on)cb({type:'error',error})}busy=false},
   t=setInterval(go,Math.max(6e4,o.refetchInterval||12e4)),v=()=>{if(!document.hidden&&Date.now()-at>2e4)go()};document.addEventListener('visibilitychange',v);return()=>{on=false;clearInterval(t);document.removeEventListener('visibilitychange',v)}}};
const db={doc:path=>{const key=path.split('/').pop();return{set:async value=>{await call('save',{key,value});boot.state[key]=value},onSnapshot(cb){const send=()=>cb({exists:!!boot.state[key],data:()=>boot.state[key],metadata:{}});setTimeout(send,0);addEventListener('stezhka-state',send);return()=>removeEventListener('stezhka-state',send)}}}};
const sample={json:async(prompt,o={})=>{const r=call('split',{prompt}),stop=new Promise((_,no)=>o.signal?.addEventListener('abort',()=>no(fail('cancelled'))));return(await Promise.race([r,stop])).out}};

/* ГОЛОС. Є ключ Cloudflare: записую й розпізнаю на сервері, однаково на Android та iPhone.
   Немає: на Android слухає браузер, на iPhone лишається мікрофон клавіатури (розпізнавання Safari у встановлених застосунках не працює). */
const phone=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function voice(){const on={p:[],f:[],s:[]},say=(k,e)=>on[k].forEach(f=>f(e)),base={onPartial:f=>on.p.push(f),onFinal:f=>on.f.push(f),onState:f=>on.s.push(f)};
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(boot.hear&&navigator.mediaDevices?.getUserMedia&&(window.AudioContext||window.webkitAudioContext)){
  let live=null;
  async function start(){if(live)return;let m;try{m=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}})}catch(e){throw fail(/NotAllowed|Security/.test(e.name)?'not_granted':'unavailable')}
   const ctx=new(window.AudioContext||window.webkitAudioContext)();await ctx.resume();const src=ctx.createMediaStreamSource(m),node=ctx.createScriptProcessor(4096,1,1),me=live={m,ctx,node,buf:[],n:0,q:Promise.resolve(),bad:'',rate:ctx.sampleRate,at:Date.now()};
   node.onaudioprocess=e=>{if(live!==me)return;const x=new Float32Array(e.inputBuffer.getChannelData(0));me.buf.push(x);me.n+=x.length;
    /* шматок близько пів хвилини: кінець шукаю в тихому місці, щоб не різати слово */
    if(me.n>me.rate*25&&(Math.max(...x.map(Math.abs))<.015||me.n>me.rate*40))cut(me);if(Date.now()-me.at>6e5)end('time_limit')};
   src.connect(node);node.connect(ctx.destination);say('s',{state:'listening'})}
  function cut(me){const b=me.buf,n=me.n;me.buf=[];me.n=0;if(n<me.rate*.4)return;const audio=wav(b,n,me.rate);me.q=me.q.then(async()=>{try{const t=(await call('hear',{audio})).text;if(t)say('f',{text:t+' '})}catch(e){me.bad=e.code||'upstream_error'}})}
  async function end(reason){const me=live;if(!me)return;live=null;me.node.disconnect();me.m.getTracks().forEach(t=>t.stop());cut(me);say('s',{state:'finishing'});me.ctx.close().catch(()=>{});await me.q;say('s',{state:'idle',reason:me.bad?'upstream_error':reason})}
  return{...base,start,stop:()=>end('stopped')}}
 if(SR&&!phone){let r=null,why='';
  return{...base,start:()=>new Promise((yes,no)=>{r=new SR();r.lang='uk-UA';r.continuous=true;r.interimResults=true;why='stopped';let began=false,seen=0;
    r.onstart=()=>{began=true;say('s',{state:'listening'});yes()};
    r.onresult=e=>{let part='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal){if(i>=seen){seen=i+1;say('f',{text:t.trim()+' '})}}else part+=t}say('p',{text:part})};
    r.onerror=e=>{why=/not-allowed|service/.test(e.error)?'not_granted':e.error==='no-speech'||e.error==='aborted'?'stopped':'upstream_error';if(!began)no(fail(why))};
    r.onend=()=>{r=null;say('s',{state:'idle',reason:why})};r.start()}),stop:()=>{if(r){say('s',{state:'finishing'});r.stop()}}}}
 return null}
/* 16 кГц, моно, WAV: такий звук читається будь-де, хоч який телефон його записав */
function wav(parts,n,rate){const all=new Float32Array(n);let o=0;parts.forEach(p=>{all.set(p,o);o+=p.length});const k=rate/16000,len=Math.floor(n/k),v=new DataView(new ArrayBuffer(44+len*2)),w=(p,s)=>[...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));
 w(0,'RIFF');v.setUint32(4,36+len*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,len*2,true);
 for(let i=0;i<len;i++){const a=Math.floor(i*k),b=Math.max(a+1,Math.min(n,Math.floor((i+1)*k)));let s=0;for(let j=a;j<b;j++)s+=all[j];v.setInt16(44+i*2,Math.max(-1,Math.min(1,s/(b-a)))*32767,true)}
 const u=new Uint8Array(v.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
let ear;
window.claude={use:async n=>{await ready;return n==='mcp'?mcp:n==='db'?db:n==='sample'?(boot.ai?sample:null):n==='dictation'?(ear===undefined?ear=voice():ear):null}};

async function enter(){boot=await call('boot');boot.state=boot.state||{};open();dispatchEvent(new Event('stezhka-ready'));return boot}
/* інший пристрій міг відповісти на питання дня: підтягую пам'ять, коли застосунок знову на екрані */
let last=Date.now();document.addEventListener('visibilitychange',()=>{if(document.hidden||!boot||Date.now()-last<3e4)return;last=Date.now();call('boot').then(b=>{Object.assign(boot,b);dispatchEvent(new Event('stezhka-state'))},()=>{})});
window.STEZHKA={demo:!API,phone,call,enter,info:()=>boot,has:()=>!API||!!token,
 code:()=>net({do:'code'}),login:async(code,name)=>{token=(await net({do:'login',code,name})).token;store.set(KEY,token);share(token);return boot?(Object.assign(boot,await call('boot')),dispatchEvent(new Event('stezhka-state')),boot):enter()},
 out:async all=>{try{await call(all?'logout_all':'logout')}finally{token=null;store.set(KEY,null);share(null);location.reload()}},wav};
}
