const { chromium, devices } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const S=__dirname+'/out',PORT=8141;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,r)=>{let f=path.join(S,'srv',q.url.split('?')[0]); if(f.endsWith('/'))f+='index.html'; if(!fs.existsSync(f)){r.writeHead(404);return r.end()} r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(r)}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.setDefaultTimeout(4000);
await p.addInitScript(()=>{window.heard=[];const O=AudioBufferSourceNode;window.AudioBufferSourceNode=class extends O{constructor(c,o){super(c,o);window.heard.push(o.buffer.length)}}});
const shot=n=>p.screenshot({path:`${S}/n${n}.png`}), ok=(n,v,x='')=>console.log(v?'ok ':'BAD',n,x), w=ms=>p.waitForTimeout(ms);
const url=`http://localhost:${PORT}/pattern-cloner/`, H='dialog.home[open] ';
const isHome=async()=>await p.locator('dialog.home[open]').count()===1, tip=()=>p.textContent('.home .tip span'), deck=s=>p.evaluate(s=>document.querySelector('.deck.'+s).innerText.replace(/\n/g,' '),s);
const grid=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('[data-lane]')].map(r=>[r.querySelector('b').textContent,r.querySelector('small').textContent,[...r.querySelectorAll('[data-note]')].map(n=>n.style.left)])));
const sides=()=>p.evaluate(()=>[...document.querySelectorAll('.part')].map(b=>b.dataset.part+':'+b.dataset.side).join(' '));
const fade=v=>p.locator('.fader input').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
const style=async(g,s)=>{await p.click(`dialog[open]:not(.home) [data-genre="${g}"]`);if(s)await p.click(`dialog[open] [data-style="${s}"]`);await p.click('dialog[open]:not(.home) .close')};
await p.goto(url);ok('opens on home, both empty',await isHome()&&/Empty/.test(await deck('a'))&&/Empty/.test(await deck('b')),await tip());ok('nothing to play or mash',await p.isDisabled(H+'.play')&&await p.isDisabled(H+'.do')&&await p.isDisabled('.fader input'));await shot(1);
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await w(150);ok('escape keeps home',await isHome());
await p.click('[data-open=a]');await w(100);ok('style sheet opens for an empty deck',await p.locator('dialog[open]').count()===1&&!await isHome());await style(0,'trap');ok('grid says A',await p.textContent('#menu i')==='A',await p.textContent('#menu span'));const A=await grid();await shot(2);
await p.click('#home');await w(100);ok('B is next',/B is empty/.test(await tip())&&/Trap/.test(await deck('a')),await tip());await shot(3);
await p.click(H+'.play');await w(500);ok('one deck plays',await p.evaluate(()=>heard.length>0));await p.click(H+'.play');
await p.reload();await w(300);ok('reopens on home with A',await isHome()&&/Trap/.test(await deck('a'))&&/Empty/.test(await deck('b')));
await p.click('[data-open=b]');await w(100);await p.click('dialog[open] [data-genre="3"]');await shot(4);await p.click('dialog[open] [data-style=deep140]');ok('dubstep',await p.textContent('#style b')==='Deep 140'&&await p.textContent('#style small')==='Dubstep');
for(const [k,bpm] of [['brostep','145'],['riddim','145'],['deep140','140']]){await p.click(`dialog[open] [data-style=${k}]`);ok(k,await p.inputValue('#tools input')===bpm&&JSON.parse(await grid()).length>=3)}
await p.click('dialog[open] .close');const B=await grid();await p.click('#home');await w(100);ok('both ready',/Both are ready/.test(await tip())&&await p.isEnabled(H+'.do'),await tip());await shot(5);
await p.click(H+'.play');await fade(0);ok('all A',!/:b|both/.test(await sides()));await fade(100);ok('all B',!/:a|both/.test(await sides()));await fade(50);
const s0=await sides(),kk=async()=>{await p.click('[data-part=kick]');return (await sides()).split(' ')[0]},k1=await kk(),k2=await kk(),k3=await kk();ok('pin, other side, free',k1!==k2&&k3===s0.split(' ')[0]&&await sides()===s0,[k1,k2,k3].join());
let diff=0;for(let i=0;i<6;i++){const o=await sides();await p.click('.shuffle');if(await sides()!==o)diff++}ok('shuffle',diff>1,String(diff));
await p.evaluate(()=>{heard.length=0});await fade(30);await w(700);ok('playing while fading',await p.evaluate(()=>heard.length>3)&&await p.evaluate(()=>[...document.querySelectorAll('.mini u')].every(u=>!u.hidden)));await fade(50);
await p.click('[data-another=a]');ok('new on A with undo',/New pattern on A/.test(await tip()));await p.click('.home .tip .undo');await p.click('[data-open=a]');ok('undo gave A back',await grid()===A);ok('still playing in grid',await p.textContent('#play')==='Stop');await p.click('#play');
await p.click('#home');await p.click('[data-clear=b]');ok('B cleared',/Empty/.test(await deck('b')),await tip());await shot(6);await p.click('.home .tip .undo');ok('B back',/Deep 140/.test(await deck('b')));
const mix=await sides();await p.click(H+'.do');await w(150);ok('mash opens the mix',await p.textContent('#menu i')==='Mix'&&/ x /.test(await p.textContent('#menu span')),await p.textContent('#menu span'));const M=await grid();await shot(7);
await p.click('#home');await w(100);ok('mix on home, fader as it was',/Mix/.test(await deck('mixed'))&&await sides()===mix,await deck('mixed'));await shot(8);
await fade(20);await p.click(H+'.do');await w(100);ok('second mash',await grid()!==M);await p.click('#undo');ok('undo gives first mash',await grid()===M);
await p.click('#home');await p.click('[data-open=b]');ok('B untouched',await grid()===B);await p.click('#home');
await p.click('[data-copy=a]');ok('mix used as A',/ x /.test(await deck('a')),await tip());await p.reload();await w(300);ok('all kept after restart',/ x /.test(await deck('a'))&&/Deep 140/.test(await deck('b'))&&/ x /.test(await deck('mixed')));
await p.click('[data-open=mix]');await p.click('#export');await w(700);console.log((await p.locator('dialog[open] .files button').allTextContents()).join(' '));await p.click('dialog[open] .close');
await p.click('#home');await p.setViewportSize({width:750,height:342});await w(150);await shot(9);await p.setViewportSize({width:375,height:553});await w(150);await shot(10);
// what users of 0.6 have on the device
const note=[{start:0,length:100,velocity:100}],W=n=>({name:n,bpm:120,bars:1,lanes:[{name:'Kick',drum:'kick',note:36,kit:'909',notes:note}]}),file=n=>JSON.stringify({format:'pattern-cloner',version:1,timeSignature:[4,4],ticksPerBeat:960,...W(n)});
for(const [n,pat,old,want] of [['only a pattern','P',null,['P','Empty','']],['A held, B in grid','Q',{a:W('P'),seek:'b',x:.5,pins:{},seed:0},['P','Q','']],['A held, same in grid','P',{a:W('P'),seek:'b',x:.5,pins:{},seed:0},['P','Empty','']],['mashed','M',{a:W('P'),b:W('Q'),seek:'b',x:.3,pins:{},seed:0,result:'x'},['P','Q','M']]]){
 await p.evaluate(([f,o])=>{localStorage.clear();localStorage['pattern-cloner:pattern']=f;if(o)localStorage['pattern-cloner:mash']=JSON.stringify(o)},[file(pat),old]);await p.reload();await w(200);
 const got=await p.evaluate(()=>[...document.querySelectorAll('.home .deck')].map(d=>d.hidden?'':d.querySelector('b').textContent));ok('from 0.6: '+n,JSON.stringify(got)===JSON.stringify(want),got.join())}
await p.evaluate(()=>{localStorage['pattern-cloner:desk']='{"a":5,"x":"z"}'});await p.reload();await w(200);ok('damaged data starts empty',await isHome()&&/Empty/.test(await deck('a')));
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
