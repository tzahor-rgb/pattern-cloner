const { chromium, devices } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const S=__dirname+'/out',PORT=8149;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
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
await p.goto(url);await p.click('.home .list');await w(50);await shot(1);ok('empty: restore only',await p.isDisabled('.library .backup'),await said());await p.click('.library .close');
await p.click('[data-open=a]');await style(0,'trap');await p.click('#save');for(let i=0;i<5;i++){await p.click('#generate');await p.click('#save')}
await p.click('#home');await p.click('[data-open=b]');await style(5,'ambient');await p.click('#home');await p.click(H+'.do');await p.click('#save');await p.click('#home');await p.click('.home .list');
ok('7, none backed up',/7 saved, none in a backup/.test(await said()),await said());await shot(2);
await p.evaluate(()=>{window.cancel=true});await p.click('.library .backup');await w(50);ok('cancel is no backup',/none in a backup/.test(await said()));await p.evaluate(()=>{window.cancel=false});
await p.click('.library .backup');await w(50);const f=await p.evaluate(()=>({...window.shared,active:window.active}));ok('shared in the tap',f.active&&/_7_patterns\.json$/.test(f.name),f.name+' '+f.text.length+' '+await said());
await p.locator('.library .remove').first().click();ok('removed, undo offered',await undo()===1);await up(f.name,f.text);await w(80);ok('one comes back',/^1 pattern added\. 6 were/.test(await said())&&(await rows()).length===7,await said());
await p.click('.library .undo');ok('undo of restore',(await rows()).length===6);
await p.evaluate(()=>localStorage.clear());await p.reload();await p.click('.home .list');ok('new phone is empty',(await rows()).length===0);await up(f.name,f.text);await w(80);ok('all 7 are back',(await rows()).length===7,(await said())+' '+(await rows()).join());await shot(3);
await up(f.name,f.text);await w(80);ok('again: nothing new',/Nothing new/.test(await said())&&await undo()===0,await said());
await up('x.json','hello');await w(80);ok('foreign file',/Not restored/.test(await said())&&(await rows()).length===7,await said());
const n=(await rows()).findIndex(x=>/ x /.test(x));await p.locator('.library .hear').nth(n).click();await w(300);ok('restored one sounds',await p.locator('.library .hear.on').count()===1);await p.locator('.library [data-use=a]').nth(n).click();await p.click('[data-open=a]');await p.click('#generate');ok('restored mix still makes mixes',await p.evaluate(()=>!!JSON.parse(localStorage['pattern-cloner:desk']).a.blend),await p.textContent('#style'));
await p.click('#menu');await p.setInputFiles('dialog[open] input[type=file]',{name:f.name,mimeType:'application/json',buffer:Buffer.from(f.text)});await w(80);ok('wrong door says where to go',/Restore in the Saved list/.test(await p.textContent('dialog[open]')));
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
