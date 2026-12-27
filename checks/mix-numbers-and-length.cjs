const { chromium, devices } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const S=__dirname+'/out',PORT=8143;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,r)=>{let f=path.join(S,'srv',q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; if(!fs.existsSync(f)){r.writeHead(404);return r.end()} r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(r)}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.setDefaultTimeout(4000);
await p.addInitScript(()=>{window.heard=[];const O=AudioBufferSourceNode;window.AudioBufferSourceNode=class extends O{constructor(c,o){super(c,o);window.heard.push(o.buffer.length)}}});
const shot=n=>p.screenshot({path:`${S}/r${n}.png`}), ok=(n,v,x='')=>console.log(v?'ok ':'BAD',n,x), w=ms=>p.waitForTimeout(ms);
const url=`http://localhost:${PORT}/pattern-cloner/`, H='dialog.home[open] ';
const isHome=async()=>await p.locator('dialog.home[open]').count()===1, tip=()=>p.textContent('.home .tip span'), deck=s=>p.evaluate(s=>document.querySelector('.home .deck.'+s).innerText.replace(/\n/g,' '),s);
const grid=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('[data-lane]')].map(r=>[r.querySelector('b').textContent,r.querySelector('small').textContent,[...r.querySelectorAll('[data-note]')].map(n=>n.style.left)])));
const sides=()=>p.evaluate(()=>[...document.querySelectorAll('.part')].map(b=>b.dataset.part+':'+b.dataset.side).join(' '));
const fade=v=>p.locator('.fader input').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
const style=async(g,s)=>{await p.click(`dialog[open]:not(.home) [data-genre="${g}"]`);if(s)await p.click(`dialog[open] [data-style="${s}"]`);await p.click('dialog[open]:not(.home) .close')};

const L='dialog.library[open] ',rows=()=>p.evaluate(()=>[...document.querySelectorAll('.library .deck')].map(d=>d.querySelector('input').value)),stat=()=>p.textContent('#status'),pressed=()=>p.getAttribute('#save','aria-pressed'),listBtn=()=>p.textContent('.home .list');

const bars=()=>p.evaluate(()=>{const d=JSON.parse(localStorage['pattern-cloner:desk']),w=d[d.slot];const c=Array(w.bars).fill(0);for(const l of w.lanes)for(const n of l.notes)c[Math.floor(n.start/3840)]++;return c}),names=()=>p.evaluate(()=>{const d=JSON.parse(localStorage['pattern-cloner:desk']);return d.mix?.name});
await p.goto(url);await p.click('[data-open=a]');await p.click('dialog[open] [data-genre="0"]');await shot(1);
for(const [k,bpm] of [['boomBap','92'],['drill','142'],['lofi','80'],['trap','140']]){await p.click(`dialog[open] [data-style=${k}]`);ok(k,await p.inputValue('#tools input')===bpm&&JSON.parse(await grid()).length>=3)}
await p.click('dialog[open] .close');await p.click('#save');const two=await bars(),before=await grid();
await p.click('#menu');for(let i=0;i<3;i++)await p.click('dialog[open] .more');const five=await bars();ok('5 bars, no hole',five.length===5&&five[2]===two[0]&&five[3]===two[1]&&five[4]===two[0]&&two.length===2,JSON.stringify([two,five])+await p.textContent('dialog[open] .remarks'));await p.click('dialog[open] .close');
await p.click('#style');await p.click('dialog[open] [data-bars="8"]');await p.click('dialog[open] .close');const eight=await bars();ok('8 from the style screen keeps and fills',eight.length===8&&eight.slice(0,5).join()===five.join()&&eight.every(n=>n>0),eight.join());
await p.click('#style');await p.click('dialog[open] [data-bars="2"]');await p.click('dialog[open] .close');ok('back to 2 is the same as saved',await grid()===before&&await p.getAttribute('#save','aria-pressed')==='true');
await p.click('#home');await p.click('.deck.b .from');await p.locator('.library [data-use=b]').first().click();await p.click('[data-open=b]');await p.click('#style');await style(0,'lofi');await p.click('#home');
await p.click(H+'.do');ok('first mix is 01',await names()==='Trap x Lo-fi 01',await names());await shot(2);await p.click('#home');await p.click(H+'.do');ok('same mix, same number',await names()==='Trap x Lo-fi 01');
await p.click('#home');await fade(25);await p.click(H+'.do');ok('other mix is 02',await names()==='Trap x Lo-fi 02',await names());await p.click('#save');await p.click('#home');await w(100);await shot(3);
await p.click('.mixed [data-copy=a]');await p.click('[data-another=b]');await fade(50);await p.click(H+'.do');ok('mix of a mix starts at 01',await names()==='Trap x Lo-fi x Lo-fi 01',await names());
await p.click('#export');await w(700);console.log((await p.locator('dialog[open] .files button').allTextContents()).slice(-2).join(' '));await p.click('dialog[open] .close');
await p.click('#home');await p.reload();await w(200);await p.click('.home .list');await w(100);ok('list',true,(await p.evaluate(()=>[...document.querySelectorAll('.library input')].map(i=>i.value+(i.scrollWidth>i.clientWidth?' CUT':'')))).join());await shot(4);
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
