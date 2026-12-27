const { chromium, devices } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const S=__dirname+'/out',PORT=8161;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,r)=>{let f=path.join(S,'srv',q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; if(!fs.existsSync(f)){r.writeHead(404);return r.end()} r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(r)}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.setDefaultTimeout(4000);
await p.addInitScript(()=>{window.heard=[];const O=AudioBufferSourceNode;window.AudioBufferSourceNode=class extends O{constructor(c,o){super(c,o);window.heard.push(o.buffer.length)}}});
await p.addInitScript(()=>{navigator.canShare=()=>true;navigator.share=async d=>{if(window.cancel)throw new DOMException('no','AbortError');window.active=navigator.userActivation.isActive;window.shared={name:d.files[0].name,type:d.files[0].type,text:await d.files[0].text()}}});
const shot=n=>p.screenshot({path:`${S}/k${n}.png`}), ok=(n,v,x='')=>console.log(v?'ok ':'BAD',n,x), w=ms=>p.waitForTimeout(ms);
const url=`http://localhost:${PORT}/pattern-cloner/`, H='dialog.home[open] ';
const isHome=async()=>await p.locator('dialog.home[open]').count()===1, tip=()=>p.textContent('.home .tip span'), deck=s=>p.evaluate(s=>document.querySelector('.home .deck.'+s).innerText.replace(/\n/g,' '),s);
const grid=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('[data-lane]')].map(r=>[r.querySelector('b').textContent,r.querySelector('small').textContent,[...r.querySelectorAll('[data-note]')].map(n=>n.style.left)])));
const sides=()=>p.evaluate(()=>[...document.querySelectorAll('.part')].map(b=>b.dataset.part+':'+b.dataset.side).join(' '));
const fade=v=>p.locator('.fader input').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
const style=async(g,s)=>{await p.click(`dialog[open]:not(.home) [data-genre="${g}"]`);if(s)await p.click(`dialog[open] [data-style="${s}"]`);await p.click('dialog[open]:not(.home) .close')};

const L='dialog.library[open] ',rows=()=>p.evaluate(()=>[...document.querySelectorAll('.library .deck')].map(d=>d.querySelector('input').value)),stat=()=>p.textContent('#status'),pressed=()=>p.getAttribute('#save','aria-pressed'),listBtn=()=>p.textContent('.home .list');


const kits=()=>p.evaluate(()=>{const d=JSON.parse(localStorage['pattern-cloner:desk']),w=d[d.slot];return [...new Set(w.lanes.map(l=>l.kit))].sort().join()}),W=()=>p.evaluate(()=>{const d=JSON.parse(localStorage['pattern-cloner:desk']),w=d[d.slot];return {name:w.name,bpm:w.bpm,bars:w.bars,slot:d.slot,blend:!!w.blend,locked:w.locked,notes:w.lanes.reduce((n,l)=>n+l.notes.length,0),kick:JSON.stringify(w.lanes.filter(l=>l.drum==='kick'))}});

