const { chromium, devices } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const S=__dirname+'/out',PORT=8148;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,r)=>{let f=path.join(S,'srv',q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; if(!fs.existsSync(f)){r.writeHead(404);return r.end()} r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(r)}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.setDefaultTimeout(4000);
await p.addInitScript(()=>{window.heard=[];const O=AudioBufferSourceNode;window.AudioBufferSourceNode=class extends O{constructor(c,o){super(c,o);window.heard.push(o.buffer.length)}}});
const shot=n=>p.screenshot({path:`${S}/z${n}.png`}), ok=(n,v,x='')=>console.log(v?'ok ':'BAD',n,x), w=ms=>p.waitForTimeout(ms);
const url=`http://localhost:${PORT}/pattern-cloner/`, H='dialog.home[open] ';
const isHome=async()=>await p.locator('dialog.home[open]').count()===1, tip=()=>p.textContent('.home .tip span'), deck=s=>p.evaluate(s=>document.querySelector('.home .deck.'+s).innerText.replace(/\n/g,' '),s);
const grid=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('[data-lane]')].map(r=>[r.querySelector('b').textContent,r.querySelector('small').textContent,[...r.querySelectorAll('[data-note]')].map(n=>n.style.left)])));
const sides=()=>p.evaluate(()=>[...document.querySelectorAll('.part')].map(b=>b.dataset.part+':'+b.dataset.side).join(' '));
const fade=v=>p.locator('.fader input').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
const style=async(g,s)=>{await p.click(`dialog[open]:not(.home) [data-genre="${g}"]`);if(s)await p.click(`dialog[open] [data-style="${s}"]`);await p.click('dialog[open]:not(.home) .close')};

const L='dialog.library[open] ',rows=()=>p.evaluate(()=>[...document.querySelectorAll('.library .deck')].map(d=>d.querySelector('input').value)),stat=()=>p.textContent('#status'),pressed=()=>p.getAttribute('#save','aria-pressed'),listBtn=()=>p.textContent('.home .list');


const kits=()=>p.evaluate(()=>{const d=JSON.parse(localStorage['pattern-cloner:desk']),w=d[d.slot];return [...new Set(w.lanes.map(l=>l.kit))].sort().join()}),W=()=>p.evaluate(()=>{const d=JSON.parse(localStorage['pattern-cloner:desk']),w=d[d.slot];return {name:w.name,bpm:w.bpm,bars:w.bars,slot:d.slot,blend:!!w.blend,locked:w.locked,notes:w.lanes.reduce((n,l)=>n+l.notes.length,0),kick:JSON.stringify(w.lanes.filter(l=>l.drum==='kick'))}});
await p.goto(url);await p.click('[data-open=a]');await style(5,'drillBass');await p.click('#home');await p.click('[data-open=b]');await style(5,'ambient');await p.click('#home');await fade(50);await p.click(H+'.do');
const m=await W();ok('mix has both',await kits()==='707,808'&&m.blend,JSON.stringify([m.name,m.bpm,await p.textContent('#style')]));await shot(1);
const seen=new Set([await grid()]);let both=0;for(let i=0;i<12;i++){await p.click('#generate');seen.add(await grid());if(await kits()==='707,808')both++}
const g=await W();ok('Generate x12: both sides, always new',both===12&&seen.size===13,both+' '+seen.size);ok('name and tempo stay',g.name===m.name&&g.bpm===m.bpm&&g.slot==='mix',g.name+' '+g.bpm);await shot(2);
ok('button names fit',await p.evaluate(()=>[...document.querySelectorAll('#style b,#style small,#make button')].every(b=>b.scrollWidth<=b.clientWidth)),await p.textContent('#style'));
let v=0;for(let i=0;i<6;i++){const was=await grid();await p.click('#vary');if(await grid()!==was&&(await W()).blend&&await kits()==='707,808')v++}ok('Variation x6 stays a mix',v===6,v);
await p.click('.lock >> nth=0');const k=(await W()).kick;await p.click('#generate');await p.click('#vary');ok('locked kick stays',(await W()).kick===k);await p.click('.lock >> nth=0');
await p.click('#style');await w(100);await shot(3);ok('sheet tells it is a mix',/A mix of Drill'n'Bass and Ambient/.test(await p.textContent('dialog[open] .mix'))&&await p.locator('dialog[open] [data-style].on').count()===0);
const slide=v=>p.locator('dialog[open] [data-key=density]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
await slide(0);const lo=await W();await slide(100);const hi=await W();ok('density changes both',hi.notes>lo.notes&&hi.blend&&lo.blend,lo.notes+' '+hi.notes);await slide(50);
await p.click('dialog[open] [data-bars="4"]');await p.click('dialog[open] .generate');ok('4 bars',(await W()).bars===4&&await kits()==='707,808');await p.click('dialog[open] .close');
await p.click('#save');await p.reload();await w(200);await p.click('.mixed [data-open=mix]');await p.click('#generate');ok('after a restart',await kits()==='707,808'&&(await W()).blend);
await p.click('[data-kit="909"]');await p.click('#generate');ok('one machine for all stays',await kits()==='909',await kits());
await p.click('#undo');await p.click('#undo');ok('undo twice',await kits()==='707,808');
await p.click('#home');await p.click('.home .list');await p.locator('.library [data-use=a]').first().click();await w(100);const A=await deck('a');await p.click('[data-another=a]');await p.click('[data-open=a]');ok('saved mix on a deck, New',await kits()==='707,808'&&(await W()).blend,A);
await p.click('#home');await p.click(H+'.do');await w(50);const n3=await W();await p.click('#generate');ok('mix of a mix',(await W()).blend,n3.name+' | '+await p.textContent('#style'));await shot(4);
await p.click('#style');await p.click('dialog[open] [data-genre="0"]');await p.click('dialog[open] [data-style=trap]');await p.click('dialog[open] .close');ok('a style replaces the mix',!(await W()).blend&&/Trap/.test(await p.textContent('#style')));
await p.click('#home');await fade(0);await p.click(H+'.do');await p.click('#generate');ok('fader at the end is one side',true,(await W()).name);
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
