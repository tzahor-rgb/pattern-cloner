const { chromium, devices } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const S=__dirname+'/out',PORT=8150;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};let hang=false;
const srv=http.createServer((q,r)=>{if(hang&&/wav/.test(q.url))return;let f=path.join(S,'srv',q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; if(!fs.existsSync(f)){r.writeHead(404);return r.end()} r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(r)}).listen(PORT);
const sim={
 normal:()=>{},
 // iOS: says it runs, but its clock stands still, once the app was in the background
 frozen:()=>{const d=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'currentTime');Object.defineProperty(BaseAudioContext.prototype,'currentTime',{get(){return this.__f??d.get.call(this)}});window.breakIt=()=>{for(const c of window.ctxs)c.__f=d.get.call(c)}},
 // iOS: interrupted, and resume never answers
 interrupted:()=>{const d=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state'),r=AudioContext.prototype.resume,t=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'currentTime');Object.defineProperty(BaseAudioContext.prototype,'state',{get(){return this.__i?'interrupted':d.get.call(this)}});Object.defineProperty(BaseAudioContext.prototype,'currentTime',{get(){return this.__f??t.get.call(this)}});AudioContext.prototype.resume=function(){return this.__i?new Promise(()=>{}):r.call(this)};window.breakIt=()=>{for(const c of window.ctxs){c.__f=t.get.call(c);c.__i=true}};
   // and a context made after a wait, not directly in a tap, stays silent
   const A=AudioContext;let tap=0;addEventListener('click',()=>{tap=1;queueMicrotask(()=>{});setTimeout(()=>tap=0)},true);window.AudioContext=class extends A{constructor(o){super(o);if(!tap){this.__i=true;this.__f=0}window.ctxs.push(this)}}},
 decode:()=>{let n=0;const d=BaseAudioContext.prototype.decodeAudioData;BaseAudioContext.prototype.decodeAudioData=function(...a){return n++<3?new Promise(()=>{}):d.apply(this,a)}},
};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
await Promise.all([...Object.keys(sim),'slowfiles'].map(async k=>{
 const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log(k,'ERR',e.message));
 await p.addInitScript(()=>{window.ctxs=[];window.heard=0;const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(!(this.context.__f!=null))window.heard++;return s.apply(this,a)}});
 if(sim[k])await p.addInitScript(sim[k]);
 await p.addInitScript(()=>{const A=window.AudioContext;if(!/ctxs/.test(A.toString()))window.AudioContext=class extends A{constructor(o){super(o);window.ctxs.push(this)}}});
 if(k==='slowfiles')await p.route('**/*.wav',()=>{});
 await p.goto(`http://localhost:${PORT}/pattern-cloner/`);await p.click('[data-open=a]');await p.click('dialog[open] [data-genre="0"]');await p.click('dialog[open] [data-style=trap]');await p.click('dialog[open] .close');await p.click('#home');
 const H='dialog.home[open] .play',play=async()=>{await p.evaluate(()=>{heard=0});await p.click(H);await p.waitForTimeout(3200);return [await p.textContent(H),await p.evaluate(()=>heard),await p.textContent('.home .tip span')]};
 console.log(k,'first',JSON.stringify(await play()));
 if(await p.textContent(H)==='Stop')await p.click(H);
 if(await p.evaluate(()=>!!window.breakIt)){await p.evaluate(()=>breakIt());for(let i=1;i<4;i++){console.log(k,'after background, tap',i,JSON.stringify(await play()));if(await p.textContent(H)==='Stop')await p.click(H)}}
 if(k==='normal'){ // random use while playing
  await p.click('[data-open=a]').catch(()=>{});
  for(let i=0;i<140;i++){const sel=['#generate','#vary','#play','#home','[data-kit="707"]','[data-kit="909"]','#loop','#undo','[data-open=a]','[data-open=b]','[data-another=a]','.shuffle','.do','.home .play','[data-copy=b]','dialog[open]:not(.home) .generate','dialog[open]:not(.home) .close'][Math.floor(Math.random()*17)];await p.locator(sel).first().click({timeout:60}).catch(()=>{})}
  const n=await p.evaluate(()=>{heard=0;return 1});if(await p.locator('dialog.home[open]').count()){if(await p.textContent(H)==='Play')await p.click(H)}else {await p.locator('dialog[open]:not(.home) .close').click({timeout:300}).catch(()=>{});if(await p.textContent('#play')==='Play')await p.click('#play')}
  await p.waitForTimeout(1500);console.log('random use then play: heard',await p.evaluate(()=>heard),'loop',await p.evaluate(()=>JSON.parse(localStorage['pattern-cloner:settings']).loop));}
}));await b.close();srv.close();process.exit(0)})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