const said=()=>p.textContent('.library .tip span'),up=(name,text)=>p.setInputFiles('.library input[type=file]',{name,mimeType:'application/json',buffer:Buffer.from(text)}),undo=()=>p.locator('.library .undo:visible').count();
const M='dialog[open]:has(.song) ',lens=()=>p.evaluate(()=>[...document.querySelectorAll('.song li')].map(l=>l.querySelector('b').textContent+':'+l.querySelector('.what span').textContent+':'+l.querySelector('.long span').textContent)),tot=()=>p.textContent('.total'),st=()=>p.textContent(M+'.status'),btn=()=>p.textContent(M+'.share');
await p.goto(url);await p.click('[data-open=a]');await style(0,'trap');await p.click('#generate');await p.click('#save');await p.click('#home');await p.click('[data-open=b]');await style(5,'ambient');await p.click('#home');await p.click(H+'.do');await w(100);
await p.click('#export');await p.locator('.mp3').scrollIntoViewIfNeeded();await shot('16a');await p.click('.mp3');await w(50);
ok('starts with the grid',(await lens()).length===1&&/64 bars/.test((await lens())[0]),(await lens()).join()+' '+await tot());ok('choices',await p.locator('.add button').count()===4);
await p.click('.add [data-add=a]');await p.click('.add [data-add=b]');await p.click('.add [data-add=mix]');ok('4 parts of 16',(await lens()).every(x=>/16 bars/.test(x))&&(await lens()).map(x=>x[0]).join('')==='ABCD',(await lens()).join(' | '));
await p.locator('.song li').nth(1).locator('[data-by="1"]').click();ok('longer',/24 bars/.test((await lens())[1]),await tot());
await p.locator('.song li').nth(3).locator('.up').click();await p.evaluate(()=>document.querySelector('dialog[open]:has(.song) .sheet-body').scrollTop=0);await shot('16b');
ok('other tempo is said',/Made at another tempo/.test(await p.textContent(M+'.remarks')),await p.textContent(M+'.remarks'));
const t0=Date.now();await p.click(M+'.share');ok('busy',await p.isDisabled(M+'.share'),await btn());await p.waitForFunction(()=>/Share MP3/.test(document.querySelector('dialog[open] .share:not(:disabled)')?.textContent??''),null,{timeout:40000});ok('made',true,(Date.now()-t0)+' ms '+await btn()+' '+await st());await shot('16c');
await p.evaluate(()=>{navigator.share=async d=>{window.active=navigator.userActivation.isActive;const f=d.files[0],b=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));window.sh={name:f.name,type:f.type,b:btoa(s)}}});
await p.click(M+'.share');await w(400);const sh=await p.evaluate(()=>window.sh);fs.writeFileSync(S+'/song.mp3',Buffer.from(sh.b,'base64'));fs.writeFileSync(S+'/song.name',sh.name);ok('shared',sh.type==='audio/mpeg'&&await p.evaluate(()=>window.active),sh.name);
const dec=await p.evaluate(async()=>{const b=Uint8Array.from(atob(window.sh.b),c=>c.charCodeAt(0)).buffer,a=await new OfflineAudioContext(1,1,48000).decodeAudioData(b),x=a.getChannelData(0);let m=0;for(const v of x)m=Math.max(m,Math.abs(v));return {n:x.length,ch:a.numberOfChannels,peak:m}});
const bpm=Number(/_([\d.]+)bpm/.exec(sh.name)[1]);ok('Chromium: exact length',dec.n===Math.round(72*240*48000/bpm),JSON.stringify(dec));
ok('listen here',await p.evaluate(async()=>{const a=document.querySelector('.heard');await a.play();await new Promise(r=>setTimeout(r,300));const t=a.currentTime;a.pause();return t>0.05&&a.duration>60}));
await p.locator('.song li').nth(0).locator('.remove').click();ok('a change needs a new file',await btn()==='Make MP3'&&await p.isHidden('.heard'));
for(let i=0;i<8;i++)await p.locator('.song li').nth(0).locator('[data-by="1"]').click().catch(()=>{});
for(let i=0;i<5;i++){const b=p.locator('.song li').nth(0).locator('[data-by="1"]');if(await b.isEnabled())await b.click()}ok('limit',await p.isDisabled(M+'.share')&&/limit is 128/.test(await st()),await st());
await p.click(M+'.close');await p.click('.mp3');ok('remembered',(await lens()).length===3);
await c.setOffline(true);for(let i=0;i<4;i++)await p.locator('.song li').nth(0).locator('[data-by="-1"]').click();await p.click(M+'.share');await p.waitForFunction(()=>/Share MP3/.test(document.querySelector('dialog[open] .share:not(:disabled)')?.textContent??''),null,{timeout:40000}).then(()=>ok('again without network',true)).catch(()=>ok('again without network',false));
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
