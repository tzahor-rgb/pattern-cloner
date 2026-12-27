const { chromium, devices } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const S=__dirname+'/out',PORT=8145;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,r)=>{let f=path.join(S,'srv',q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; if(!fs.existsSync(f)){r.writeHead(404);return r.end()} r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(r)}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.setDefaultTimeout(4000);
await p.addInitScript(()=>{window.heard=[];const O=AudioBufferSourceNode;window.AudioBufferSourceNode=class extends O{constructor(c,o){super(c,o);window.heard.push(o.buffer.length)}}});
const shot=n=>p.screenshot({path:`${S}/u${n}.png`}), ok=(n,v,x='')=>console.log(v?'ok ':'BAD',n,x), w=ms=>p.waitForTimeout(ms);
const url=`http://localhost:${PORT}/pattern-cloner/`, H='dialog.home[open] ';
const isHome=async()=>await p.locator('dialog.home[open]').count()===1, tip=()=>p.textContent('.home .tip span'), deck=s=>p.evaluate(s=>document.querySelector('.home .deck.'+s).innerText.replace(/\n/g,' '),s);
const grid=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('[data-lane]')].map(r=>[r.querySelector('b').textContent,r.querySelector('small').textContent,[...r.querySelectorAll('[data-note]')].map(n=>n.style.left)])));
const sides=()=>p.evaluate(()=>[...document.querySelectorAll('.part')].map(b=>b.dataset.part+':'+b.dataset.side).join(' '));
const fade=v=>p.locator('.fader input').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
const style=async(g,s)=>{await p.click(`dialog[open]:not(.home) [data-genre="${g}"]`);if(s)await p.click(`dialog[open] [data-style="${s}"]`);await p.click('dialog[open]:not(.home) .close')};

const L='dialog.library[open] ',rows=()=>p.evaluate(()=>[...document.querySelectorAll('.library .deck')].map(d=>d.querySelector('input').value)),stat=()=>p.textContent('#status'),pressed=()=>p.getAttribute('#save','aria-pressed'),listBtn=()=>p.textContent('.home .list');

const bars=()=>p.evaluate(()=>{const d=JSON.parse(localStorage['pattern-cloner:desk']),w=d[d.slot];const c=Array(w.bars).fill(0);for(const l of w.lanes)for(const n of l.notes)c[Math.floor(n.start/3840)]++;return c}),names=()=>p.evaluate(()=>{const d=JSON.parse(localStorage['pattern-cloner:desk']);return d.mix?.name});

await p.goto(url);await p.click('[data-open=a]');await p.click('dialog[open] [data-genre="1"]');await shot(1);let n=2;
for(const [k,bpm] of [['techHouse','126'],['chicago','122'],['afroHouse','120'],['ukGarage','132']]){await p.click(`dialog[open] [data-style=${k}]`);ok(k,await p.inputValue('#tools input')===bpm&&JSON.parse(await grid()).length>=3);await p.click('dialog[open] .close');ok('name fits '+k,await p.evaluate(()=>[...document.querySelectorAll('#style b,#make button')].every(b=>b.scrollWidth<=b.clientWidth)));if(k==='chicago'){for(let i=0;i<25&&!(await p.locator('.lane-head b.long').count());i++)await p.click('#generate');ok('Tambourine on one line',await p.evaluate(()=>{const b=document.querySelector('.lane-head b.long');return b&&b.getClientRects&&b.offsetHeight<20}))}await shot(n++);if(k!=='ukGarage')await p.click('#style')}
await p.click('#home');await p.click('[data-open=b]');await style(0,'trap');await p.click('#home');await p.click(H+'.do');ok('mix with trap',JSON.parse(await grid()).length>=3,await p.textContent('#menu span'));await shot(6);
await p.click('#export');await w(700);console.log((await p.locator('dialog[open] .files button').allTextContents()).slice(-2).join(' '));
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
