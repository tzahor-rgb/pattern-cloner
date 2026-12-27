(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var k={kick:{name:`Kick`,note:36},rim:{name:`Rim`,note:37},snare:{name:`Snare`,note:38},clap:{name:`Clap`,note:39},lowTom:{name:`Low Tom`,note:41},closedHat:{name:`Closed Hat`,note:42},pedalHat:{name:`Pedal Hat`,note:44},openHat:{name:`Open Hat`,note:46},midTom:{name:`Mid Tom`,note:47},crash:{name:`Crash`,note:49},highTom:{name:`High Tom`,note:50},ride:{name:`Ride`,note:51},tambourine:{name:`Tambourine`,note:54},cowbell:{name:`Cowbell`,note:56},highConga:{name:`High Conga`,note:63},lowConga:{name:`Low Conga`,note:64},maracas:{name:`Maracas`,note:70},claves:{name:`Claves`,note:75}},ri=[`707`,`808`,`909`],M=3840,R=(e,t,n=k[e].name)=>({name:n,drum:e,note:k[e].note,notes:t}),i=(e,t,n)=>Number.isInteger(e)&&e>=t&&e<=n;function a(e){let t=[];if(Number.isFinite(e.bpm)&&e.bpm>=20&&e.bpm<=300||t.push(`BPM must be from 20 to 300`),!i(e.bars,1,64))return[...t,`the number of bars must be a whole number from 1 to 64`];let n=e.bars*M;return e.lanes.forEach((e,r)=>{let a=`lane ${r+1} (${e.name})`;i(e.note,0,127)||t.push(`${a}: the MIDI note must be from 0 to 127`),e.notes.forEach((e,r)=>{i(e.start,0,n-1)||t.push(`${a}, note ${r+1}: starts outside the pattern`),i(e.length,1,2**53-1)||t.push(`${a}, note ${r+1}: has no length`),i(e.velocity,1,127)||t.push(`${a}, note ${r+1}: velocity must be from 1 to 127`)})}),t}var o=[4,8,16,32];function s(e,t){let n=a(e);if(n.length)throw Error(n[0]);let r=t.fill??e.bars,i=r*M,o=e.bars*M,s=[];r<e.bars?s.push(`Only the first ${r} of ${e.bars} bars fit.`):r%e.bars&&s.push(`${e.bars} bars do not divide into ${r}, so the last repeat is cut short.`);let c=(e,t)=>{let n=[];for(let r=0;r<i;r+=o)for(let a of e){let e=r+a.start;e<i&&n.push({pitch:t,start:e,length:Math.min(a.length,i-e),velocity:a.velocity})}return n},l=e.lanes.filter(e=>e.notes.length),u=(t.split?l.map(e=>({name:e.name,notes:c(e.notes,t.separateNote===`c3`?60:e.note)})):[{name:e.name,notes:l.flatMap(e=>c(e.notes,e.note))}]).map(e=>{let{notes:t,dropped:n}=function(e){let t=[],n=new Map,r=0;for(let i of[...e].sort((e,t)=>e.start-t.start||e.pitch-t.pitch)){let e=n.get(i.pitch);if(e?.start===i.start){r++,e.velocity=Math.max(e.velocity,i.velocity),e.length=Math.max(e.length,i.length);continue}e&&(e.length=Math.min(e.length,i.start-e.start));let a={...i};t.push(a),n.set(i.pitch,a)}return{notes:t,dropped:r}}(e.notes);return n&&s.push(`${e.name}: ${n} ${n===1?`note was`:`notes were`} joined with another on the same MIDI note at the same time.`),{name:e.name,notes:t,length:i}}),d=e.lanes.filter(e=>!e.notes.length).map(e=>e.name);return t.split&&d.length&&s.push(`Left out, no notes: ${d.join(`, `)}.`),{bars:r,parts:u,remarks:s}}var c=e=>e.normalize(`NFC`).replace(/[\u0000-\u001f\\/:*?"<>|]/g,` `).replace(/\s+/g,` `).trim().replace(/^\.+|\.+$/g,``).slice(0,80)||`Pattern`,l=(e,t)=>`${c(e).replace(/ /g,`_`)}_${Math.round(t*100)/100}bpm`,u=e=>{let t=[e&127];for(;e>>>=7;)t.unshift(e&127|128);return t},d=e=>new TextEncoder().encode(e),f=`pattern-cloner`,p=`pattern-cloner-backup`,m=e=>JSON.stringify({format:f,version:1,name:e.name,bpm:e.bpm,timeSignature:[4,4],bars:e.bars,ticksPerBeat:960,lanes:e.lanes.map(e=>({name:e.name,drum:e.drum,note:e.note,...e.kit&&{kit:e.kit},notes:e.notes.map(({start:e,length:t,velocity:n,velocityEstimated:r,uncertain:i})=>({start:e,length:t,velocity:n,...r&&{velocityEstimated:r},...i&&{uncertain:i}}))}))},null,1);function h(e){let t;try{t=JSON.parse(e)}catch{throw Error(`this is not a pattern file`)}if(t?.format===`pattern-cloner-backup`)throw Error(`this is a backup of many patterns. Open it with Restore in the Saved list`);if(t?.format!==`pattern-cloner`)throw Error(`this is not a pattern file`);if(t.version!==1)throw Error(`this pattern file has version ${t.version}, but only version 1 can be read`);if(t.timeSignature?.[0]!==4||t.timeSignature?.[1]!==4)throw Error(`only 4/4 is supported`);if(t.ticksPerBeat!==960)throw Error(`ticksPerBeat must be 960`);if(!Array.isArray(t.lanes)||t.lanes.some(e=>!Array.isArray(e?.notes)))throw Error(`the pattern file is damaged`);let n={name:String(t.name??`Pattern`),bpm:t.bpm,bars:t.bars,lanes:t.lanes.map(e=>({name:String(e.name??``),drum:Object.hasOwn(k,e.drum??``)?e.drum:null,note:e.note,...ri.includes(e.kit)&&{kit:e.kit},notes:e.notes.map(e=>({start:e?.start,length:e?.length,velocity:e?.velocity,...e?.velocityEstimated&&{velocityEstimated:!0},...e?.uncertain&&{uncertain:String(e.uncertain)}}))}))},r=a(n);if(r.length)throw Error(r[0]);return n}var g=(e,t,n)=>!e.some(e=>e!==n&&e.start===t);function _(e,t,n,r=1/0){let i=Math.floor(t/n)*n,a=null;for(let o of e){let e=Math.round(o.start/n)*n;((e>=r?r-n:e)===i||t>=o.start&&t<o.start+o.length)&&(!a||Math.abs(o.start-t)<Math.abs(a.start-t))&&(a=o)}return a}function ee(e,t,n=1){let r=e.bars*M,i={moved:0,joined:0,wrapped:0};for(let a of e.lanes){let e=new Map;for(let o of a.notes){let a=Math.round(o.start+(Math.round(o.start/t)*t-o.start)*n);a>=r&&(a-=r,i.wrapped++),a!==o.start&&i.moved++,o.start=a;let s=e.get(a);s?(i.joined++,o.velocity>s.velocity&&e.set(a,o)):e.set(a,o)}a.notes=[...e.values()].sort((e,t)=>e.start-t.start)}return i}function te(e,t){let n=0;if(t>e.bars){let n=function(e){let t=[],n=Math.max(-1,...e.lanes.flatMap(e=>e.notes.map(e=>e.start)));for(let r=0;r<=Math.floor(n/M);r++)t.push(JSON.stringify(e.lanes.map(e=>e.notes.filter(e=>Math.floor(e.start/M)===r).map(e=>[e.start%M,e.length,e.velocity]).sort((e,t)=>e[0]-t[0]))));let r=1;for(;r<t.length&&t.some((e,n)=>n>=r&&e!==t[n-r]);)r++;return t.length?r:0}(e)*M,r=t*M,i=(Math.floor(Math.max(-1,...e.lanes.flatMap(e=>e.notes.map(e=>e.start)))/M)+1)*M;if(n)for(let t of e.lanes){let e=t.notes.filter(e=>e.start<n);for(let a=n;a<r;a+=n)for(let n of e)n.start+a>=i&&n.start+a<r&&t.notes.push({...n,start:n.start+a})}}e.bars=t;for(let r of e.lanes){let e=r.notes.filter(e=>e.start<t*M);n+=r.notes.length-e.length,r.notes=e}return n}var v=240,y=(e,t,n=0,r=v/2)=>({start:e*v+n,length:r,velocity:t});function ne(e,t,n=12,r=240){let i=e=>e.drum??e.name;return[...new Set([...e.lanes,...t.lanes].map(i))].map(a=>{let o=e=>e.lanes.filter(e=>i(e)===a).flatMap(e=>e.notes.map(e=>e.start)).sort((e,t)=>e-t),s=o(e),c=o(t),l={name:[...e.lanes,...t.lanes].find(e=>i(e)===a).name,right:0,missed:[],extra:[],moved:[]},u=(e,t)=>{for(let n=0;n<s.length;){let r=-1;c.forEach((t,i)=>{Math.abs(t-s[n])<=e&&(r<0||Math.abs(t-s[n])<Math.abs(c[r]-s[n]))&&(r=i)}),r<0?n++:(t(c[r],s[n]),s.splice(n,1),c.splice(r,1))}};return u(n,()=>{l.right++}),u(r,(e,t)=>l.moved.push({from:e,to:t})),l.missed=s,l.extra=c,l})}function b(e,t){let n=e|0;for(let e=0;e<t.length;e++)n=Math.imul(n^t.charCodeAt(e),0x5bd1e995)^n>>>13;return n=Math.imul(n^n>>>16,0x85ebca6b),(((n=Math.imul(n^n>>>13,0xc2b2ae35))^n>>>16)>>>0)/4294967296}var re=class{lanes=new Map;taste;seed;constructor(e,t){this.taste=e,this.seed=t}r(e){return b(this.seed,e)}yes(e,t){return this.r(e)<t}one(e,t){return t[Math.floor(this.r(e)*t.length)]}rhythm(e,t,n){let r=t.map(e=>Math.exp(-1.6*Math.abs(e.length-n))),i=this.r(e)*r.reduce((e,t)=>e+t,0);return t[Math.max(0,r.findIndex(e=>(i-=e)<0))]}hit(e,t,n,r=.5){if(t<0||t>=this.taste.bars*16)return;let i=this.lanes.get(e)??[];this.lanes.set(e,[...i.filter(e=>Math.abs(e.step-t)>.08),{step:t,velocity:n,length:r}])}roll(e,t,n,r,i,a,o=1){this.clear([e],t,t+n);for(let s=0;s<r;s++){let c=e=>1-(1-e/r)**o;this.hit(e,t+n*(o===1?s/r:c(s)),i+(a-i)*s/Math.max(1,r-1),Math.max(.1,n*(o===1?1/r:c(s+1)-c(s))*.8))}}clear(e,t,n){for(let r of e){let e=this.lanes.get(r);e&&this.lanes.set(r,e.filter(e=>e.step<t-.01||e.step>=n-.01))}}has(e,t){return!!this.lanes.get(e)?.some(e=>Math.abs(e.step-t)<.08)}bars(e){let{bars:t}=this.taste;for(let n=0;n<t;n++)e({bar:n,at:n*16,pair:n%2,turn:t>1&&(n%4==3||n===t-1)})}},x={kick:{name:`Kick`,drums:[`kick`],weight:4},snare:{name:`Snare`,drums:[`snare`,`clap`],weight:5},hat:{name:`Hats`,drums:[`closedHat`,`pedalHat`],weight:3},openHat:{name:`Open hat`,drums:[`openHat`],weight:2},toms:{name:`Toms`,drums:[`lowTom`,`midTom`,`highTom`],weight:1},short:{name:`Short`,drums:[`rim`,`cowbell`,`claves`,`tambourine`,`maracas`,`highConga`,`lowConga`],weight:0},cymbals:{name:`Cymbals`,drums:[`crash`,`ride`],weight:.5}},ie=Object.keys(x),S=e=>ie.find(t=>x[t].drums.includes(e.drum))??`short`,ae=.015,oe=e=>new Set(e.lanes.filter(e=>e.notes.length).map(S));function se(e,t,{pins:n,seed:r}){let i=oe(e),a=oe(t),o=e=>x[e].weight+(r?b(r,`w${e}`)*3:0),s=(e,t)=>o(e)-o(t),c=(e,t)=>r?b(r,e)-b(r,t):s(e,t),l=ie.filter(e=>!n[e]),u=l.filter(e=>i.has(e)&&!a.has(e)),d=l.filter(e=>a.has(e)&&!i.has(e)),f=l.filter(e=>i.has(e)&&a.has(e)).sort(c),p=(e,t)=>ie.filter(r=>n[r]===e&&t.has(r)).length,m=(p(`b`,a)+d.length-p(`a`,i)-u.length+f.length)/2,h=Math.min(f.length,Math.max(0,Math.floor(m))),g=m>0&&m<f.length&&m%1?f.filter(e=>e!==`snare`||f.length===1)[Math.min(f.length-h-1,f.filter(e=>e!==`snare`).length-1)]??f[0]:null,_=f.filter(e=>e!==g),ee=_.slice(0,_.length-h),te=_.slice(_.length-h),v=Math.min(u.length,Math.max(0,-2*m)),y=Math.min(d.length,Math.max(0,2*(m-f.length)));u.sort(c),d.sort(c);let ne=[...ee,...d.slice(y),...u.slice(0,v)].sort(s),re=[...te,...u.slice(v),...d.slice(0,y)].sort((e,t)=>s(t,e)),S={};return ne.forEach((e,t)=>{S[e]=.5*(t+1)/(ne.length+1)}),re.forEach((e,t)=>{S[e]=.5+.5*(t+1)/(re.length+1)}),g&&(S[g]=.5),{at:S,shared:g,parts:ie.filter(e=>i.has(e)||a.has(e))}}var C=480;function ce(e){let t=[],n=new Set;for(let r of e.lanes){let e=r.notes.map(e=>e.start).sort((e,t)=>e-t);e.forEach((r,i)=>{let a=r%C,o=Math.floor(r%M/C),s=r-(e[i-1]??-1e6);o%2==0||a<216||a>354||s<200||(t.push(a),n.add(o))})}return n.size<2||t.length<3?null:(t.sort((e,t)=>e-t),t[t.length>>1]/C*100)}function le(e,t,n){if(Math.abs(t-n)<.01)return e;let r=Math.floor(e/C)*C,i=e-r,a=t/100*C,o=n/100*C;return Math.round(r+(i<a?i*o/a:o+(i-a)*(C-o)/(C-a)))}var ue=e=>/ x | Mash /.test(e)?e.replace(/ \d\d$/,``):e;function de(e,t,n=0){return 1+Math.max(n,...t.filter(t=>t.startsWith(`${e} `)&&/^\d\d+$/.test(t.slice(e.length+1))).map(t=>Number(t.slice(e.length+1))))}var et={hat:`openHat`,short:`snare`,toms:`kick`},tt=30;function nt(e,t,n){let{at:r,shared:i,parts:a}=se(e,t,n),o=function(e,t){let n=Math.max(e,t);for(;n%e||n%t;)n+=Math.max(e,t);return n<=16?n:Math.min(64,Math.max(e,t))}(e.bars,t.bars),s=o*M,c=Math.min(1,Math.max(0,n.x)),l={};for(let e of a)l[e]=n.pins[e]??(e===i&&Math.abs(c-.5)<ae?`both`:c<r[e]?`a`:`b`);let u={a:ce(e),b:ce(t)},d=u.a===null||u.b===null?null:u.a+(u.b-u.a)*c,f=o>1?M:M/2,p=[];for(let[n,r]of[[`a`,e],[`b`,t]])for(let e of r.lanes){let t=S(e),i=l[t];if(!e.notes.length||i!==n&&i!==`both`)continue;let a=[];for(let t=0;t<s;t+=r.bars*M)for(let r of e.notes){let e=t+r.start;e>=s||i===`both`&&Math.floor((e+24)/f)%2!=(n===`a`?0:1)||a.push({...r,start:Math.min(s-1,d===null?e:le(e,u[n],d))})}if(!a.length)continue;let o=i===`both`&&e.drum&&p.find(t=>t.side!==n&&t.lane.drum===e.drum&&t.lane.kit===e.kit);o?o.lane.notes=[...o.lane.notes,...a].sort((e,t)=>e.start-t.start):p.push({lane:{...e,notes:a},part:t,side:n})}let m=0;for(let e of p){let t=p.filter(t=>t.side!==e.side&&t.part===et[e.part]).flatMap(e=>e.lane.notes),n=e.lane.notes.filter(e=>!t.some(t=>Math.abs(t.start-e.start)<tt));m+=e.lane.notes.length-n.length,e.lane.notes=n}let h=Object.keys(k),g=e=>e.drum?h.indexOf(e.drum):99,_=new Set(Object.values(l)),ee=_.size===1?[..._][0]:null;return new Set(p.map(e=>e.side)).size>1&&p.sort((e,t)=>g(e.lane)-g(t.lane)),{pattern:{name:(ee===`a`?e.name:ee===`b`?t.name:ue(e.name)===ue(t.name)?`${ue(e.name)} Mash`:`${ue(e.name)} x ${ue(t.name)}`).slice(0,56).trim(),bpm:c===0?e.bpm:c===1?t.bpm:Math.round(e.bpm+(t.bpm-e.bpm)*c),bars:o,lanes:p.map(e=>e.lane).filter(e=>e.notes.length)},sides:l,dropped:m}}var w=4/3,T=(e,t,n=122,r=118)=>{for(let i of[0,4,8,12])e.hit(`kick`,t+i,i?r:n,1)},E={trap:{name:`Trap`,bpm:140,swing:50,human:.15,lean:{snare:.2,clap:.3},kit:`808`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.one(`back`,[`snare`,`clap`,`both`]),i=e.one(`open`,[[6],[14],[10],[2],[11]]),a=e.one(`perc`,[`rim`,`highTom`,`cowbell`]),o=e.rhythm(`kick0`,[[0],[0,3],[0,6],[0,7],[0,10],[0,3,10],[0,6,10],[0,7,10],[0,3,6],[0,10,13],[0,3,6,10],[0,6,7,10,13]],1.4+t*2.4),s=e.rhythm(`kick1`,[[0],[10],[2,10],[3,10],[6,10],[0,10],[0,7,14],[0,11,14],[2,10,13],[0,3,10,14],[0,6,10,11,14]],1.2+t*2.6);e.bars(({at:c,pair:l,turn:u,bar:d})=>{r!==`clap`&&e.hit(`snare`,c+8,118),r!==`snare`&&e.hit(`clap`,c+8,r===`both`?100:116);for(let t of l?s:o)e.hit(`kick`,c+t,t===0?122:t===10?114:102,1);for(let n=0;n<16;n++)n%2&&!e.yes(`fast${l}${n>>2}`,t*1.3-.5)||n%4==2&&e.yes(`gap${l}${n}`,.36-t*.5)||e.hit(`closedHat`,c+n,n%4==0?100:n%2==0?82:62,.4);let f=[14,6,10,12,4,2],p=.35+n*2.4;f.forEach((t,r)=>{let i=`roll${u?`t`:l}${t}`;if(!e.yes(i,p/f.length*[1.7,1.3,1.1,.8,.7,.4][r]))return;let a=e.one(`${i}n`,n>.6?[3,4,4,6,6,8]:[3,3,4,4,6]),o=e.yes(`${i}u`,.6);e.roll(`closedHat`,c+t,2,a,o?58:100,o?104:55)});for(let n of i)e.yes(`open${l}`,.35+t*.5)&&(e.clear([`closedHat`],c+n,c+n+1),e.hit(`openHat`,c+n,92,1.5));for(let t of[3,5,11,13])e.yes(`perc${l}${t}`,n*.42-.05)&&e.hit(a,c+t,74);if(u&&e.yes(`fill${d}`,.25+n*.6)){let t=r===`clap`?`clap`:`snare`,n=e.one(`fill${d}k`,[0,1,2]);n===0&&(e.hit(t,c+14,84),e.hit(t,c+15,98)),n===1&&e.roll(t,c+14,2,4,52,108),n===2&&e.hit(t,c+13,92)}d===0&&e.taste.bars>=4&&e.hit(`crash`,c,96,4)})},about:`Half time with the snare on beat 3, eighth hats with rolls and triplets.`},boomBap:{name:`Boom Bap`,bpm:92,swing:58,human:.4,lean:{snare:.25,clap:.35,closedHat:-.1},kit:`707`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`sixteen`,t*.45),i=e.yes(`layer`,.3),a=e.one(`color`,[`tambourine`,`rim`,`cowbell`,null,null]),o=e.rhythm(`kick0`,[[0,10],[0,6,10],[0,7,10],[0,2,10],[0,3,10],[0,9,10],[0,7,9,10],[0,2,7,10],[0,3,6,10,11]],1.6+t*2.2),s=e.rhythm(`kick1`,[[0,10],[2,10],[0,7],[0,10,11],[0,7,10],[2,7,10],[0,6,9,10],[0,3,10,15],[0,2,7,10,15]],1.6+t*2.3),c=e.one(`open`,[[14],[6],[15],[7],[]]);e.bars(({at:l,pair:u,turn:d,bar:f})=>{for(let t of u?s:o)e.hit(`kick`,l+t,t===0?118:t%2?94:108,1);for(let t of[4,12])e.hit(`snare`,l+t,t===4?114:118,.8),i&&e.hit(`clap`,l+t,78);for(let n=0;n<16;n++)n%2&&!r&&!e.yes(`soft${u}${n}`,t*.4-.08)||n%4==2&&e.yes(`gap${u}${n}`,.2-t*.2)||e.hit(`closedHat`,l+n,n%4==0?94:n%2==0?72:46,.4);for(let n of c)e.yes(`open${u}`,.35+t*.4)&&(e.clear([`closedHat`],l+n,l+n+1),e.hit(`openHat`,l+n,82,1));for(let t of[3,7,9,11,15])e.yes(`ghost${u}${t}`,n*.42)&&e.hit(`snare`,l+t,28+16*e.r(`gv${u}${t}`),.3);if(a)for(let t of e.one(`spots`,[[4,12],[2,6,10,14],[7],[3,11],[14]]))e.yes(`color${u}${t}`,.35+n*.5)&&e.hit(a,l+t,58);if(d&&e.yes(`fill${f}`,.2+n*.6)){let t=e.one(`fill${f}k`,[0,1,2,3]);t===0&&(e.hit(`snare`,l+14,74),e.hit(`snare`,l+15,90)),t===1&&(e.clear([`kick`],l+12,l+16),e.hit(`kick`,l+14,104,1),e.hit(`kick`,l+15,96,1)),t===2&&e.clear([`kick`,`closedHat`,`openHat`],l+13,l+16),t===3&&e.hit(`snare`,l+10,88)}f===0&&e.taste.bars>=4&&e.hit(`crash`,l,82,4)})},about:`Snare on 2 and 4, swung kicks around it, plain hats, soft ghost notes.`},drill:{name:`Drill`,bpm:142,swing:50,human:.15,lean:{snare:.2,clap:.3},kit:`808`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`layer`,.5),i=e.one(`perc`,[`rim`,`claves`,`highTom`,`cowbell`]),a=[e.rhythm(`kick0`,[[0],[0,11],[0,3],[0,6,14],[0,3,11],[0,10,13],[0,3,6,14],[0,5,11,14]],1.4+t*2),e.rhythm(`kick1`,[[2],[0,7],[2,8],[0,3,8],[2,5,10],[0,6,9],[2,6,8,15],[0,3,6,10,14]],1.5+t*2)];e.bars(({at:o,pair:s,turn:c,bar:l})=>{let u=s?12:8;e.hit(`snare`,o+u,118,.8),r&&e.hit(`clap`,o+u,104);for(let t of a[s])e.hit(`kick`,o+t,t===0?120:104,1.5);for(let t of[0,3,6,8,11,14])e.hit(`closedHat`,o+t,t%8==0?100:82,.4);for(let n of[2,5,10,13,15])e.yes(`more${s}${n}`,t*.85-.12)&&e.hit(`closedHat`,o+n,56,.4);for(let[t,r]of[14,6,11,3].entries())e.yes(`roll${s}${r}`,(.1+n*.62)*[1.2,.9,.7,.5][t])&&e.roll(`closedHat`,o+r,r===11||r===3?3:2,e.one(`roll${s}${r}n`,r===11||r===3?[4,6,9]:[3,4,6]),e.yes(`roll${s}${r}u`,.6)?58:100,86);if(e.yes(`open${s}`,.2+t*.3)){let t=e.one(`open${s}s`,[6,10,14]);e.clear([`closedHat`],o+t,o+t+1),e.hit(`openHat`,o+t,86,1.4)}for(let t of[2,5,7,10,13])e.yes(`perc${s}${t}`,.04+n*.26)&&e.hit(i,o+t,72);e.yes(`ghost${s}`,n*.7)&&e.hit(`snare`,o+(s?e.one(`ghost1`,[6,15,9]):e.one(`ghost0`,[14,14,3])),52,.4),c&&e.yes(`fill${l}`,.15+n*.5)&&(e.yes(`fill${l}k`,.5)?e.roll(`snare`,o+14,2,e.one(`fill${l}n`,[3,4]),60,104):e.clear([`kick`,`closedHat`,`openHat`],o+13,o+16)),l===0&&e.taste.bars>=4&&e.hit(`crash`,o,90,4)})},about:`Hats in threes, a snare that comes on beat 3, then late on beat 4.`},lofi:{name:`Lo-fi`,bpm:80,swing:60,human:.6,lean:{snare:.7,rim:.7,closedHat:-.1,maracas:.4},kit:`707`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.one(`back`,[`snare`,`snare`,`rim`]),i=e.yes(`shaker`,t*.6),a=e.yes(`ride`,.2),o=e.rhythm(`kick0`,[[0],[0,10],[0,7],[0,6],[0,7,10],[0,3,10],[0,9,10]],1.3+t*1.6),s=e.rhythm(`kick1`,[[0],[0,10],[2,10],[0,7],[0,11],[0,7,10],[0,2,10],[0,7,10,15]],1.3+t*1.8),c=a?`ride`:`closedHat`;e.bars(({at:a,pair:l,turn:u,bar:d})=>{for(let t of l?s:o)e.hit(`kick`,a+t,t===0?102:86,1);for(let t of[4,12])e.hit(r,a+t,96+6*e.r(`bv${l}${t}`),.8);for(let n=0;n<16;n++)(n%2?!e.yes(`soft${l}${n}`,t*.55-.12):e.yes(`gap${l}${n}`,.24-t*.24))||e.hit(c,a+n,(n%4==2?74:n%2?40:60)+10*e.r(`hv${l}${n}`),.4);if(i)for(let t=0;t<16;t+=2)e.hit(`maracas`,a+t,t%4?48:32,.4);if(e.yes(`open${l}`,.15+t*.3)){let t=e.one(`open${l}s`,[14,6,10]);e.clear([`closedHat`],a+t,a+t+1),e.hit(`openHat`,a+t,62,1)}for(let t of[7,9,11,15,3])e.yes(`ghost${l}${t}`,n*.36)&&e.hit(r,a+t,26+14*e.r(`gv${l}${t}`),.3);for(let t of[3,6,11,14])r!==`rim`&&e.yes(`rim${l}${t}`,n*.24)&&e.hit(`rim`,a+t,48);u&&e.yes(`fill${d}`,.15+n*.5)&&(e.yes(`fill${d}k`,.5)?e.clear([`kick`,c,`maracas`,`openHat`],a+13,a+16):(e.hit(r,a+14,58),e.hit(r,a+15,70)))})},about:`Slow, soft and lazy. Few kicks, late snare, uneven hats.`},deepHouse:{name:`Deep House`,bpm:122,swing:57,human:.35,lean:{clap:.6,closedHat:-.2,highConga:.4,lowConga:.4,maracas:.3},kit:`909`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`shaker`,.35+t*.4),i=e.yes(`congas`,.25+n*.55),a=[0,1].map(r=>e.rhythm(`rim${r}`,[[],[7],[3,10],[7,14],[3,6,10],[6,9,15],[3,7,10,14]],t*1.4+n*1.6)),o=[0,1].map(n=>e.rhythm(`conga${n}`,[[3],[6,11],[2,7,11],[3,6,10,13],[2,5,7,11,14],[3,6,7,10,13,15]],1.5+t*3)),s=e.one(`accents`,[[60,40,0,58],[48,62,0,50],[66,0,0,56],[52,44,0,68]]);e.bars(({at:c,pair:l,turn:u,bar:d})=>{for(let t of[0,4,8,12])e.hit(`kick`,c+t,t%8?114:120,1);let f=e.one(`ghost${l}`,[15,7,10,11]);e.yes(`ghosted${l}`,n*.75)&&e.hit(`kick`,c+f,58),e.hit(`clap`,c+4,106),e.hit(`clap`,c+12,110);for(let t of[2,6,10,14])e.hit(`openHat`,c+t,t%8==2?88:96,1);for(let n=0;n<16;n++){let i=s[n%4];i&&e.yes(`hat${l}${n}`,(n%4==3?.75:.35)+t*.6-.1)&&e.hit(`closedHat`,c+n,i,.4),r&&(n%2==0||t>.35)&&e.hit(`maracas`,c+n,[58,34,74,42][n%4],.4)}for(let t of a[l])e.hit(`rim`,c+t,t%4==3?72:62);if(i&&o[l].forEach((t,n)=>e.hit(e.yes(`skin${l}${n}`,.45)?`highConga`:`lowConga`,c+t,62+22*e.r(`touch${l}${n}`),.8)),u&&e.yes(`fill${d}`,.2+n*.65)){let t=e.one(`fill${d}k`,[0,1,2,3]);if(t===0&&e.hit(`clap`,c+15,76),t===1&&(e.clear([`kick`],c+12,c+16),e.hit(`openHat`,c+12,84,1)),t===2)for(let[t,n]of[12,13,14,15].entries())e.hit(t%2?`highConga`:`lowConga`,c+n,60+t*11,.8);t===3&&(e.hit(`snare`,c+13,48),e.hit(`snare`,c+15,66))}d%8==0&&e.taste.bars>=4&&e.hit(`crash`,c,88,4)})},about:`Kick on every beat, open hats between, soft swung percussion.`},techHouse:{name:`Tech House`,bpm:126,swing:56,human:.2,lean:{clap:.2,closedHat:-.1},kit:`909`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`snap`,.35),i=e.yes(`ride`,t*.35),a=e.one(`tom`,[`lowTom`,`midTom`]),o=[0,1].map(n=>e.rhythm(`rim${n}`,[[3],[7,10],[3,11],[1,7,11],[3,6,11],[3,7,10,14],[1,3,9,11,14]],1.2+t*2.2)),s=[0,1].map(t=>e.rhythm(`tom${t}`,[[],[14],[6],[10,13],[6,9],[5,10,15],[2,9,14],[6,7,13,15]],n*3.4)),c=e.one(`push`,[15,11,7,14]);e.bars(({at:l,pair:u,turn:d,bar:f})=>{T(e,l,120,116),u&&e.yes(`pushed`,.25+n*.6)&&e.hit(`kick`,l+c,84);for(let t of[4,12])e.hit(`clap`,l+t,108),r&&e.hit(`snare`,l+t,78);for(let t of[2,6,10,14])e.hit(`openHat`,l+t,t%8==2?92:100,.8);for(let n=0;n<16;n++)n%4!=2&&e.yes(`hat${u}${n}`,(n%4==3?.4:.15)+t*.65)&&e.hit(`closedHat`,l+n,n%4==3?78:52,.4);if(e.yes(`skip${u}`,.1+n*.6)&&e.roll(`closedHat`,l+e.one(`skip${u}s`,[7,15,3]),1,2,74,54),i)for(let t of[2,6,10,14])e.hit(`ride`,l+t,70,1);if(o[u].forEach((t,n)=>e.hit(`rim`,l+t,66+20*e.r(`rv${u}${n}`),.4)),s[u].forEach((t,n)=>e.hit(a,l+t,68+18*e.r(`tv${u}${n}`),.8)),d&&e.yes(`fill${f}`,.25+n*.6)){let t=e.one(`fill${f}k`,[0,1,2,3]);if(t===0&&e.roll(`snare`,l+12,4,4,54,96),t===1&&e.clear([`kick`],l+12,l+16),t===2&&e.clear([`kick`,`closedHat`,`openHat`,`ride`],l+14,l+16),t===3)for(let[t,n]of[11,13,14,15].entries())e.hit(t%2?`midTom`:`lowTom`,l+n,74+t*8,.8)}f%8==0&&e.taste.bars>=4&&e.hit(`crash`,l,90,4)})},about:`Tight and rolling. Skipping hats, dry rims and toms that answer each other.`},chicago:{name:`Chicago`,bpm:122,swing:54,human:.2,lean:{rim:.1},kit:`707`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.one(`back`,[`clap`,`clap`,`snare`]),i=e.one(`extra`,[`tambourine`,`cowbell`,`tambourine`,null]),a=e.yes(`straight`,.65),o=[0,1].map(n=>e.rhythm(`rim${n}`,[[3],[7],[3,9],[7,14],[3,6,11],[3,7,10],[1,3,9,14],[3,6,9,11,14]],1+t*2.6)),s=[0,1].map(t=>e.rhythm(`tom${t}`,[[],[15],[10,11],[13,15],[7,10,11],[6,7,14],[3,10,13,15]],n*3)),c=e.one(`line`,[[`highTom`,`midTom`,`lowTom`],[`lowTom`,`lowTom`,`midTom`],[`midTom`,`lowTom`,`lowTom`]]),l=e.one(`bell`,[[2,6,10,14],[0,3,6,10,12],[2,5,10,13]]);e.bars(({at:u,pair:d,turn:f,bar:p})=>{T(e,u,118,114);for(let t of[4,12])e.hit(r,u+t,106);for(let t of a?[2,6,10,14]:d?[2,6,11,14]:[2,6,10,15])e.hit(`openHat`,u+t,96,1);for(let n=0;n<16;n++)!e.has(`openHat`,u+n)&&e.yes(`hat${d}${n}`,.2+t*.75)&&e.hit(`closedHat`,u+n,n%4==0?78:58,.4);for(let t of o[d])e.hit(`rim`,u+t,t%2?78:70);if(s[d].forEach((t,n)=>e.hit(c[n%3],u+t,80,.8)),i)for(let n of i===`cowbell`?l:[0,2,4,6,8,10,12,14])e.yes(`extra${d}${n}`,.25+t*.65)&&e.hit(i,u+n,n%4?66:52);if(f&&e.yes(`fill${p}`,.3+n*.6)){let t=e.one(`fill${p}k`,[0,1,2]);if(t===0)for(let[t,n]of e.one(`fill${p}s`,[[10,13,14,15],[9,11,14,15],[12,13,14,15],[7,10,13,15]]).entries())e.hit(`snare`,u+n,72+t*10);if(t===1)for(let[t,n]of[12,13,14,15].entries())e.hit([`highTom`,`highTom`,`midTom`,`lowTom`][t],u+n,84+t*6,.8);t===2&&e.clear([`kick`],u+12,u+16)}p%8==0&&e.taste.bars>=4&&e.hit(`crash`,u,94,4)})},about:`An old drum box. Rim in the gaps, talking toms, snares that tumble.`},afroHouse:{name:`Afro House`,bpm:120,swing:53,human:.4,lean:{highConga:.3,lowConga:.3,maracas:-.1,clap:.3},kit:`808`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.one(`clave`,[`claves`,`rim`,`cowbell`]),i=e.one(`back`,[`clap`,`rim`,null]),a=e.one(`key`,[[[0,6,12],[4,8]],[[0,6,14],[4,8]],[[4,8],[0,6,12]],[[0,3,6,8,11,14],[0,3,6,8,11,14]]]),o=[0,1].map(n=>e.rhythm(`conga${n}`,[[3,6],[6,7,14],[3,6,11,14],[2,3,6,10,11],[3,6,7,11,14,15],[2,3,6,7,10,11,14,15]],2+t*4.6)),s=[0,1].map(t=>e.rhythm(`tom${t}`,[[],[6],[3,6],[11,14],[3,6,14],[6,9,11,14],[3,6,11,14]],.5+n*3));e.bars(({at:c,pair:l,turn:u,bar:d})=>{if(T(e,c,114,110),i&&i!==r)for(let t of[4,12])e.hit(i,c+t,i===`clap`?88:74);for(let n=0;n<16;n++)(n%2==0||e.yes(`shake${l}${n}`,t*1.3))&&e.hit(`maracas`,c+n,[52,36,80,44][n%4],.4);if(e.yes(`open`,.6))for(let t of[2,6,10,14])e.hit(`openHat`,c+t,72,.8);else for(let t of[2,6,10,14])e.hit(`closedHat`,c+t,76,.4);for(let t of a[l])e.hit(r,c+t,72,.4);if(o[l].forEach((t,n)=>e.hit(t%4==3||e.yes(`skin${l}${n}`,.3)?`highConga`:`lowConga`,c+t,64+28*e.r(`touch${l}${n}`),.8)),s[l].forEach((t,n)=>e.hit(e.yes(`drum${n}`,.65)?`lowTom`:`midTom`,c+t,82+14*e.r(`tv${l}${n}`),1)),u&&e.yes(`fill${d}`,.25+n*.6)){let t=e.one(`fill${d}k`,[0,1,2]);if(t===0)for(let[t,n]of[12,13,14,15].entries())e.hit([`highTom`,`midTom`,`midTom`,`lowTom`][t],c+n,82+t*7,.8);t===1&&e.clear([`kick`],c+12,c+16),t===2&&e.roll(`highConga`,c+14,2,3,70,100)}})},about:`Congas and toms in threes against the kick, endless shaker, a clave on top.`},ukGarage:{name:`UK Garage`,bpm:132,swing:62,human:.2,lean:{snare:.1,clap:.2},kit:`909`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`clap`,.5),i=e.rhythm(`kick0`,[[0],[0,10],[0,7],[0,10,15],[0,7,10],[0,3,10],[0,7,10,15]],1.7+t*1.6),a=e.rhythm(`kick1`,[[0,10],[2,10],[0,11],[0,7,11],[0,6,10],[2,7,10],[0,3,10,14]],1.7+t*1.7),o=[0,1].map(n=>e.rhythm(`rim${n}`,[[7],[3,9],[7,14],[3,7,14],[1,6,9],[3,6,9,15],[1,3,7,10,14]],.9+t*2.4)),s=e.one(`open`,[[2,6,14],[6,14],[2,10],[6],[2,6,10,14]]);e.bars(({at:c,pair:l,turn:u,bar:d})=>{for(let t of l?a:i)e.hit(`kick`,c+t,t===0?118:104,1);for(let t of[4,12])e.hit(`snare`,c+t,114,.6),r&&e.hit(`clap`,c+t,92);for(let t of s)e.hit(`openHat`,c+t,88,.8);for(let n=0;n<16;n++)!s.some(e=>e===n)&&e.yes(`hat${l}${n}`,(n%2?.05:.5)+t*.6)&&e.hit(`closedHat`,c+n,n%4==2?88:n%2?54:70,.4);for(let t of o[l])e.hit(`rim`,c+t,t%2?70:62,.4);for(let t of[3,7,9,11,15])e.yes(`ghost${l}${t}`,n*.4)&&e.hit(`snare`,c+t,32+20*e.r(`gv${l}${t}`),.3);if(e.yes(`trip${l}`,n*.55)&&e.roll(`rim`,c+e.one(`trip${l}s`,[6,14,10]),2,3,58,82),u&&e.yes(`fill${d}`,.2+n*.6)){let t=e.one(`fill${d}k`,[0,1,2]);t===0&&(e.hit(`snare`,c+14,76),e.hit(`snare`,c+15,94)),t===1&&e.clear([`kick`,`closedHat`,`openHat`,`rim`],c+13,c+16),t===2&&e.roll(`snare`,c+14,2,3,60,92)}d%8==0&&e.taste.bars>=4&&e.hit(`crash`,c,86,4)})},about:`Two-step. The kick skips beat 3 and comes late, everything else shuffles.`},peakTime:{name:`Peak Time`,bpm:132,swing:50,human:.1,lean:{},kit:`909`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`clap`,.65),i=e.yes(`ride`,.2+t*.5),a=e.yes(`toms`,.25+n*.45),o=e.one(`accents`,[[64,48,0,56],[50,66,0,60],[70,44,0,44],[44,58,0,74]]),s=e.one(`rides`,[[2,6,10,14],[0,2,4,6,8,10,12,14],[0,4,8,12]]),c=[0,1].map(n=>e.rhythm(`tom${n}`,[[3],[7,14],[3,11],[3,6,11],[6,9,14],[2,7,10,15],[3,6,9,11,14]],1+t*2.6));e.bars(({at:l,pair:u,turn:d,bar:f})=>{if(T(e,l),r)for(let t of[4,12])e.hit(`clap`,l+t,104);for(let t of[2,6,10,14])e.hit(`openHat`,l+t,t%8==2?96:104,1);for(let n=0;n<16;n++)o[n%4]&&e.yes(`hat${u}${n}`,.35+t*.65)&&e.hit(`closedHat`,l+n,o[n%4],.4);if(i)for(let t of s)e.hit(`ride`,l+t,t%4?88:74,1);a&&c[u].forEach((t,n)=>e.hit(e.yes(`skin${n}`,.7)?`lowTom`:`midTom`,l+t,66+20*e.r(`touch${u}${n}`),.8));for(let t of[3,7,10,15])e.yes(`snare${u}${t}`,n*.26)&&e.hit(`snare`,l+t,52+14*e.r(`sv${u}${t}`),.4);if(d&&e.yes(`fill${f}`,.25+n*.6)){let t=e.one(`fill${f}k`,[0,1,2,3]);if(t===0&&e.roll(`snare`,l+12,4,8,48,108),t===1&&e.clear([`kick`],l+12,l+16),t===2&&(e.clear([`kick`,`closedHat`,`openHat`,`ride`],l+14,l+16),e.hit(`clap`,l+14,100)),t===3)for(let[t,n]of[12,13,14,15].entries())e.hit(t<2?`midTom`:`lowTom`,l+n,76+t*9,.8)}f%8==0&&e.taste.bars>=4&&e.hit(`crash`,l,98,4)})},about:`Big and straight. Open hat on every offbeat, driving sixteenths, a ride on top.`},minimal:{name:`Minimal`,bpm:126,swing:54,human:.2,lean:{closedHat:-.1},kit:`808`,draw:function(e){let{density:t,complexity:n,bars:r}=e.taste,i=e.one(`main`,[`rim`,`claves`,`cowbell`,`highConga`]),a=e.one(`second`,[`maracas`,`highTom`,`lowConga`,`rim`].filter(e=>e!==i)),o=e.one(`cycle`,n>.3?[3,5,6,7]:[4,6,8]),s=e.one(`shift`,[1,2,3]),c=e.one(`back`,[`clap`,`snare`,null]),l=e.one(`hats`,[[2,6,10,14],[2,10],[2,6,10,13],[2,5,10,14]]);e.bars(({at:r,pair:i,turn:o,bar:s})=>{if(T(e,r,112,108),e.yes(`pick${i}`,n*.6)&&e.hit(`kick`,r+e.one(`pick${i}s`,[15,7,11]),62),c)for(let t of[4,12])e.hit(c,r+t,76);for(let t of l)e.hit(`closedHat`,r+t,82,.4);for(let n=0;n<16;n++)e.yes(`tick${i}${n}`,t*.62-.08)&&(e.has(`closedHat`,r+n)||e.hit(`closedHat`,r+n,30+16*e.r(`tv${i}${n}`),.3));if(e.yes(`open${i}`,t*.5)){let t=e.one(`openAt`,[6,14,10]);e.clear([`closedHat`],r+t,r+t+1),e.hit(`openHat`,r+t,70,1)}for(let n of[3,6,9,11,14])e.yes(`second${i}${n}`,.04+t*.28)&&e.hit(a,r+n,44+18*e.r(`qv${i}${n}`),.4);o&&e.yes(`fill${s}`,.15+n*.45)&&e.clear(e.yes(`fill${s}k`,.5)?[`kick`]:[`closedHat`,`openHat`],r+12,r+16)});for(let t=0;t<r;t+=2)for(let n=s,r=0;n<32;n+=o,r++)e.hit(i,t*16+n,r%3==0?88:64,.4)},about:`Few dry sounds. One small figure runs in its own count against the kick.`},dubTechno:{name:`Dub Techno`,bpm:122,swing:52,human:.25,lean:{clap:.3,snare:.3,maracas:.2},kit:`808`,draw:function(e){let{density:t,complexity:n,bars:r}=e.taste,i=e.one(`sound`,[`rim`,`rim`,`claves`,`highConga`]),a=e.one(`gap`,[3,3,2]),o=e.one(`back`,[`clap`,`snare`,null]),s=e.yes(`shaker`,.25+t*.6),c=e.yes(`open`,.6);e.bars(({at:r,pair:i,turn:a,bar:l})=>{T(e,r,110,106);for(let t of[2,6,10,14])e.hit(c?`openHat`:`closedHat`,r+t,t%8==2?68:78,c?1:.4);if(o)for(let t of[4,12])e.hit(o,r+t,70);if(s)for(let n=0;n<16;n++)(n%2==0||t>.6)&&e.hit(`maracas`,r+n,[34,24,50,28][n%4],.4);for(let n=0;n<16;n++)!(c&&n%4==2)&&e.yes(`hat${i}${n}`,t*.5-.08)&&!e.has(`closedHat`,r+n)&&e.hit(`closedHat`,r+n,32+18*e.r(`hv${i}${n}`),.3);e.yes(`perc${i}`,n*.7)&&e.hit(`lowConga`,r+e.one(`perc${i}s`,[7,11,13]),54),a&&e.yes(`fill${l}`,.1+n*.4)&&e.clear([`kick`],r+(e.yes(`fill${l}k`,.5)?12:8),r+16)});let l=e.rhythm(`calls`,[[3],[7],[3,23],[6,17],[1,11,23],[3,13,22],[3,9,19,26]],1+t*2.4),u=2+Math.round(n*3);for(let t=0;t<r;t+=2)for(let n of l)for(let r=0;r<=u;r++){let o=n+r*a;o<32&&!e.has(i,t*16+o)&&e.hit(i,t*16+o,84*.74**r,.4)}},about:`Soft and deep. Few hits that fade out like echoes.`},acid:{name:`Acid`,bpm:135,swing:52,human:.1,lean:{},kit:`909`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`both`,.4),i=e.one(`cow`,[`cowbell`,`rim`,null,null]),a=e.one(`wander`,[3,5,6]),o=[0,1].map(t=>e.rhythm(`snare${t}`,[[],[7],[10],[7,10],[3,11],[7,9,14],[3,6,10],[1,7,10,15]],n*3.6));e.bars(({at:s,pair:c,turn:l,bar:u})=>{T(e,s);for(let t of[4,12])e.hit(`clap`,s+t,108),r&&e.hit(`snare`,s+t,92);for(let t of o[c])e.hit(`snare`,s+t,t===10||t===7?76:56,.4);for(let n=0;n<16;n++)n%4!=2&&e.yes(`hat${c}${n}`,.22+t*.8)&&e.hit(`closedHat`,s+n,(c*16+n)%a===0?96:58,.4);for(let t of[2,6,10,14])e.hit(`openHat`,s+t,102,1);if(e.yes(`push${c}`,n*.5)&&e.hit(`kick`,s+e.one(`push${c}s`,[14,15,7]),88),i)for(let n of[3,6,9,11,14])e.yes(`cow${c}${n}`,.1+t*.4)&&e.hit(i,s+n,72);if(l&&e.yes(`fill${u}`,.35+n*.6)){let t=e.one(`fill${u}k`,[0,0,1,2]);if(t===0){let t=e.one(`fill${u}n`,[4,4,8]);e.roll(`snare`,s+16-t,t,t,46,112)}if(t===1&&(e.clear([`kick`],s+12,s+16),e.roll(`closedHat`,s+14,2,4,64,104)),t===2)for(let[t,n]of[10,12,13,14,15].entries())e.hit([`highTom`,`highTom`,`midTom`,`midTom`,`lowTom`][t],s+n,84+t*5,.8)}u%8==0&&e.taste.bars>=4&&e.hit(`crash`,s,96,4)})},about:`A busy 909. Wandering hat accents, snares that answer the clap, rolls.`},industrial:{name:`Industrial`,bpm:145,swing:50,human:.05,lean:{},kit:`909`,draw:function(e){let{density:t,complexity:n,bars:r}=e.taste,i=e.one(`metal`,[`rim`,`cowbell`,`claves`]),a=e.one(`group`,[3,5,6,7]),o=e.one(`skin`,[`lowTom`,`midTom`]),s=e.yes(`open`,.6),c=e.yes(`ride`,.2+t*.4),l=[0,1].map(r=>e.rhythm(`kick${r}`,[[],[14],[15],[7],[3,14],[6,15],[7,10],[3,6,14],[2,7,11,15]],t*1.4+n*1.8)),u=[0,1].map(t=>e.rhythm(`clap${t}`,[[4,12],[12],[4],[4,11],[7,12],[4,10,15],[3,6,12]],1.2+n*1.6));e.bars(({at:a,pair:o,turn:d,bar:f})=>{T(e,a,127,124);for(let t of l[o])e.hit(`kick`,a+t,100);for(let t of u[o])e.hit(`clap`,a+t,t%4?98:114);for(let n=0;n<16;n++)!(s&&n%4==2)&&e.yes(`hat${o}${n}`,.1+t*.8)&&e.hit(`closedHat`,a+n,n%4==2?98:68,.4);if(s)for(let t of[2,6,10,14])e.hit(`openHat`,a+t,106,1);if(c)for(let t of[0,4,8,12])e.hit(`ride`,a+t,90,1);for(let t of[1,5,9,11,13])e.yes(`metal${o}${t}`,.05+n*.38)&&e.hit(i,a+t,84);if(e.yes(`burst${o}`,n*.55)&&e.roll(`snare`,a+e.one(`burst${o}s`,[6,9,13]),1,e.one(`burst${o}n`,[2,3]),86,70),d&&e.yes(`fill${f}`,.3+n*.6)){let t=e.one(`fill${f}k`,[0,1,2]);if(t===0)for(let t=12;t<16;t++)e.hit(`kick`,a+t,104+(t-12)*6);t===1&&e.clear([`kick`,`closedHat`,`openHat`,`ride`],a+12,a+16),t===2&&e.roll(`snare`,a+12,4,8,60,118)}f%4==0&&r>=4&&e.hit(`crash`,a,104,4)});for(let n=0;n<r;n+=2)for(let r=a,i=0;r<32;r+=a,i++)r%4&&e.yes(`tom${i}`,.35+t*.5)&&e.hit(o,n*16+r,84+18*e.r(`tv${i}`),.8)},about:`Fast and hard. Extra kicks, toms in odd groups, claps off the beat.`},jungle:{name:`Jungle`,bpm:165,swing:54,human:.35,lean:{snare:.1,ride:-.1},kit:`707`,draw:function(e){let{density:t,complexity:n,bars:r}=e.taste,i=e.yes(`ride`,.45),a=e.yes(`tamb`,t*.45),o=[[[0,2],[4],[7]],[[0],[4],[7]],[[0,3],[4],[7]],[[0,2],[4],[1,7]]],s=[[[2,3],[4],[1,7]],[[2],[4],[1]],[[2,3],[4],[7]],[[0,3],[4],[1,7]]],c=[[[2,3],[6],[1]],[[2],[6],[1,4]],[[3],[6],[1,7]],[[0,2],[5],[7]]],l=e.one(`first`,o),u=e.one(`second`,s),d=e.one(`third`,o),f=e.yes(`late`,.35+n*.55)?e.one(`late4`,c):e.one(`fourth`,s);if(e.bars(({at:r,pair:o,turn:s,bar:c})=>{for(let[n,i]of(o?[d,f]:[l,u]).entries()){let a=r+n*8;i[0].forEach((t,r)=>e.hit(`kick`,a+t,t===0&&!n?118:r?110:98,1));for(let t of i[1])e.hit(`snare`,a+t,116,.6);for(let r of i[2])e.yes(`g${o}${n}${r}`,.35+t*.6)&&e.hit(`snare`,a+r,48+20*e.r(`gv${o}${n}${r}`),.3)}for(let n=0;n<16;n++)(n%2?e.yes(`odd${o}${n}`,t*.75-.15):e.yes(`even${o}${n}`,.7+t*.3))&&e.hit(i&&n%2==0?`ride`:`closedHat`,r+n,n%4==0?84:n%2?48:70,.5);if(e.yes(`open${o}`,.2+t*.4)){let t=e.one(`open${o}s`,[14,10,6]);e.clear([`closedHat`,`ride`],r+t,r+t+1),e.hit(`openHat`,r+t,86,1)}if(a)for(let t of[2,6,10,14])e.hit(`tambourine`,r+t,58);if(e.yes(`cut${o}`,n*.55)){let t=e.one(`cut${o}s`,[6,14,13]),n=e.one(`cut${o}n`,[3,4]);e.clear([`kick`],r+t,r+t+2),e.roll(`snare`,r+t,2,n,64,104)}if(s&&e.yes(`fill${c}`,.3+n*.6)){let t=e.one(`fill${c}k`,[0,1,2]);if(t===0&&(e.clear([`kick`],r+12,r+16),e.roll(`snare`,r+12,4,e.one(`fill${c}n`,[6,8]),50,114)),t===1&&(e.clear([`kick`,`closedHat`,`ride`,`openHat`],r+14,r+16),e.hit(`snare`,r+14,108)),t===2)for(let[t,n]of[10,11,13,14].entries())e.hit(t%2?`kick`:`snare`,r+n,92+t*5)}}),r>=4)for(let t=0;t<r;t+=8)e.hit(`crash`,t*16,92,4)},about:`A funk break cut up and put together again. Late snares, ghosts, stutters.`},liquid:{name:`Liquid`,bpm:174,swing:53,human:.3,lean:{snare:.1,maracas:.2},kit:`909`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`ride`,.2+t*.45),i=e.yes(`shaker`,.2+t*.5),a=e.yes(`rims`,.15+n*.6),o=e.rhythm(`kick0`,[[0,10],[0,10],[0,2,10],[0,7,10],[0,10,11]],1.7+t*1.3),s=e.rhythm(`kick1`,[[0,10],[0,10],[2,10],[0,9],[0,7,10],[0,3,10],[0,2,10,15]],1.7+t*1.5),c=[0,1].map(t=>e.rhythm(`rim${t}`,[[7],[3,9],[6,14],[3,6,11],[1,7,10,14]],1+n*2.4)),l=e.one(`open`,[[14],[6],[2,10],[6,14],[]]);e.bars(({at:u,pair:d,turn:f,bar:p})=>{for(let t of d?s:o)e.hit(`kick`,u+t,t===0?114:t===10?108:88,1);for(let t of[4,12])e.hit(`snare`,u+t,110,.6);for(let n=0;n<16;n++)(n%2==0?e.yes(`gap${d}${n}`,.18-t*.18):!e.yes(`soft${d}${n}`,t*.7-.12))||e.hit(`closedHat`,u+n,(n%4==2?82:n%2?40:62)+8*e.r(`hv${d}${n}`),.4);for(let t of l)e.clear([`closedHat`],u+t,u+t+1),e.hit(`openHat`,u+t,76,1);if(r)for(let t of[2,6,10,14])e.hit(`ride`,u+t,66,1);if(i)for(let n=0;n<16;n++)(n%2==0||t>.55)&&e.hit(`maracas`,u+n,[38,26,56,32][n%4],.4);for(let t of[3,7,9,11,15])e.yes(`ghost${d}${t}`,(t===7||t===9?.2:0)+n*.45)&&e.hit(`snare`,u+t,30+20*e.r(`gv${d}${t}`),.3);if(a)for(let t of c[d])e.hit(`rim`,u+t,54,.4);if(f&&e.yes(`fill${p}`,.2+n*.55)){let t=e.one(`fill${p}k`,[0,1,2]);if(t===0&&(e.hit(`snare`,u+14,68),e.hit(`snare`,u+15,86)),t===1&&e.clear([`kick`],u+8,u+16),t===2)for(let[t,n]of[13,14,15].entries())e.hit([`highTom`,`midTom`,`lowTom`][t],u+n,70+t*8,.8)}p%8==0&&e.taste.bars>=4&&e.hit(`crash`,u,86,4)})},about:`Two-step that flows. Soft hats and ride, ghosts that lead into the snare.`},neurofunk:{name:`Neurofunk`,bpm:174,swing:50,human:.05,lean:{},kit:`909`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`layer`,.6),i=e.one(`group`,[3,3,5,6]),a=e.one(`metal`,[`rim`,`highTom`,`ride`]),o=e.rhythm(`kick0`,[[0,10],[0,7,10],[0,3,10],[0,10,11],[0,6,7,10],[0,3,7,10],[0,2,7,10,14]],1.8+t*1.2+n),s=e.rhythm(`kick1`,[[0,10],[2,10],[0,3,9],[0,7,11],[2,6,10],[0,3,6,10],[0,3,7,10,15]],1.8+t*1.2+n*1.2);e.bars(({at:c,pair:l,turn:u,bar:d})=>{for(let t of l?s:o)e.hit(`kick`,c+t,t===0||t===10?122:106,.8);for(let t of[4,12])e.hit(`snare`,c+t,122,.6),r&&e.hit(`clap`,c+t,96);for(let n=0;n<16;n++){let r=(l*16+n)%i===0;(r||n%4==2||e.yes(`hat${l}${n}`,t*.95-.1))&&e.hit(`closedHat`,c+n,r?98:n%4==2?84:54,.3)}if(e.yes(`open${l}`,.3+t*.45)){let t=e.one(`open${l}s`,[2,6,14]);e.clear([`closedHat`],c+t,c+t+1),e.hit(`openHat`,c+t,98,.8)}for(let t of[7,9,14,15,1])e.yes(`ghost${l}${t}`,n*.42)&&e.hit(`snare`,c+t,46+18*e.r(`gv${l}${t}`),.3);for(let t of[3,6,9,11,14])e.yes(`metal${l}${t}`,.04+n*.3)&&e.hit(a,c+t,80,.4);if(e.yes(`burst${l}`,n*.6)&&e.roll(`closedHat`,c+e.one(`burst${l}s`,[7,14,15,9]),1,e.one(`burst${l}n`,[2,3]),96,66),u&&e.yes(`fill${d}`,.3+n*.6)){let t=e.one(`fill${d}k`,[0,1,2]);t===0&&e.roll(`snare`,c+14,2,e.one(`fill${d}n`,[3,4]),74,116),t===1&&e.clear([`kick`,`closedHat`,`openHat`,`rim`,`highTom`,`ride`],c+13,c+16),t===2&&(e.hit(`kick`,c+13,108),e.hit(`kick`,c+14,114),e.hit(`snare`,c+15,104))}d%8==0&&e.taste.bars>=4&&e.hit(`crash`,c,100,4)})},about:`Hard and exact. Kicks that dodge the snare, shifting hats, tight bursts.`},drillBass:{name:`Drill'n'Bass`,bpm:170,swing:50,human:.2,lean:{},kit:`707`,draw:function(e){let{density:t,complexity:n,bars:r}=e.taste,i=r*16,a=[e.rhythm(`kick0`,[[0,10],[0,2,10],[0,3,10],[0,7,10],[0,2,10,11],[0,3,6,10],[0,2,7,10,14]],1.8+t*2.2),e.rhythm(`kick1`,[[0,10],[2,10],[0,3,9],[2,7,10],[0,2,10,11],[0,5,7,10],[0,3,6,9,14]],1.8+t*2.2)],o=[e.one(`back0`,[[4,12],[4,12],[4,11]]),e.one(`back1`,n>.35?[[4,12],[4,14],[6,12],[4,9,14],[3,12]]:[[4,12],[4,14]])];e.bars(({at:r,pair:s,bar:c,turn:l})=>{for(let t of a[s])o[s].some(e=>e===t)||e.hit(`kick`,r+t,t===0?120:100+12*e.r(`kv${s}${t}`),.8);for(let t of o[s])e.hit(`snare`,r+t,116,.6);for(let n=0;n<16;n++)!e.has(`snare`,r+n)&&e.yes(`ghost${s}${n}`,(n%2?.16:.04)+t*.24)&&e.hit(`snare`,r+n,34+24*e.r(`gv${s}${n}`),.3),(n%2==0||e.yes(`hat${s}${n}`,t*.9-.1))&&e.hit(`closedHat`,r+n,(n%4==0?84:n%2?46:68)+10*e.r(`hv${s}${n}`),.4);if(e.yes(`open${s}`,.2+t*.35)){let t=e.one(`open${s}s`,[6,10,14]);e.clear([`closedHat`],r+t,r+t+1),e.hit(`openHat`,r+t,88,.8)}for(let t=0,a=1+Math.floor(n*3+e.r(`many${c}`)*.9);t<a;t++){let n=`burst${c}.${t}`,a=e.one(`${n}d`,[`snare`,`snare`,`snare`,`closedHat`,`kick`,`rim`]),o=e.one(`${n}l`,[1,1,2,2,3]),s=e.one(`${n}f`,[2,5,6,7,9,10,13,14]),l=Math.round(o*e.one(`${n}n`,[2,3,3,4,6])),u=e.yes(`${n}u`,.55),d=a===`kick`?100:110;r+s+o<=i&&e.roll(a,r+s,o,l,u?42:d,u?d:38,e.one(`${n}c`,[1,1,1.7,.6]))}if(l&&e.yes(`stop${c}`,.15+n*.6)){let t=e.one(`stop${c}f`,[8,10,12]);e.yes(`stop${c}k`,.5)?(e.clear([...e.lanes.keys()],r+t,r+16),e.roll(`snare`,r+t,16-t,(16-t)*2,116,44,.6)):(e.clear([...e.lanes.keys()],r+t+1,r+16),e.hit(`snare`,r+15,112))}}),r>=4&&e.hit(`crash`,0,94,4)},about:`A break that is too fast for hands. New bursts in every bar, sudden stops.`},ambient:{name:`Ambient`,bpm:84,swing:57,human:.5,lean:{snare:.5,rim:.5,clap:.5,maracas:.2},kit:`808`,draw:function(e){let{density:t,complexity:n,bars:r}=e.taste,i=r*16,a=e.one(`back`,[`snare`,`rim`,`clap`]),o=e.yes(`half`,.55),s=e.one(`hat`,[`closedHat`,`closedHat`,`maracas`]),c=[e.rhythm(`kick0`,[[0],[0],[0,10],[0,7],[0,6],[0,7,10]],1+t*1.5),e.rhythm(`kick1`,[[0],[2],[0,11],[0,10],[3,10],[0,6,11]],1+t*1.5)];e.bars(({at:r,pair:i,bar:l,turn:u})=>{for(let t of c[i])e.hit(`kick`,r+t,t===0?92:74,1);for(let t of o?[8]:[4,12])e.hit(a,r+t,78+8*e.r(`bv${i}${t}`),.8);for(let n=0;n<16;n++)e.yes(`hat${i}${n}`,n%4==2?.45+t*.45:n%2==0?.08+t*.62:t*.4-.08)&&e.hit(s,r+n,(n%4==2?60:38)+14*e.r(`hv${i}${n}`),.4);e.yes(`ghost${i}`,n*.6)&&e.hit(a,r+e.one(`ghost${i}s`,[7,11,14,15]),34,.3),u&&e.yes(`rest${l}`,.15+n*.4)&&e.clear([`kick`,a,s],r+12,r+16)}),[`highConga`,`claves`,`lowTom`,`openHat`,`ride`].map((t,n)=>({d:t,on:e.r(`loop${n}`)})).sort((e,t)=>e.on-t.on).slice(0,1+Math.round(n*1.6+t*.8)).forEach(({d:t},r)=>{let a=e.one(`len${r}`,n>.3?[7,9,10,11,13]:[8,12,16]);for(let n=e.one(`from${r}`,[1,3,5,6]),o=0;n<i;n+=a,o++)e.hit(t,n,46+26*e.r(`lv${r}${o%4}`),t===`ride`||t===`openHat`?2:.8)})},about:`Slow and quiet with much air. Single sounds come round at unequal lengths.`},electro:{name:`Electro`,bpm:128,swing:50,human:.05,lean:{},kit:`808`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`clap`,.55),i=e.yes(`bell`,.35+n*.4),a=e.one(`perc`,[`claves`,`highConga`,`rim`,`highTom`]),o=e.rhythm(`kick0`,[[0,6],[0,10],[0,6,10],[0,3,6],[0,7,10],[0,6,9,14],[0,3,6,10],[0,2,6,10,11]],1.8+t*2),s=e.rhythm(`kick1`,[[0,6],[2,6],[0,6,10],[0,7,10],[2,6,10],[0,6,10,14],[0,3,6,9],[2,3,6,10,14]],1.8+t*2.2),c=e.one(`bells`,[[0,2,5,7,10,12,14],[2,3,6,10,11,14],[0,3,6,8,11,14],[4,6,7,10]]),l=e.rhythm(`figure`,[[3,7],[2,5,11],[3,9,14],[1,3,7,11],[2,5,7,13,15]],1.6+n*3);e.bars(({at:u,pair:d,bar:f,turn:p})=>{for(let t of d?s:o)e.hit(`kick`,u+t,t===0?122:110,1.2);for(let t of[4,12])e.hit(`snare`,u+t,116,.6),r&&e.hit(`clap`,u+t,98);for(let n=0;n<16;n++)e.yes(`hat${d}${n}`,(n%2?.12:.55)+t*.75)&&e.hit(`closedHat`,u+n,n%4==0?88:n%2?54:76,.3);if(e.yes(`open${d}`,.25+t*.4)){let t=e.one(`open${d}s`,[14,6,10]);e.clear([`closedHat`],u+t,u+t+1),e.hit(`openHat`,u+t,90,1)}if(i)for(let n of c)e.yes(`bell${d}${n}`,.5+t*.45)&&e.hit(`cowbell`,u+n,n%4?68:80,.5);if(n>.15)for(let t of l)e.yes(`figure${d}${t}`,.35+n*.5)&&e.hit(a,u+t,74,.4);for(let t of[7,10,15])e.yes(`echo${d}${t}`,n*.32)&&e.hit(`snare`,u+t,62,.4);if(e.yes(`fast${d}`,n*.5)&&e.roll(`closedHat`,u+e.one(`fast${d}s`,[3,7,11,15]),1,2,84,62),p&&e.yes(`fill${f}`,.3+n*.6)){let t=e.one(`fill${f}k`,[0,1,2]);if(t===0)for(let[t,n]of[10,12,13,14,15].entries())e.hit([`highTom`,`highTom`,`midTom`,`midTom`,`lowTom`][t],u+n,88+t*5,.8);t===1&&e.roll(`snare`,u+14,2,e.one(`fill${f}n`,[4,6]),66,114),t===2&&(e.clear([`kick`,`closedHat`,`openHat`,`cowbell`],u+13,u+16),e.hit(`clap`,u+14,100))}})},about:`Robots. Snare on 2 and 4, a kick that dances around it, cowbell figures.`},glitch:{name:`Glitch`,bpm:136,swing:50,human:.2,lean:{},kit:`707`,draw:function(e){let{density:t,complexity:n,bars:r}=e.taste,i=r*16,a=[e.rhythm(`kick0`,[[0],[0,6],[0,7],[0,3,10],[0,5,10],[0,7,9],[0,2,7,11],[0,3,9,14],[0,5,6,11,14]],1.6+t*2.8),e.rhythm(`kick1`,[[2],[3,9],[0,7],[1,6,10],[0,5,14],[2,7,9],[0,3,8,13],[1,7,10,11,15]],1.4+t*2.8)],o=[[4,12],[4,13],[4,11]],s=[[4,11],[5,12],[4,9,14],[6,13],[3,12],[7,12],[4,10,15]],c=[0,1].map(t=>e.one(`snare${t}`,e.yes(`odd${t}`,.15+n*.85)?s:o));e.bars(({at:n,pair:r})=>{for(let t of a[r])e.hit(`kick`,n+t,t===0?120:88+26*e.r(`kv${r}${t}`),.8);for(let t of c[r])e.hit(`snare`,n+t,t%4==0?114:100,.6);for(let i=0;i<16;i++)!e.has(`snare`,n+i)&&e.yes(`ghost${r}${i}`,t*.13)&&e.hit(`snare`,n+i,26+22*e.r(`gv${r}${i}`),.3)});let l=e.one(`cycle`,n>.3?[5,7,9,11,13]:[8,6,12]),u=.62-t*.5;for(let t=0;t<i;t++){let n=t%l;n!==0&&e.yes(`rest${n}`,u)||e.hit(`closedHat`,t,n===0?100:42+44*e.r(`hv${n}`),.3)}let d=l+e.one(`late`,[2,4,6]);if(e.yes(`open`,.6))for(let t=e.one(`from`,[2,6,7,10]);t<i;t+=d)e.clear([`closedHat`],t,t+1),e.hit(`openHat`,t,80,.8);[`rim`,`claves`,`cowbell`,`highTom`,`lowTom`].filter((t,r)=>e.yes(`click${r}`,.25+n*.4)).forEach((r,a)=>{for(let o=0;o<i;o++){let i=o%32;e.yes(`${r}${i}`,.025+t*.07)&&e.hit(r,o+(e.yes(`${r}${i}o`,n*.5)?.5:0),40+62*e.r(`${r}${i}v`),.3+a%2*.3)}}),e.bars(({at:t,bar:r,turn:a})=>{let o=Math.floor(n*2.6+e.r(`many${r}`));for(let n=0;n<o;n++){let a=`burst${r}.${n}`,o=e.one(`${a}d`,[`closedHat`,`closedHat`,`snare`,`rim`,`snare`,`kick`]),s=e.one(`${a}l`,[1,1,2,2,3]),c=e.one(`${a}f`,[3,5,6,7,9,10,11,13,14]),l=Math.round(s*e.one(`${a}n`,[2,3,4,4,5])),u=e.yes(`${a}u`,.5),d=o===`kick`?96:104;t+c+s<=i&&e.roll(o,t+c,s,l,u?38:d,u?d:34,e.one(`${a}c`,[1,1,1.6,.65]))}if(a&&e.yes(`hole${r}`,n*.8)){let n=e.one(`hole${r}f`,[8,10,12,13]),i=Math.min(16-n,e.one(`hole${r}l`,[2,3,4]));e.clear([...e.lanes.keys()],t+n,t+n+i),e.yes(`hole${r}b`,.65)&&e.roll(e.one(`hole${r}d`,[`snare`,`rim`,`closedHat`]),t+n+i-1,1,e.one(`hole${r}n`,[3,4,5,6]),50,110)}})},about:`A broken beat, hats in odd lengths, bursts of repeats and sudden holes.`},deep140:{name:`Deep 140`,bpm:140,swing:54,human:.3,lean:{snare:.25,rim:.3,maracas:.3},kit:`808`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.one(`layer`,[`none`,`clap`,`rim`]),i=e.yes(`lurch`,.2+n*.55),a=e.rhythm(`kick0`,i?[[0,2*w],[0,4*w],[0,2*w,4*w],[0,5*w],[0,4*w,10]]:[[0],[0,6],[0,3],[0,10],[0,3,6],[0,6,10],[0,3,11]],1.2+t*1.7),o=e.rhythm(`kick1`,[[0],[2],[0,10],[0,6],[3,10],[0,11],[0,6,10],[0,3,10,13]],1+t*1.9),s=e.one(`hats`,[[2,6,10,14],[0,3,6,10,12,14],[2,4,6,10,14],[0,6,10,13],[2,3,6,10,11,14],[4,6,10,12,14]]),c=[`rim`,`claves`,`lowConga`,`highConga`,`lowTom`].filter((t,r)=>e.yes(`perc${r}`,.3+n*.25)).slice(0,3),l=e.yes(`shaker`,t*.7);e.bars(({at:i,pair:u,turn:d,bar:f})=>{e.hit(`snare`,i+8,120,1),r!==`none`&&e.hit(r,i+8,92);for(let t of u?o:a)e.hit(`kick`,i+t,t===0?120:98,1.5);for(let n of s)e.yes(`gap${u}${n}`,.34-t*.4)||e.hit(`closedHat`,i+n,n%4==2?86:64,.4);for(let n=1;n<16;n+=2)e.yes(`soft${u}${n}`,t*.7-.2)&&e.hit(`closedHat`,i+n,44,.3);if(e.yes(`three${u}`,n*.75)){let t=e.one(`three${u}f`,[4,12,12,0]);e.roll(`closedHat`,i+t,4,e.yes(`three${u}n`,.7)?3:6,78,54)}if(e.yes(`open${u}`,.3+t*.35)){let t=e.one(`open${u}s`,[10,14,6]);e.clear([`closedHat`],i+t,i+t+1),e.hit(`openHat`,i+t,84,1.6)}if(l)for(let n=0;n<16;n++)(n%4!=0||t>.7)&&e.hit(`maracas`,i+n,[40,34,62,44][n%4],.4);c.forEach((n,r)=>{for(let a of[1,3,5,6,7,10,11,13,14,15])e.yes(`${n}${u}${a}`,.08+t*.14)&&e.hit(n,i+a,48+34*e.r(`${n}${u}${a}v`),.5+r*.2)});for(let t of[7,11,15])e.yes(`ghost${u}${t}`,n*.32)&&e.hit(`snare`,i+t,34+14*e.r(`gv${u}${t}`),.3);if(d&&e.yes(`fill${f}`,.15+n*.55)){let t=e.one(`fill${f}k`,[0,1,2]);t===0&&e.roll(`lowTom`,i+12,4,3,70,96),t===1&&(e.hit(`snare`,i+14,70),e.hit(`snare`,i+15,88)),t===2&&e.clear([`kick`,`closedHat`,`maracas`],i+12,i+16)}f===0&&e.taste.bars>=4&&e.hit(`crash`,i,78,4)})},about:`Half time with much air. Few kicks, soft percussion, a lurching triplet.`},brostep:{name:`Brostep`,bpm:145,swing:50,human:.1,lean:{},kit:`909`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`ride`,.25),i=[e.rhythm(`kick0`,[[0],[0,6],[0,3],[0,2,6],[0,3,6],[0,4,6],[0,6,10],[0,3,6,11]],1.4+t*2.2),e.rhythm(`kick1`,[[0],[0,10],[0,6],[0,3,10],[0,6,14],[0,2,6,10],[0,3,10,14],[0,6,10,11,14]],1.5+t*2.4)];e.bars(({at:a,pair:o,turn:s,bar:c})=>{for(let t of i[o])e.hit(`kick`,a+t,t===0?127:t%2?102:112,1);e.hit(`snare`,a+8,127,1),e.hit(`clap`,a+8,112,1);for(let n=0;n<16;n++)n%2&&!e.yes(`fast${o}${n}`,t*1.2-.35)||n%4==0&&e.yes(`gap${o}${n}`,.5-t*.5)||e.hit(`closedHat`,a+n,n%4==2?98:n%2?58:80,.4);if(e.yes(`opens${o}`,.35+t*.4))for(let t of e.one(`opens${o}s`,[[2,6,10,14],[6,14],[10],[2,10]]))e.clear([`closedHat`],a+t,a+t+1),e.hit(`openHat`,a+t,94,1);if(r)for(let t of[0,4,8,12])e.hit(`ride`,a+t,t%8?74:88,1);for(let t of[6,14,4])e.yes(`roll${o}${t}`,n*.45)&&e.roll(`closedHat`,a+t,2,e.one(`roll${o}${t}n`,[3,4,6]),62,104);for(let t of[5,11,13])e.yes(`ghost${o}${t}`,n*.28)&&e.hit(`snare`,a+t,52,.4);if(s&&e.yes(`fill${c}`,.4+n*.55)){let t=e.one(`fill${c}k`,[0,1,2,3,4]);if(t<4&&e.clear([`closedHat`,`openHat`],a+12,a+16),t===0)for(let[t,n]of[`highTom`,`highTom`,`midTom`,`lowTom`].entries())e.hit(n,a+12+t,98+t*6,.8);t===1&&e.roll(`snare`,a+12,4,n>.6?12:6,68,122),t===2&&(e.clear([`kick`],a+11,a+16),e.roll(`kick`,a+12,4,3,108,122)),t===3&&(e.hit(`snare`,a+12,106),e.hit(`snare`,a+14,112),e.hit(`snare`,a+15,118)),t===4&&e.clear([...e.lanes.keys()],a+12,a+16)}c%4==0&&e.hit(`crash`,a,108,4)})},about:`Half time at full force. Layered snare, busy hats, big fills.`},riddim:{name:`Riddim`,bpm:145,swing:50,human:.05,lean:{},kit:`707`,draw:function(e){let{density:t,complexity:n}=e.taste,r=e.yes(`triplets`,.35+n*.45),i=e.rhythm(`kick`,r?[[0,4*w],[0,2*w],[0,2*w,4*w],[0,5*w],[0,w,2*w],[0,4*w,10*w],[0,2*w,4*w,8*w],[0,4*w,8*w,10*w]]:[[0],[0,6],[0,4],[0,3,6],[0,6,12],[0,4,12],[0,6,10,12]],1.4+t*2.2),a=e.one(`open`,[[2,6,10,14],[2,6,14],[6,14],[2,10],[6,10,14]]),o=e.one(`tick`,[0,1,2]),s=e.yes(`snare`,.35),c=e.one(`color`,[`rim`,`cowbell`,`claves`,`tambourine`]),l=[3,5,7,11,13,15].filter(r=>e.yes(`dot${r}`,t*.3+n*.12));e.bars(({at:r,turn:u,bar:d})=>{for(let t of i)e.hit(`kick`,r+t,t===0?124:108,1);if(e.hit(`clap`,r+8,122,1),s&&e.hit(`snare`,r+8,104,1),o===1||t>.65)for(let n=0;n<16;n+=t>.8?1:2)e.hit(`closedHat`,r+n,n%4==0?78:58,.4);if(o===2)for(let n=0;n<12;n++)(n%3!=1||t>.4)&&e.hit(`closedHat`,r+n*w,n%3?56:80,.4);for(let t of a)e.clear([`closedHat`],r+t-.4,r+t+.9),e.hit(`openHat`,r+t,90,1);for(let t of l)e.hit(c,r+t,66);if(u&&e.yes(`fill${d}`,.25+n*.6)){let t=e.one(`fill${d}k`,[0,1,2]);t===0&&(e.clear([`kick`],r+12,r+16),e.roll(`kick`,r+12,4,3,100,120)),t===1&&e.roll(`clap`,r+12,4,6,60,112),t===2&&e.clear([...e.lanes.keys()],r+12,r+16)}d===0&&e.taste.bars>=4&&e.hit(`crash`,r,100,4)})},about:`Bare and repeating. Triplet kicks, clap on beat 3, open hats between.`}},rt=[{name:`Hip-Hop`,styles:[`trap`,`boomBap`,`drill`,`lofi`]},{name:`House`,styles:[`deepHouse`,`techHouse`,`chicago`,`afroHouse`,`ukGarage`]},{name:`Techno`,styles:[`peakTime`,`minimal`,`dubTechno`,`acid`,`industrial`]},{name:`Dubstep`,styles:[`deep140`,`brostep`,`riddim`]},{name:`Drum & Bass`,styles:[`jungle`,`liquid`,`neurofunk`]},{name:`IDM`,styles:[`glitch`,`drillBass`,`ambient`,`electro`]}],it=240,at=(e,t)=>{let n=Math.floor(e/2)*2,r=e-n,i=t/100*2;return n+(r<1?r*i:i+(r-1)*(2-i))};function ot(e,t){let n=E[e.style],r=new re(e,t),i=e.bars*M;return n.draw(r),[...r.lanes].map(([r,a])=>{let o=[];for(let s of a.sort((e,t)=>e.step-t.step)){let a=`${r}${s.step.toFixed(2)}`,c=e=>b(t,a+e)+b(t,`${a}${e}2`)-1,l=e.human*((n.lean[r]??0)*16+c(`t`)*(r===`kick`?5:16)),u=Math.min(i-1,Math.max(0,Math.round(at(s.step,e.swing)*it+l))),d=o[o.length-1],f=Math.min(127,Math.max(1,Math.round(s.velocity+c(`v`)*e.human*26)));d&&u-d.start<12?d.velocity=Math.max(d.velocity,f):(d&&(d.length=Math.min(d.length,u-d.start)),o.push({start:u,length:Math.max(10,Math.min(i-u,Math.round(s.length*it))),velocity:f}))}return R(r,o)}).filter(e=>e.notes.length)}function st(e,t,n,r){let i=e=>new Map(e.map((t,n)=>[`${D(t)}${`+`.repeat(e.slice(0,n).filter(e=>D(e)===D(t)).length)}`,t])),a=i(e),o=i(t),s=[...new Set([...a.keys(),...o.keys()])],c=M/2;return s.map(e=>{let t=t=>b(r,`${e}${(e=>Math.min(n*2-1,Math.floor((e.start+24)/c)))(t)}`)<.28,i=a.get(e),s=o.get(e);if(e.endsWith(`+`)&&!s)return i;let l=[...(i?.notes??[]).filter(e=>!t(e)),...(s?.notes??[]).filter(t)].sort((e,t)=>e.start-t.start);return{...i??s,notes:l.filter((e,t)=>!t||e.start-l[t-1].start>=12).map(e=>({...e}))}}).filter(e=>e.notes.length)}var D=e=>e.drum??e.name,ct=e=>JSON.stringify(e.map(e=>[e.drum,e.notes.map(e=>e.start)]));function lt(e,t,n,r=[],i=typeof t==`function`?1:t.bars){let a=new Set(r.map(D)),o=ct(e),s=typeof t==`function`?t:e=>ot(t,e),c=e;for(let t=0;t<20&&ct(c)===o;t++)c=st(e,s(n+t*7919).filter(e=>!a.has(D(e))),i,n+t);return c}function ut(e,t,n=[]){let r=ot(e,e.seed);for(let t of e.variations)r=lt(r,e,t);let i=new Set(n.map(D)),a=Object.keys(k),o=e.bars*M,s=[...r.filter(e=>!i.has(e.drum)),...n.map(e=>({...e,notes:e.notes.filter(e=>e.start<o)}))];return s.sort((e,t)=>(e.drum?a.indexOf(e.drum):99)-(t.drum?a.indexOf(t.drum):99)),{name:E[e.style].name,bpm:t,bars:e.bars,lanes:s}}var O=()=>Math.floor(Math.random()*2**31),e=(e,t=2,n=O())=>({style:e,bars:t,density:.5,complexity:.5,swing:E[e].swing,human:E[e].human,seed:n,variations:[]});function dt({name:e,bpm:t,bars:n,lanes:r,made:i,blend:a,locked:o}){let s=i||a,c=r.map(e=>({...e,notes:s&&!o?.includes(D(e))?[]:e.notes}));return structuredClone({name:e,bpm:t,bars:n,lanes:c,...a?{blend:a}:i&&{made:i},...o?.length&&{locked:o}})}var en=e=>e.blend?[...en(e.blend.a),...en(e.blend.b)]:e.made?[e.made]:[],tn=e=>e.blend?[...tn(e.blend.a),...tn(e.blend.b)]:[e.made?E[e.made.style].name:e.name];function nn(e,t,n=``){let r=(e,n)=>e.blend?{...e,blend:nn(e.blend,t,n)}:e.made?{...e,made:t(e.made,n)}:e;return{...e,a:r(e.a,`${n}a`),b:r(e.b,`${n}b`)}}var rn=(e,t)=>{let n=nn(e,(e,n)=>({...e,seed:Math.floor(b(t,n)*2**31),variations:[]})),r=e=>({...e,variations:[],a:e.a.blend?{...e.a,blend:r(e.a.blend)}:e.a,b:e.b.blend?{...e.b,blend:r(e.b.blend)}:e.b});return r(n)};function an(e,t){if(!e.made&&!e.blend)return e;let n=structuredClone({name:e.name,bpm:e.bpm,bars:e.bars,lanes:e.lanes.filter(t=>e.locked?.includes(D(t)))});te(n,t);let r=e.blend?{...e,bars:t,lanes:cn(e.blend,t,n.lanes).lanes}:ut({...e.made,bars:t},e.bpm,n.lanes);return{name:e.name,bpm:e.bpm,bars:t,lanes:r.lanes.map(t=>({...t,kit:t.kit??e.lanes.find(e=>D(e)===D(t))?.kit??e.lanes[0]?.kit??(e.made&&E[e.made.style].kit)}))}}var on=Object.keys(k),sn=e=>e.drum?on.indexOf(e.drum):99;function cn(e,t,n=[]){let r=an(e.a,t),i=an(e.b,t),a=Object.fromEntries(Object.entries(e.pins).filter(([e,t])=>((e,t)=>nt(e,e,{x:0,pins:{},seed:0}).sides[t]!==void 0)(t===`a`?r:i,e))),o=nt(r,i,{x:e.x,pins:a,seed:e.seed}),s=Object.values(o.sides);te(o.pattern,t);let c=new Set(n.map(D)),l=o.pattern.lanes.filter(e=>!c.has(D(e)));for(let r of e.variations)l=lt(l,n=>cn(rn(e,n),t).lanes,r,n,t);return e.kit&&(l=l.map(t=>({...t,kit:e.kit}))),{lanes:[...l,...n].sort((e,t)=>sn(e)-sn(t)),both:s.includes(`both`)||s.includes(`a`)&&s.includes(`b`)}}var ln=(e,t,n=[])=>cn(e,t,n).lanes;function un(e,t,n,r=[]){for(let i=0;;i++){let a=rn(e,n+i*7919),o=cn(a,t,r);if(o.both||i===11)return{blend:a,lanes:o.lanes}}}var dn=(e,t,n,r,i=[])=>lt(e,e=>cn(rn(t,e),n).lanes.map(e=>t.kit?{...e,kit:t.kit}:e),r,i,n),er=ri,tr={707:[`kick`,`rim`,`snare`,`clap`,`lowTom`,`closedHat`,`openHat`,`midTom`,`crash`,`highTom`,`ride`,`tambourine`,`cowbell`],808:[`kick`,`rim`,`snare`,`clap`,`lowTom`,`closedHat`,`openHat`,`midTom`,`crash`,`highTom`,`cowbell`,`highConga`,`lowConga`,`maracas`,`claves`],909:[`kick`,`rim`,`snare`,`clap`,`lowTom`,`closedHat`,`openHat`,`midTom`,`crash`,`highTom`,`ride`]},nr={pedalHat:[`closedHat`],ride:[`crash`],tambourine:[`maracas`,`closedHat`],maracas:[`tambourine`,`closedHat`],cowbell:[`rim`],claves:[`rim`],highConga:[`highTom`],lowConga:[`lowTom`]};function rr(e,t){let n=t.drum??Object.keys(k).reduce((e,n)=>Math.abs(k[n].note-t.note)<Math.abs(k[e].note-t.note)?n:e),r=tr[e].includes(n)?n:nr[n].find(t=>tr[e].includes(t));return{drum:r,instead:r===t.drum?null:e===`808`&&r===`crash`?`Cymbal`:k[r].name}}var ir=e=>e.kit&&!rr(e.kit,e).instead?e.kit:null,ar={kick:1,snare:.75,clap:.7,rim:.55,lowTom:.75,midTom:.75,highTom:.75,closedHat:.4,pedalHat:.4,openHat:.42,crash:.5,ride:.4,tambourine:.4,cowbell:.45,highConga:.6,lowConga:.6,maracas:.35,claves:.45},A=2*Math.PI;function j(e,t,n,r,i=.707){let a=A*Math.min(r,t*.45)/t,o=Math.cos(a),s=Math.sin(a)/(2*i),c=1+s,[l,u,d]=n===`low`?[(1-o)/2,1-o,(1-o)/2]:n===`high`?[(1+o)/2,-(1+o),(1+o)/2]:[s,0,-s],f=0,p=0,m=0,h=0;return e.map(e=>{let t=(l*e+u*f+d*p+2*o*m-(1-s)*h)/c;return p=f,f=e,h=m,m=t,t})}var or=[`kick`,`rim`,`snare`,`clap`,`lowTom`,`closedHat`,`openHat`,`midTom`,`crash`,`highTom`,`ride`];function sr(e,t){let n=(e,n)=>Float32Array.from({length:Math.round(e*t)},(e,r)=>n(r/t)),r=(...e)=>e[0].map((t,n)=>e.reduce((e,t)=>e+(t[n]??0),0)),i=(e,n)=>e.map((e,r)=>e*n(r/t)),a=(e,t)=>{let r=function(e){let t=e|0;return()=>(t=Math.imul(t,1664525)+0x3c6ef35f|0)/0x80000000}(t);return n(e,r)},o=(e,t,r,i,a)=>n(e,e=>Math.sin(A*(r*e+(t-r)*i*(1-Math.exp(-e/i))))*Math.exp(-e/a)),s=(e,n,s)=>r(o(n*4,e*1.7,e,.035,n),i(j(a(n*4,s),t,`low`,e*9),e=>.22*Math.exp(-e/.035))),c=(e,o,s,c,l,u)=>i(j(j(r(a(e,o),i(((e,t)=>n(e,e=>[1,1.342,1.518,1.927,2.486,2.913].reduce((n,r)=>n+(e*t*r%1<.5?1:-1),0)/6))(e,s),()=>l)),t,`high`,c),t,`high`,c),u),l=(()=>{switch(e){case`kick`:return r(o(.7,260,51,.022,.16),i(j(a(.7,1),t,`low`,5e3),e=>.55*Math.exp(-e/.003))).map(e=>Math.tanh(1.7*e));case`snare`:return r(o(.45,330,185,.012,.055),i(o(.45,480,330,.01,.035),()=>.55),i(j(j(a(.45,2),t,`high`,900),t,`low`,9e3),e=>.85*(.45*Math.exp(-e/.025)+.55*Math.exp(-e/.085))));case`clap`:return i(j(j(a(.5,3),t,`band`,1250,1.1),t,`high`,600),e=>(e<.03?Math.exp(-(e%.01)/.0035):.9*Math.exp(-(e-.03)/.012))+(e<.03?0:.35*Math.exp(-(e-.03)/.085)));case`rim`:return j(n(.12,e=>Math.tanh(2*Math.exp(-e/.009)*(Math.sin(A*220*e)+Math.sin(A*500*e)+.9*Math.sin(A*1e3*e)))),t,`high`,300);case`lowTom`:return s(82,.19,4);case`midTom`:return s(124,.16,5);case`highTom`:return s(176,.13,6);case`closedHat`:return c(.25,7,540,6500,.8,e=>Math.exp(-e/.03));case`openHat`:return c(.9,8,540,6e3,.8,e=>Math.exp(-e/(e<.12?.35:.2))*(e<.12?1:Math.exp(.6-.12/.35)));case`crash`:return c(2.4,9,410,3200,.7,e=>.45*Math.exp(-e/.06)+.55*Math.exp(-e/.55));case`ride`:return r(c(1.6,10,620,5e3,2.2,e=>.5*Math.exp(-e/.03)+.35*Math.exp(-e/.4)),n(1.6,e=>.1*Math.exp(-e/.25)*(Math.sin(A*3170*e)+Math.sin(A*4630*e))))}})(),u=Math.round(.01*t),d=l.reduce((e,t)=>Math.max(e,Math.abs(t)),0);return l.map((e,t)=>e/d*Math.min(1,(l.length-1-t)/u))}var cr=class{time=0;tick=0;past=[];ended=!1;start(e,t=0){this.time=e,this.tick=t,this.past=[],this.ended=!1}advance(e,t,n){let r=[],i=t.bars*M,a=60/t.bpm/960;for(this.tick>=i&&(this.tick%=i);!this.ended&&this.time<e;){let o=this.tick,s=o+(e-this.time)/a,c=Math.min(i,s);this.past.push({time:this.time,tick:o,perTick:a});for(let e of t.lanes)for(let t of e.notes)t.start>=o&&t.start<c&&r.push({lane:e,note:t,time:this.time+(t.start-o)*a});if(s<i){this.time=e,this.tick=c;break}this.time+=(i-o)*a,this.tick=0,n||(this.ended=!0)}return this.past.length>400&&this.past.splice(0,200),r}get endTime(){return this.time}tickAt(e){for(let t=this.past.length-1;t>=0;t--)if(this.past[t].time<=e)return this.past[t].tick+(e-this.past[t].time)/this.past[t].perTick;return this.past[0]?.tick??0}},lr=.12,ur=25,dr=48e3,ei=700,ti=(e,t,n)=>Promise.race([e,ni(t).then(()=>{throw Error(n)})]),ni=e=>new Promise(t=>setTimeout(t,e)),t=class{pattern;always;kit=`909`;loop=!0;playing=!1;onChange=()=>{};onError=()=>{};ctx=null;out;files=new Map;kits=new Map;sequencer=new cr;voices=new Set;last=new Map;timer=0;request=0;stale=!1;clock={time:-1,since:0};rescued=!1;constructor(e,t=()=>!1){this.pattern=e,this.always=t,document.addEventListener(`visibilitychange`,()=>{document.hidden&&(this.stale=!0,this.playing&&this.stop())})}preload(){for(let e of er)this.load(e).catch(()=>{})}file(e,t){let n=`./kits/${e}/${t}.wav`,r=this.files.get(n);if(!r){let t=`the ${e} sounds could not be loaded`;(r=ti(fetch(n).then(e=>{if(!e.ok)throw Error(t);return e.arrayBuffer()}),8e3,t)).catch(()=>this.files.delete(n)),this.files.set(n,r)}return r}async ready(e=!1){let t=navigator.audioSession;if(t)try{t.type=`playback`}catch{}if(this.ctx&&(e||this.stale||this.ctx.state!==`running`)&&this.discard(),!this.ctx){let e=new AudioContext({latencyHint:`interactive`}),t=e.resume().catch(()=>{});this.ctx=e,this.stale=!1;let n=new DynamicsCompressorNode(e,{threshold:-4,knee:2,ratio:20,attack:.002,release:.08});this.out=new GainNode(e,{gain:.7}),this.out.connect(n).connect(e.destination);let r=!1;e.onstatechange=()=>{e.state===`running`?r=!0:this.ctx===e&&this.playing&&r&&this.stop()},await Promise.race([t,ni(1e3)])}return this.ctx}discard(){let e=this.ctx;this.ctx=null,this.voices.clear(),this.last.clear(),e&&(e.onstatechange=null,e.close().catch(()=>{}))}load(e){let t=this.kits.get(e);if(t)return t;let n={},r=`the ${e} sounds could not be prepared`,i=(e,t)=>{let r=t.getChannelData(0),i=Math.min(r.length,Math.round(t.sampleRate*.004)),a=0;for(let e of r)a=Math.max(a,Math.abs(e));for(let e=0;e<i;e++)r[r.length-1-e]*=e/i;n[e]={buffer:t,scale:ar[e]/(a||1)}};return(t=e===`909`?Promise.resolve().then(()=>{for(let e of or){let t=sr(e,dr),n=new AudioBuffer({length:t.length,sampleRate:dr});n.getChannelData(0).set(t),i(e,n)}return n}):Promise.all((e=>tr[e])(e).map(async t=>{let n=(await this.file(e,t)).slice(0);i(t,await ti(new OfflineAudioContext(1,1,dr).decodeAudioData(n),4e3,r))})).then(()=>n)).then(t=>{this.loaded.set(e,t)},()=>this.kits.delete(e)),this.kits.set(e,t),t}loaded=new Map;async samples(e){let t={};for(let n of e)for(let[e,r]of Object.entries(await this.load(n)))t[`${n}/${e}`]={x:r.buffer.getChannelData(0).slice(),scale:r.scale};return t}hit(e,t,n){let r=this.ctx,i=e.kit??this.kit,a=this.loaded.has(i)?i:`909`,{drum:o}=rr(a,e),s=this.loaded.get(a)?.[o];if(!s)return;let c=(e=>e===`openHat`||e===`closedHat`||e===`pedalHat`?`hat`:e)(o),l=c===`hat`?c:a+c,u=this.last.get(l);u&&u.time<n-.001&&u.gain.gain.setTargetAtTime(0,n,.004);let d=new AudioBufferSourceNode(r,{buffer:s.buffer}),f=new GainNode(r,{gain:s.scale*(t/127)**1.7});d.connect(f).connect(this.out),d.start(Math.max(n,r.currentTime));let p={source:d,gain:f,time:n};this.voices.add(p),this.last.set(l,p),d.onended=()=>{this.voices.delete(p),f.disconnect()}}async sounds(e){await this.load(`909`);let t=Promise.all(e.map(e=>this.load(e)));t.catch(e=>this.onError(`${e instanceof Error?e.message:String(e)}, so you hear the 909`)),await Promise.race([t.catch(()=>{}),ni(1200)])}async play(e=0,t=!1){let n=++this.request;this.rescued=t;try{let r=await this.ready(t);if(await this.sounds([...new Set(this.pattern().lanes.map(e=>e.kit??this.kit))]),n!==this.request)return;if(this.ctx!==r)throw Error(`the sound was interrupted`);this.silence(),this.sequencer.start(r.currentTime+.06,e),this.playing=!0,this.clock={time:r.currentTime,since:performance.now()},clearInterval(this.timer),this.timer=window.setInterval(()=>this.pump(),ur),this.pump()}catch(e){n===this.request&&this.onError(e instanceof Error?e.message:String(e))}this.onChange();for(let e of er)this.load(e).catch(()=>{})}pump(){let e=this.ctx;if(!e)return this.stop();let t=e.currentTime,n=performance.now();if(t!==this.clock.time)this.clock={time:t,since:n};else if(n-this.clock.since>ei)return this.rescue();for(let e of this.sequencer.advance(t+lr,this.pattern(),this.loop||this.always()))this.hit(e.lane,e.note.velocity,e.time);this.sequencer.ended&&t>this.sequencer.endTime&&this.finish()}rescue(){let e=!this.rescued;this.stop(),this.discard(),e?this.play(0,!0):this.onError(`the iPhone did not start it`)}stop(){this.request++,this.silence(),this.finish()}finish(){clearInterval(this.timer),this.playing=!1,this.onChange()}silence(){let e=this.ctx?.currentTime??0;if(this.ctx)for(let t of this.voices)t.gain.gain.cancelScheduledValues(e),t.gain.gain.setTargetAtTime(0,e,.004),t.source.stop(Math.max(e+.04,t.time));this.last.clear()}async preview(e,t=100){try{let n=await this.ready();await this.sounds([e.kit??this.kit]),this.ctx===n&&this.hit(e,t,n.currentTime)}catch(e){this.onError(e instanceof Error?e.message:String(e))}}get position(){let e=this.ctx;return this.playing&&e?this.sequencer.tickAt(e.currentTime-(e.outputLatency||e.baseLatency||0)):null}},n=class{limit;past=[];future=[];now=``;constructor(e=100){this.limit=e}reset(e){this.past=[],this.future=[],this.now=JSON.stringify(e)}mark(e){let t=JSON.stringify(e);t!==this.now&&(this.past.push(this.now),this.past.length>this.limit&&this.past.shift(),this.future=[],this.now=t)}get canUndo(){return this.past.length>0}get canRedo(){return this.future.length>0}undo(){return this.step(this.past,this.future)}redo(){return this.step(this.future,this.past)}step(e,t){let n=e.pop();return n===void 0?null:(t.push(this.now),this.now=n,JSON.parse(n))}},ii=`pattern-cloner`,ai=`pictures`,oi=new Map,si=e=>new Promise((t,n)=>{e.onsuccess=()=>t(e.result),e.onerror=()=>n(e.error)});async function ci(e){let t=indexedDB.open(ii,1);return t.onupgradeneeded=()=>t.result.createObjectStore(ai),(await si(t)).transaction(ai,e).objectStore(ai)}async function li(e){if(!oi.has(e))try{let t=await si((await ci(`readonly`)).get(e));t&&oi.set(e,URL.createObjectURL(new Blob([t],{type:`image/jpeg`})))}catch{}return oi.get(e)??null}var ui=`pattern-cloner:settings`,di=`pattern-cloner:source`,N=e=>!!e?.lanes.some(e=>e.notes.length),ea=`pattern-cloner:desk`,ta=e=>{try{return JSON.parse(localStorage.getItem(e)??`null`)}catch{return null}},na=e=>{try{return e&&!a(e).length?e:void 0}catch{}},P=(e,t=document)=>t.querySelector(e),ra=e=>String(Math.round(e*100)/100),F=e=>e.replace(/[&<>"]/g,e=>`&#${e.charCodeAt(0)};`);function ia(e){let t=/^(.*\S) (\d\d)$/.exec(e);return t?`<b class="cut">${F(t[1])}</b><b class="num">${t[2]}</b>`:`<b class="cut">${F(e)}</b>`}var aa=`<MidiTrack Id="{{TRACK}}">
<LomId Value="0" />
<LomIdView Value="0" />
<IsContentSelected Value="false" />
<EnvelopeModePreferred Value="false" />
<TrackDelay>
<Value Value="0" />
<IsValueSampleBased Value="false" />
</TrackDelay>
<Name>
<EffectiveName Value="{{NAME}}" />
<UserName Value="{{NAME}}" />
<Annotation Value="" />
<MemorizedFirstClipName Value="" />
</Name>
<ColorIndex Value="{{TRACKCOLOR}}" />
<AutomationEnvelopes>
<Envelopes />
</AutomationEnvelopes>
<TrackGroupId Value="-1" />
<TrackUnfolded Value="true" />
<DevicesListWrapper LomId="0" />
<ClipSlotsListWrapper LomId="0" />
<ViewData Value="{}" />
<SavedPlayingSlot Value="-1" />
<SavedPlayingOffset Value="0" />
<Freeze Value="false" />
<VelocityDetail Value="0" />
<NeedArrangerRefreeze Value="true" />
<PostProcessFreezeClips Value="0" />
<DeviceChain>
<AutomationLanes>
<AutomationLanes>
<AutomationLane Id="0">
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<IsContentSelected Value="false" />
<LaneHeight Value="68" />
</AutomationLane>
</AutomationLanes>
<AreAdditionalAutomationLanesFolded Value="false" />
</AutomationLanes>
<ClipEnvelopeChooserViewState>
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<PreferModulationVisible Value="true" />
</ClipEnvelopeChooserViewState>
<AudioInputRouting>
<Target Value="AudioIn/External/S0" />
<UpperDisplayString Value="Ext. In" />
<LowerDisplayString Value="1/2" />
</AudioInputRouting>
<MidiInputRouting>
<Target Value="MidiIn/External.All/-1" />
<UpperDisplayString Value="Ext: All Ins" />
<LowerDisplayString Value="" />
</MidiInputRouting>
<AudioOutputRouting>
<Target Value="AudioOut/Master" />
<UpperDisplayString Value="Master" />
<LowerDisplayString Value="" />
</AudioOutputRouting>
<MidiOutputRouting>
<Target Value="MidiOut/None" />
<UpperDisplayString Value="None" />
<LowerDisplayString Value="" />
</MidiOutputRouting>
<Mixer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="15830">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<Sends>
<TrackSendHolder Id="0">
<Send>
<LomId Value="0" />
<Manual Value="0.0003162277571" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="15831">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="15832">
<LockEnvelope Value="0" />
</ModulationTarget>
</Send>
<Active Value="true" />
</TrackSendHolder>
<TrackSendHolder Id="1">
<Send>
<LomId Value="0" />
<Manual Value="0.0003162277571" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="15833">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="15834">
<LockEnvelope Value="0" />
</ModulationTarget>
</Send>
<Active Value="true" />
</TrackSendHolder>
</Sends>
<Speaker>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="15835">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</Speaker>
<SoloSink Value="false" />
<PanMode Value="0" />
<Pan>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="15836">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="15837">
<LockEnvelope Value="0" />
</ModulationTarget>
</Pan>
<SplitStereoPanL>
<LomId Value="0" />
<Manual Value="-1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16151">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16152">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanL>
<SplitStereoPanR>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16153">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16154">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanR>
<Volume>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1.99526238" />
</MidiControllerRange>
<AutomationTarget Id="15838">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="15839">
<LockEnvelope Value="0" />
</ModulationTarget>
</Volume>
<ViewStateSesstionTrackWidth Value="93" />
<CrossFadeState>
<LomId Value="0" />
<Manual Value="1" />
<AutomationTarget Id="15840">
<LockEnvelope Value="0" />
</AutomationTarget>
</CrossFadeState>
<SendsListWrapper LomId="0" />
</Mixer>
<MainSequencer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="15841">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<ClipSlotList>
<ClipSlot Id="0">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="1">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="2">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="3">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="4">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="5">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="6">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="7">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
</ClipSlotList>
<MonitoringEnum Value="1" />
<ClipTimeable>
<ArrangerAutomation>
<Events>
<MidiClip Id="{{CLIP}}" Time="{{START}}">
<LomId Value="0" />
<LomIdView Value="0" />
<CurrentStart Value="{{START}}" />
<CurrentEnd Value="{{END}}" />
<Loop>
<LoopStart Value="0" />
<LoopEnd Value="{{LENGTH}}" />
<StartRelative Value="0" />
<LoopOn Value="true" />
<OutMarker Value="{{LENGTH}}" />
<HiddenLoopStart Value="0" />
<HiddenLoopEnd Value="{{LENGTH}}" />
</Loop>
<Name Value="{{CLIPNAME}}" />
<Annotation Value="" />
<ColorIndex Value="{{CLIPCOLOR}}" />
<LaunchMode Value="0" />
<LaunchQuantisation Value="0" />
<TimeSignature>
<TimeSignatures>
<RemoteableTimeSignature Id="0">
<Numerator Value="4" />
<Denominator Value="4" />
<Time Value="0" />
</RemoteableTimeSignature>
</TimeSignatures>
</TimeSignature>
<Envelopes>
<Envelopes />
</Envelopes>
<ScrollerTimePreserver>
<LeftTime Value="0" />
<RightTime Value="{{LENGTH}}" />
</ScrollerTimePreserver>
<TimeSelection>
<AnchorTime Value="0" />
<OtherTime Value="0" />
</TimeSelection>
<Legato Value="false" />
<Ram Value="false" />
<GrooveSettings>
<GrooveId Value="-1" />
</GrooveSettings>
<Disabled Value="false" />
<VelocityAmount Value="0" />
<FollowTime Value="4" />
<FollowActionA Value="0" />
<FollowActionB Value="0" />
<FollowChanceA Value="1" />
<FollowChanceB Value="0" />
<Grid>
<FixedNumerator Value="1" />
<FixedDenominator Value="16" />
<GridIntervalPixel Value="20" />
<Ntoles Value="2" />
<SnapToGrid Value="true" />
<Fixed Value="false" />
</Grid>
<FreezeStart Value="0" />
<FreezeEnd Value="0" />
<IsWarped Value="true" />
<Notes>
<KeyTracks>
{{KEYTRACKS}}
</KeyTracks>
<PerNoteEventStore>
<EventLists />
</PerNoteEventStore>
<NoteIdGenerator>
<NextId Value="{{NEXTNOTE}}" />
</NoteIdGenerator>
</Notes>
<BankSelectCoarse Value="-1" />
<BankSelectFine Value="-1" />
<ProgramChange Value="-1" />
<NoteEditorFoldInZoom Value="-1" />
<NoteEditorFoldInScroll Value="-1" />
<NoteEditorFoldOutZoom Value="384" />
<NoteEditorFoldOutScroll Value="0" />
</MidiClip>
</Events>
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</ArrangerAutomation>
</ClipTimeable>
<Recorder>
<IsArmed Value="false" />
<TakeCounter Value="0" />
</Recorder>
<MidiControllers>
<ControllerTargets.0 Id="15842">
<LockEnvelope Value="0" />
</ControllerTargets.0>
<ControllerTargets.1 Id="15843">
<LockEnvelope Value="1" />
</ControllerTargets.1>
<ControllerTargets.2 Id="15844">
<LockEnvelope Value="0" />
</ControllerTargets.2>
<ControllerTargets.3 Id="15845">
<LockEnvelope Value="0" />
</ControllerTargets.3>
<ControllerTargets.4 Id="15846">
<LockEnvelope Value="0" />
</ControllerTargets.4>
<ControllerTargets.5 Id="15847">
<LockEnvelope Value="0" />
</ControllerTargets.5>
<ControllerTargets.6 Id="15848">
<LockEnvelope Value="0" />
</ControllerTargets.6>
<ControllerTargets.7 Id="15849">
<LockEnvelope Value="0" />
</ControllerTargets.7>
<ControllerTargets.8 Id="15850">
<LockEnvelope Value="0" />
</ControllerTargets.8>
<ControllerTargets.9 Id="15851">
<LockEnvelope Value="0" />
</ControllerTargets.9>
<ControllerTargets.10 Id="15852">
<LockEnvelope Value="0" />
</ControllerTargets.10>
<ControllerTargets.11 Id="15853">
<LockEnvelope Value="1" />
</ControllerTargets.11>
<ControllerTargets.12 Id="15854">
<LockEnvelope Value="0" />
</ControllerTargets.12>
<ControllerTargets.13 Id="15855">
<LockEnvelope Value="0" />
</ControllerTargets.13>
<ControllerTargets.14 Id="15856">
<LockEnvelope Value="0" />
</ControllerTargets.14>
<ControllerTargets.15 Id="15857">
<LockEnvelope Value="0" />
</ControllerTargets.15>
<ControllerTargets.16 Id="15858">
<LockEnvelope Value="0" />
</ControllerTargets.16>
<ControllerTargets.17 Id="15859">
<LockEnvelope Value="0" />
</ControllerTargets.17>
<ControllerTargets.18 Id="15860">
<LockEnvelope Value="0" />
</ControllerTargets.18>
<ControllerTargets.19 Id="15861">
<LockEnvelope Value="0" />
</ControllerTargets.19>
<ControllerTargets.20 Id="15862">
<LockEnvelope Value="0" />
</ControllerTargets.20>
<ControllerTargets.21 Id="15863">
<LockEnvelope Value="0" />
</ControllerTargets.21>
<ControllerTargets.22 Id="15864">
<LockEnvelope Value="0" />
</ControllerTargets.22>
<ControllerTargets.23 Id="15865">
<LockEnvelope Value="0" />
</ControllerTargets.23>
<ControllerTargets.24 Id="15866">
<LockEnvelope Value="0" />
</ControllerTargets.24>
<ControllerTargets.25 Id="15867">
<LockEnvelope Value="0" />
</ControllerTargets.25>
<ControllerTargets.26 Id="15868">
<LockEnvelope Value="0" />
</ControllerTargets.26>
<ControllerTargets.27 Id="15869">
<LockEnvelope Value="0" />
</ControllerTargets.27>
<ControllerTargets.28 Id="15870">
<LockEnvelope Value="0" />
</ControllerTargets.28>
<ControllerTargets.29 Id="15871">
<LockEnvelope Value="0" />
</ControllerTargets.29>
<ControllerTargets.30 Id="15872">
<LockEnvelope Value="0" />
</ControllerTargets.30>
<ControllerTargets.31 Id="15873">
<LockEnvelope Value="0" />
</ControllerTargets.31>
<ControllerTargets.32 Id="15874">
<LockEnvelope Value="0" />
</ControllerTargets.32>
<ControllerTargets.33 Id="15875">
<LockEnvelope Value="0" />
</ControllerTargets.33>
<ControllerTargets.34 Id="15876">
<LockEnvelope Value="0" />
</ControllerTargets.34>
<ControllerTargets.35 Id="15877">
<LockEnvelope Value="0" />
</ControllerTargets.35>
<ControllerTargets.36 Id="15878">
<LockEnvelope Value="0" />
</ControllerTargets.36>
<ControllerTargets.37 Id="15879">
<LockEnvelope Value="0" />
</ControllerTargets.37>
<ControllerTargets.38 Id="15880">
<LockEnvelope Value="0" />
</ControllerTargets.38>
<ControllerTargets.39 Id="15881">
<LockEnvelope Value="0" />
</ControllerTargets.39>
<ControllerTargets.40 Id="15882">
<LockEnvelope Value="0" />
</ControllerTargets.40>
<ControllerTargets.41 Id="15883">
<LockEnvelope Value="0" />
</ControllerTargets.41>
<ControllerTargets.42 Id="15884">
<LockEnvelope Value="0" />
</ControllerTargets.42>
<ControllerTargets.43 Id="15885">
<LockEnvelope Value="0" />
</ControllerTargets.43>
<ControllerTargets.44 Id="15886">
<LockEnvelope Value="0" />
</ControllerTargets.44>
<ControllerTargets.45 Id="15887">
<LockEnvelope Value="0" />
</ControllerTargets.45>
<ControllerTargets.46 Id="15888">
<LockEnvelope Value="0" />
</ControllerTargets.46>
<ControllerTargets.47 Id="15889">
<LockEnvelope Value="0" />
</ControllerTargets.47>
<ControllerTargets.48 Id="15890">
<LockEnvelope Value="0" />
</ControllerTargets.48>
<ControllerTargets.49 Id="15891">
<LockEnvelope Value="0" />
</ControllerTargets.49>
<ControllerTargets.50 Id="15892">
<LockEnvelope Value="0" />
</ControllerTargets.50>
<ControllerTargets.51 Id="15893">
<LockEnvelope Value="0" />
</ControllerTargets.51>
<ControllerTargets.52 Id="15894">
<LockEnvelope Value="0" />
</ControllerTargets.52>
<ControllerTargets.53 Id="15895">
<LockEnvelope Value="0" />
</ControllerTargets.53>
<ControllerTargets.54 Id="15896">
<LockEnvelope Value="0" />
</ControllerTargets.54>
<ControllerTargets.55 Id="15897">
<LockEnvelope Value="0" />
</ControllerTargets.55>
<ControllerTargets.56 Id="15898">
<LockEnvelope Value="0" />
</ControllerTargets.56>
<ControllerTargets.57 Id="15899">
<LockEnvelope Value="0" />
</ControllerTargets.57>
<ControllerTargets.58 Id="15900">
<LockEnvelope Value="0" />
</ControllerTargets.58>
<ControllerTargets.59 Id="15901">
<LockEnvelope Value="0" />
</ControllerTargets.59>
<ControllerTargets.60 Id="15902">
<LockEnvelope Value="0" />
</ControllerTargets.60>
<ControllerTargets.61 Id="15903">
<LockEnvelope Value="0" />
</ControllerTargets.61>
<ControllerTargets.62 Id="15904">
<LockEnvelope Value="0" />
</ControllerTargets.62>
<ControllerTargets.63 Id="15905">
<LockEnvelope Value="0" />
</ControllerTargets.63>
<ControllerTargets.64 Id="15906">
<LockEnvelope Value="0" />
</ControllerTargets.64>
<ControllerTargets.65 Id="15907">
<LockEnvelope Value="0" />
</ControllerTargets.65>
<ControllerTargets.66 Id="15908">
<LockEnvelope Value="1" />
</ControllerTargets.66>
<ControllerTargets.67 Id="15909">
<LockEnvelope Value="0" />
</ControllerTargets.67>
<ControllerTargets.68 Id="15910">
<LockEnvelope Value="0" />
</ControllerTargets.68>
<ControllerTargets.69 Id="15911">
<LockEnvelope Value="0" />
</ControllerTargets.69>
<ControllerTargets.70 Id="15912">
<LockEnvelope Value="0" />
</ControllerTargets.70>
<ControllerTargets.71 Id="15913">
<LockEnvelope Value="0" />
</ControllerTargets.71>
<ControllerTargets.72 Id="15914">
<LockEnvelope Value="0" />
</ControllerTargets.72>
<ControllerTargets.73 Id="15915">
<LockEnvelope Value="0" />
</ControllerTargets.73>
<ControllerTargets.74 Id="15916">
<LockEnvelope Value="0" />
</ControllerTargets.74>
<ControllerTargets.75 Id="15917">
<LockEnvelope Value="0" />
</ControllerTargets.75>
<ControllerTargets.76 Id="15918">
<LockEnvelope Value="0" />
</ControllerTargets.76>
<ControllerTargets.77 Id="15919">
<LockEnvelope Value="0" />
</ControllerTargets.77>
<ControllerTargets.78 Id="15920">
<LockEnvelope Value="0" />
</ControllerTargets.78>
<ControllerTargets.79 Id="15921">
<LockEnvelope Value="0" />
</ControllerTargets.79>
<ControllerTargets.80 Id="15922">
<LockEnvelope Value="0" />
</ControllerTargets.80>
<ControllerTargets.81 Id="15923">
<LockEnvelope Value="0" />
</ControllerTargets.81>
<ControllerTargets.82 Id="15924">
<LockEnvelope Value="0" />
</ControllerTargets.82>
<ControllerTargets.83 Id="15925">
<LockEnvelope Value="0" />
</ControllerTargets.83>
<ControllerTargets.84 Id="15926">
<LockEnvelope Value="0" />
</ControllerTargets.84>
<ControllerTargets.85 Id="15927">
<LockEnvelope Value="0" />
</ControllerTargets.85>
<ControllerTargets.86 Id="15928">
<LockEnvelope Value="0" />
</ControllerTargets.86>
<ControllerTargets.87 Id="15929">
<LockEnvelope Value="0" />
</ControllerTargets.87>
<ControllerTargets.88 Id="15930">
<LockEnvelope Value="0" />
</ControllerTargets.88>
<ControllerTargets.89 Id="15931">
<LockEnvelope Value="0" />
</ControllerTargets.89>
<ControllerTargets.90 Id="15932">
<LockEnvelope Value="0" />
</ControllerTargets.90>
<ControllerTargets.91 Id="15933">
<LockEnvelope Value="0" />
</ControllerTargets.91>
<ControllerTargets.92 Id="15934">
<LockEnvelope Value="0" />
</ControllerTargets.92>
<ControllerTargets.93 Id="15935">
<LockEnvelope Value="0" />
</ControllerTargets.93>
<ControllerTargets.94 Id="15936">
<LockEnvelope Value="0" />
</ControllerTargets.94>
<ControllerTargets.95 Id="15937">
<LockEnvelope Value="0" />
</ControllerTargets.95>
<ControllerTargets.96 Id="15938">
<LockEnvelope Value="0" />
</ControllerTargets.96>
<ControllerTargets.97 Id="15939">
<LockEnvelope Value="0" />
</ControllerTargets.97>
<ControllerTargets.98 Id="15940">
<LockEnvelope Value="0" />
</ControllerTargets.98>
<ControllerTargets.99 Id="15941">
<LockEnvelope Value="0" />
</ControllerTargets.99>
<ControllerTargets.100 Id="15942">
<LockEnvelope Value="0" />
</ControllerTargets.100>
<ControllerTargets.101 Id="15943">
<LockEnvelope Value="0" />
</ControllerTargets.101>
<ControllerTargets.102 Id="15944">
<LockEnvelope Value="0" />
</ControllerTargets.102>
<ControllerTargets.103 Id="15945">
<LockEnvelope Value="0" />
</ControllerTargets.103>
<ControllerTargets.104 Id="15946">
<LockEnvelope Value="0" />
</ControllerTargets.104>
<ControllerTargets.105 Id="15947">
<LockEnvelope Value="0" />
</ControllerTargets.105>
<ControllerTargets.106 Id="15948">
<LockEnvelope Value="0" />
</ControllerTargets.106>
<ControllerTargets.107 Id="15949">
<LockEnvelope Value="0" />
</ControllerTargets.107>
<ControllerTargets.108 Id="15950">
<LockEnvelope Value="0" />
</ControllerTargets.108>
<ControllerTargets.109 Id="15951">
<LockEnvelope Value="0" />
</ControllerTargets.109>
<ControllerTargets.110 Id="15952">
<LockEnvelope Value="0" />
</ControllerTargets.110>
<ControllerTargets.111 Id="15953">
<LockEnvelope Value="0" />
</ControllerTargets.111>
<ControllerTargets.112 Id="15954">
<LockEnvelope Value="0" />
</ControllerTargets.112>
<ControllerTargets.113 Id="15955">
<LockEnvelope Value="0" />
</ControllerTargets.113>
<ControllerTargets.114 Id="15956">
<LockEnvelope Value="0" />
</ControllerTargets.114>
<ControllerTargets.115 Id="15957">
<LockEnvelope Value="0" />
</ControllerTargets.115>
<ControllerTargets.116 Id="15958">
<LockEnvelope Value="0" />
</ControllerTargets.116>
<ControllerTargets.117 Id="15959">
<LockEnvelope Value="0" />
</ControllerTargets.117>
<ControllerTargets.118 Id="15960">
<LockEnvelope Value="0" />
</ControllerTargets.118>
<ControllerTargets.119 Id="15961">
<LockEnvelope Value="0" />
</ControllerTargets.119>
<ControllerTargets.120 Id="15962">
<LockEnvelope Value="0" />
</ControllerTargets.120>
<ControllerTargets.121 Id="15963">
<LockEnvelope Value="0" />
</ControllerTargets.121>
<ControllerTargets.122 Id="15964">
<LockEnvelope Value="0" />
</ControllerTargets.122>
<ControllerTargets.123 Id="15965">
<LockEnvelope Value="0" />
</ControllerTargets.123>
<ControllerTargets.124 Id="15966">
<LockEnvelope Value="0" />
</ControllerTargets.124>
<ControllerTargets.125 Id="15967">
<LockEnvelope Value="0" />
</ControllerTargets.125>
<ControllerTargets.126 Id="15968">
<LockEnvelope Value="0" />
</ControllerTargets.126>
<ControllerTargets.127 Id="15969">
<LockEnvelope Value="0" />
</ControllerTargets.127>
<ControllerTargets.128 Id="15970">
<LockEnvelope Value="0" />
</ControllerTargets.128>
<ControllerTargets.129 Id="15971">
<LockEnvelope Value="0" />
</ControllerTargets.129>
<ControllerTargets.130 Id="15972">
<LockEnvelope Value="0" />
</ControllerTargets.130>
</MidiControllers>
</MainSequencer>
<FreezeSequencer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="15973">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<ClipSlotList>
<ClipSlot Id="0">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="1">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="2">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="3">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="4">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="5">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="6">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="7">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
</ClipSlotList>
<MonitoringEnum Value="1" />
<Sample>
<ArrangerAutomation>
<Events />
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</ArrangerAutomation>
</Sample>
<VolumeModulationTarget Id="15974">
<LockEnvelope Value="0" />
</VolumeModulationTarget>
<TranspositionModulationTarget Id="15975">
<LockEnvelope Value="0" />
</TranspositionModulationTarget>
<GrainSizeModulationTarget Id="15976">
<LockEnvelope Value="0" />
</GrainSizeModulationTarget>
<FluxModulationTarget Id="15977">
<LockEnvelope Value="0" />
</FluxModulationTarget>
<SampleOffsetModulationTarget Id="15978">
<LockEnvelope Value="0" />
</SampleOffsetModulationTarget>
<PitchViewScrollPosition Value="-1073741824" />
<SampleOffsetModulationScrollPosition Value="-1073741824" />
<Recorder>
<IsArmed Value="false" />
<TakeCounter Value="1" />
</Recorder>
</FreezeSequencer>
<DeviceChain>
<Devices />
</DeviceChain>
</DeviceChain>
<ReWireSlaveMidiTargetId Value="0" />
</MidiTrack>
`,I=`<?xml version="1.0" encoding="UTF-8"?>
<Ableton MajorVersion="5" MinorVersion="10.0_377" SchemaChangeCount="3" Creator="Ableton Live 10.1.15" Revision="38482bc723e52fbede344f40166043c9e5f3833c">
<LiveSet>
<NextPointeeId Value="{{NEXT}}" />
<OverwriteProtectionNumber Value="2561" />
<LomId Value="0" />
<LomIdView Value="0" />
<Tracks>
<AudioTrack Id="{{TRACK}}">
<LomId Value="0" />
<LomIdView Value="0" />
<IsContentSelected Value="false" />
<EnvelopeModePreferred Value="false" />
<TrackDelay>
<Value Value="0" />
<IsValueSampleBased Value="false" />
</TrackDelay>
<Name>
<EffectiveName Value="{{NAME}}" />
<UserName Value="{{NAME}}" />
<Annotation Value="" />
<MemorizedFirstClipName Value="" />
</Name>
<ColorIndex Value="{{TRACKCOLOR}}" />
<AutomationEnvelopes>
<Envelopes />
</AutomationEnvelopes>
<TrackGroupId Value="-1" />
<TrackUnfolded Value="true" />
<DevicesListWrapper LomId="0" />
<ClipSlotsListWrapper LomId="0" />
<ViewData Value="{}" />
<SavedPlayingSlot Value="-1" />
<SavedPlayingOffset Value="0" />
<Freeze Value="false" />
<VelocityDetail Value="0" />
<NeedArrangerRefreeze Value="true" />
<PostProcessFreezeClips Value="0" />
<DeviceChain>
<AutomationLanes>
<AutomationLanes>
<AutomationLane Id="0">
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<IsContentSelected Value="false" />
<LaneHeight Value="68" />
</AutomationLane>
</AutomationLanes>
<AreAdditionalAutomationLanesFolded Value="false" />
</AutomationLanes>
<ClipEnvelopeChooserViewState>
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<PreferModulationVisible Value="false" />
</ClipEnvelopeChooserViewState>
<AudioInputRouting>
<Target Value="AudioIn/External/M0" />
<UpperDisplayString Value="Ext. In" />
<LowerDisplayString Value="1" />
</AudioInputRouting>
<MidiInputRouting>
<Target Value="MidiIn/External.All/-1" />
<UpperDisplayString Value="Ext: All Ins" />
<LowerDisplayString Value="" />
</MidiInputRouting>
<AudioOutputRouting>
<Target Value="AudioOut/Master" />
<UpperDisplayString Value="Master" />
<LowerDisplayString Value="" />
</AudioOutputRouting>
<MidiOutputRouting>
<Target Value="MidiOut/None" />
<UpperDisplayString Value="None" />
<LowerDisplayString Value="" />
</MidiOutputRouting>
<Mixer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="20288">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<Sends>
<TrackSendHolder Id="0">
<Send>
<LomId Value="0" />
<Manual Value="0.0003162277571" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="20289">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="20290">
<LockEnvelope Value="0" />
</ModulationTarget>
</Send>
<Active Value="true" />
</TrackSendHolder>
<TrackSendHolder Id="1">
<Send>
<LomId Value="0" />
<Manual Value="0.0003162277571" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="20291">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="20292">
<LockEnvelope Value="0" />
</ModulationTarget>
</Send>
<Active Value="true" />
</TrackSendHolder>
</Sends>
<Speaker>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="20293">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</Speaker>
<SoloSink Value="false" />
<PanMode Value="0" />
<Pan>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="20294">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="20295">
<LockEnvelope Value="0" />
</ModulationTarget>
</Pan>
<SplitStereoPanL>
<LomId Value="0" />
<Manual Value="-1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="20296">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="20297">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanL>
<SplitStereoPanR>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="20298">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="20299">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanR>
<Volume>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1.99526238" />
</MidiControllerRange>
<AutomationTarget Id="20300">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="20301">
<LockEnvelope Value="0" />
</ModulationTarget>
</Volume>
<ViewStateSesstionTrackWidth Value="93" />
<CrossFadeState>
<LomId Value="0" />
<Manual Value="1" />
<AutomationTarget Id="20302">
<LockEnvelope Value="0" />
</AutomationTarget>
</CrossFadeState>
<SendsListWrapper LomId="0" />
</Mixer>
<MainSequencer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="20303">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="true" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<ClipSlotList>
<ClipSlot Id="0">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="1">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="2">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="3">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="4">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="5">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="6">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="7">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
</ClipSlotList>
<MonitoringEnum Value="1" />
<Sample>
<ArrangerAutomation>
<Events>
<AudioClip Id="{{CLIP}}" Time="{{START}}">
<LomId Value="0" />
<LomIdView Value="0" />
<CurrentStart Value="{{START}}" />
<CurrentEnd Value="{{END}}" />
<Loop>
<LoopStart Value="{{START}}" />
<LoopEnd Value="{{END}}" />
<StartRelative Value="0" />
<LoopOn Value="false" />
<OutMarker Value="{{END}}" />
<HiddenLoopStart Value="{{START}}" />
<HiddenLoopEnd Value="{{END}}" />
</Loop>
<Name Value="{{CLIPNAME}}" />
<Annotation Value="" />
<ColorIndex Value="{{CLIPCOLOR}}" />
<LaunchMode Value="0" />
<LaunchQuantisation Value="0" />
<TimeSignature>
<TimeSignatures>
<RemoteableTimeSignature Id="0">
<Numerator Value="4" />
<Denominator Value="4" />
<Time Value="0" />
</RemoteableTimeSignature>
</TimeSignatures>
</TimeSignature>
<Envelopes>
<Envelopes />
</Envelopes>
<ScrollerTimePreserver>
<LeftTime Value="0" />
<RightTime Value="0" />
</ScrollerTimePreserver>
<TimeSelection>
<AnchorTime Value="0" />
<OtherTime Value="0" />
</TimeSelection>
<Legato Value="false" />
<Ram Value="false" />
<GrooveSettings>
<GrooveId Value="-1" />
</GrooveSettings>
<Disabled Value="false" />
<VelocityAmount Value="0" />
<FollowTime Value="4" />
<FollowActionA Value="0" />
<FollowActionB Value="0" />
<FollowChanceA Value="1" />
<FollowChanceB Value="0" />
<Grid>
<FixedNumerator Value="1" />
<FixedDenominator Value="16" />
<GridIntervalPixel Value="20" />
<Ntoles Value="2" />
<SnapToGrid Value="true" />
<Fixed Value="false" />
</Grid>
<FreezeStart Value="0" />
<FreezeEnd Value="0" />
<IsWarped Value="true" />
<SampleRef>
<FileRef>
<HasRelativePath Value="true" />
<RelativePathType Value="3" />
<RelativePath>
<RelativePathElement Id="0" Dir="Samples" />
<RelativePathElement Id="1" Dir="Imported" />
</RelativePath>
<Name Value="{{FILE}}" />
<Type Value="2" />
<Data />
<RefersToFolder Value="false" />
<SearchHint>
<PathHint />
<FileSize Value="0" />
<Crc Value="0" />
<MaxCrcSize Value="0" />
<HasExtendedInfo Value="false" />
</SearchHint>
<LivePackName Value="" />
<LivePackId Value="" />
</FileRef>
<LastModDate Value="{{DATE}}" />
<SourceContext />
<SampleUsageHint Value="0" />
<DefaultDuration Value="{{FRAMES}}" />
<DefaultSampleRate Value="{{RATE}}" />
</SampleRef>
<Onsets>
<UserOnsets />
<HasUserOnsets Value="false" />
</Onsets>
<WarpMode Value="0" />
<GranularityTones Value="30" />
<GranularityTexture Value="65" />
<FluctuationTexture Value="25" />
<TransientResolution Value="6" />
<TransientLoopMode Value="2" />
<TransientEnvelope Value="100" />
<ComplexProFormants Value="100" />
<ComplexProEnvelope Value="128" />
<Sync Value="true" />
<HiQ Value="true" />
<Fade Value="false" />
<Fades>
<FadeInLength Value="0" />
<FadeOutLength Value="0" />
<ClipFadesAreInitialized Value="true" />
<CrossfadeInState Value="0" />
<FadeInCurveSkew Value="0" />
<FadeInCurveSlope Value="0" />
<FadeOutCurveSkew Value="0" />
<FadeOutCurveSlope Value="0" />
<IsDefaultFadeIn Value="true" />
<IsDefaultFadeOut Value="true" />
</Fades>
<PitchCoarse Value="0" />
<PitchFine Value="0" />
<SampleVolume Value="1" />
<MarkerDensity Value="2" />
<AutoWarpTolerance Value="4" />
<WarpMarkers>
<WarpMarker Id="0" SecTime="0" BeatTime="0" />
<WarpMarker Id="1" SecTime="{{MARKER}}" BeatTime="0.03125" />
</WarpMarkers>
<SavedWarpMarkersForStretched />
<MarkersGenerated Value="false" />
<IsSongTempoMaster Value="false" />
</AudioClip>
</Events>
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</ArrangerAutomation>
</Sample>
<VolumeModulationTarget Id="20304">
<LockEnvelope Value="0" />
</VolumeModulationTarget>
<TranspositionModulationTarget Id="20305">
<LockEnvelope Value="0" />
</TranspositionModulationTarget>
<GrainSizeModulationTarget Id="20306">
<LockEnvelope Value="0" />
</GrainSizeModulationTarget>
<FluxModulationTarget Id="20307">
<LockEnvelope Value="0" />
</FluxModulationTarget>
<SampleOffsetModulationTarget Id="20308">
<LockEnvelope Value="0" />
</SampleOffsetModulationTarget>
<PitchViewScrollPosition Value="-1073741824" />
<SampleOffsetModulationScrollPosition Value="-1073741824" />
<Recorder>
<IsArmed Value="false" />
<TakeCounter Value="0" />
</Recorder>
</MainSequencer>
<FreezeSequencer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="20309">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="true" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<ClipSlotList>
<ClipSlot Id="0">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="1">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="2">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="3">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="4">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="5">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="6">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
<ClipSlot Id="7">
<LomId Value="0" />
<ClipSlot>
<Value />
</ClipSlot>
<HasStop Value="true" />
<NeedRefreeze Value="true" />
</ClipSlot>
</ClipSlotList>
<MonitoringEnum Value="1" />
<Sample>
<ArrangerAutomation>
<Events />
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</ArrangerAutomation>
</Sample>
<VolumeModulationTarget Id="20310">
<LockEnvelope Value="0" />
</VolumeModulationTarget>
<TranspositionModulationTarget Id="20311">
<LockEnvelope Value="0" />
</TranspositionModulationTarget>
<GrainSizeModulationTarget Id="20312">
<LockEnvelope Value="0" />
</GrainSizeModulationTarget>
<FluxModulationTarget Id="20313">
<LockEnvelope Value="0" />
</FluxModulationTarget>
<SampleOffsetModulationTarget Id="20314">
<LockEnvelope Value="0" />
</SampleOffsetModulationTarget>
<PitchViewScrollPosition Value="-1073741824" />
<SampleOffsetModulationScrollPosition Value="-1073741824" />
<Recorder>
<IsArmed Value="false" />
<TakeCounter Value="1" />
</Recorder>
</FreezeSequencer>
<DeviceChain>
<Devices />
</DeviceChain>
</DeviceChain>
</AudioTrack>
<ReturnTrack Id="2">
<LomId Value="0" />
<LomIdView Value="0" />
<IsContentSelected Value="false" />
<EnvelopeModePreferred Value="false" />
<TrackDelay>
<Value Value="0" />
<IsValueSampleBased Value="false" />
</TrackDelay>
<Name>
<EffectiveName Value="A-Reverb" />
<UserName Value="" />
<Annotation Value="" />
<MemorizedFirstClipName Value="" />
</Name>
<ColorIndex Value="142" />
<AutomationEnvelopes>
<Envelopes />
</AutomationEnvelopes>
<TrackGroupId Value="-1" />
<TrackUnfolded Value="false" />
<DevicesListWrapper LomId="0" />
<ClipSlotsListWrapper LomId="0" />
<ViewData Value="{}" />
<DeviceChain>
<AutomationLanes>
<AutomationLanes>
<AutomationLane Id="0">
<SelectedDevice Value="2" />
<SelectedEnvelope Value="2" />
<IsContentSelected Value="false" />
<LaneHeight Value="85" />
</AutomationLane>
</AutomationLanes>
<AreAdditionalAutomationLanesFolded Value="false" />
</AutomationLanes>
<ClipEnvelopeChooserViewState>
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<PreferModulationVisible Value="false" />
</ClipEnvelopeChooserViewState>
<AudioInputRouting>
<Target Value="AudioIn/External/S0" />
<UpperDisplayString Value="Ext. In" />
<LowerDisplayString Value="1/2" />
</AudioInputRouting>
<MidiInputRouting>
<Target Value="MidiIn/External.All/-1" />
<UpperDisplayString Value="Ext: All Ins" />
<LowerDisplayString Value="" />
</MidiInputRouting>
<AudioOutputRouting>
<Target Value="AudioOut/Master" />
<UpperDisplayString Value="Master" />
<LowerDisplayString Value="" />
</AudioOutputRouting>
<MidiOutputRouting>
<Target Value="MidiOut/None" />
<UpperDisplayString Value="None" />
<LowerDisplayString Value="" />
</MidiOutputRouting>
<Mixer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="484">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="2" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<Sends>
<TrackSendHolder Id="0">
<Send>
<LomId Value="0" />
<Manual Value="0.0003162277571" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="501">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="502">
<LockEnvelope Value="0" />
</ModulationTarget>
</Send>
<Active Value="false" />
</TrackSendHolder>
<TrackSendHolder Id="1">
<Send>
<LomId Value="0" />
<Manual Value="0.0003162277571" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="522">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="523">
<LockEnvelope Value="0" />
</ModulationTarget>
</Send>
<Active Value="false" />
</TrackSendHolder>
</Sends>
<Speaker>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="485">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</Speaker>
<SoloSink Value="false" />
<PanMode Value="0" />
<Pan>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="486">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="487">
<LockEnvelope Value="0" />
</ModulationTarget>
</Pan>
<SplitStereoPanL>
<LomId Value="0" />
<Manual Value="-1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16167">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16168">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanL>
<SplitStereoPanR>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16169">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16170">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanR>
<Volume>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1.99526238" />
</MidiControllerRange>
<AutomationTarget Id="488">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="489">
<LockEnvelope Value="0" />
</ModulationTarget>
</Volume>
<ViewStateSesstionTrackWidth Value="93" />
<CrossFadeState>
<LomId Value="0" />
<Manual Value="1" />
<AutomationTarget Id="490">
<LockEnvelope Value="0" />
</AutomationTarget>
</CrossFadeState>
<SendsListWrapper LomId="0" />
</Mixer>
<DeviceChain>
<Devices>
<Reverb Id="2">
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="19085">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<OverwriteProtectionNumber Value="2561" />
<PreDelay>
<LomId Value="0" />
<Manual Value="2.5" />
<MidiControllerRange>
<Min Value="0.5" />
<Max Value="250" />
</MidiControllerRange>
<AutomationTarget Id="19086">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19087">
<LockEnvelope Value="0" />
</ModulationTarget>
</PreDelay>
<BandHighOn>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="19088">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</BandHighOn>
<BandLowOn>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="19089">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</BandLowOn>
<BandFreq>
<LomId Value="0" />
<Manual Value="829.999939" />
<MidiControllerRange>
<Min Value="50" />
<Max Value="18000" />
</MidiControllerRange>
<AutomationTarget Id="19090">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19091">
<LockEnvelope Value="0" />
</ModulationTarget>
</BandFreq>
<BandWidth>
<LomId Value="0" />
<Manual Value="5.8499999" />
<MidiControllerRange>
<Min Value="0.5" />
<Max Value="9" />
</MidiControllerRange>
<AutomationTarget Id="19092">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19093">
<LockEnvelope Value="0" />
</ModulationTarget>
</BandWidth>
<SpinOn>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="19094">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</SpinOn>
<EarlyReflectModFreq>
<LomId Value="0" />
<Manual Value="0.2535530031" />
<MidiControllerRange>
<Min Value="0.07400000095" />
<Max Value="1.29999995" />
</MidiControllerRange>
<AutomationTarget Id="19095">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19096">
<LockEnvelope Value="0" />
</ModulationTarget>
</EarlyReflectModFreq>
<EarlyReflectModDepth>
<LomId Value="0" />
<Manual Value="3" />
<MidiControllerRange>
<Min Value="2" />
<Max Value="55" />
</MidiControllerRange>
<AutomationTarget Id="19097">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19098">
<LockEnvelope Value="0" />
</ModulationTarget>
</EarlyReflectModDepth>
<DiffuseDelay>
<LomId Value="0" />
<Manual Value="0.5" />
<MidiControllerRange>
<Min Value="0" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="19099">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19100">
<LockEnvelope Value="0" />
</ModulationTarget>
</DiffuseDelay>
<ShelfHighOn>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="19101">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</ShelfHighOn>
<ShelfHiFreq>
<LomId Value="0" />
<Manual Value="4500.00049" />
<MidiControllerRange>
<Min Value="20" />
<Max Value="16000" />
</MidiControllerRange>
<AutomationTarget Id="19102">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19103">
<LockEnvelope Value="0" />
</ModulationTarget>
</ShelfHiFreq>
<ShelfHiGain>
<LomId Value="0" />
<Manual Value="0.6999999881" />
<MidiControllerRange>
<Min Value="0.200000003" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="19104">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19105">
<LockEnvelope Value="0" />
</ModulationTarget>
</ShelfHiGain>
<ShelfLowOn>
<LomId Value="0" />
<Manual Value="false" />
<AutomationTarget Id="19106">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</ShelfLowOn>
<ShelfLoFreq>
<LomId Value="0" />
<Manual Value="90" />
<MidiControllerRange>
<Min Value="20" />
<Max Value="15000" />
</MidiControllerRange>
<AutomationTarget Id="19107">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19108">
<LockEnvelope Value="0" />
</ModulationTarget>
</ShelfLoFreq>
<ShelfLoGain>
<LomId Value="0" />
<Manual Value="0.75" />
<MidiControllerRange>
<Min Value="0.200000003" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="19109">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19110">
<LockEnvelope Value="0" />
</ModulationTarget>
</ShelfLoGain>
<ChorusOn>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="19111">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</ChorusOn>
<SizeModFreq>
<LomId Value="0" />
<Manual Value="0.01999999955" />
<MidiControllerRange>
<Min Value="0.009999999776" />
<Max Value="8" />
</MidiControllerRange>
<AutomationTarget Id="19112">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19113">
<LockEnvelope Value="0" />
</ModulationTarget>
</SizeModFreq>
<SizeModDepth>
<LomId Value="0" />
<Manual Value="0.01999999955" />
<MidiControllerRange>
<Min Value="0.009999999776" />
<Max Value="4" />
</MidiControllerRange>
<AutomationTarget Id="19114">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19115">
<LockEnvelope Value="0" />
</ModulationTarget>
</SizeModDepth>
<DecayTime>
<LomId Value="0" />
<Manual Value="2500" />
<MidiControllerRange>
<Min Value="200" />
<Max Value="60000" />
</MidiControllerRange>
<AutomationTarget Id="19116">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19117">
<LockEnvelope Value="0" />
</ModulationTarget>
</DecayTime>
<AllPassGain>
<LomId Value="0" />
<Manual Value="0.6000000238" />
<MidiControllerRange>
<Min Value="0.001000000047" />
<Max Value="0.9599999785" />
</MidiControllerRange>
<AutomationTarget Id="19118">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19119">
<LockEnvelope Value="0" />
</ModulationTarget>
</AllPassGain>
<AllPassSize>
<LomId Value="0" />
<Manual Value="0.400000006" />
<MidiControllerRange>
<Min Value="0.05000000075" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="19120">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19121">
<LockEnvelope Value="0" />
</ModulationTarget>
</AllPassSize>
<FreezeOn>
<LomId Value="0" />
<Manual Value="false" />
<AutomationTarget Id="19122">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</FreezeOn>
<FlatOn>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="19123">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</FlatOn>
<CutOn>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="19124">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</CutOn>
<RoomSize>
<LomId Value="0" />
<Manual Value="100.000008" />
<MidiControllerRange>
<Min Value="0.2220000029" />
<Max Value="500" />
</MidiControllerRange>
<AutomationTarget Id="19125">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19126">
<LockEnvelope Value="0" />
</ModulationTarget>
</RoomSize>
<StereoSeparation>
<LomId Value="0" />
<Manual Value="100" />
<MidiControllerRange>
<Min Value="0" />
<Max Value="120" />
</MidiControllerRange>
<AutomationTarget Id="19127">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19128">
<LockEnvelope Value="0" />
</ModulationTarget>
</StereoSeparation>
<StereoSeparationOnDrySignal Value="false" />
<RoomType>
<LomId Value="0" />
<Manual Value="2" />
<AutomationTarget Id="19129">
<LockEnvelope Value="0" />
</AutomationTarget>
</RoomType>
<MixReflect>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0.02999999933" />
<Max Value="1.99530005" />
</MidiControllerRange>
<AutomationTarget Id="19130">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19131">
<LockEnvelope Value="0" />
</ModulationTarget>
</MixReflect>
<MixDiffuse>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0.02999999933" />
<Max Value="1.99530005" />
</MidiControllerRange>
<AutomationTarget Id="19132">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19133">
<LockEnvelope Value="0" />
</ModulationTarget>
</MixDiffuse>
<MixDirect>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="19134">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="19135">
<LockEnvelope Value="0" />
</ModulationTarget>
</MixDirect>
</Reverb>
</Devices>
</DeviceChain>
<FreezeSequencer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="491">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<ClipSlotList />
<MonitoringEnum Value="1" />
<Sample>
<ArrangerAutomation>
<Events />
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</ArrangerAutomation>
</Sample>
<VolumeModulationTarget Id="492">
<LockEnvelope Value="0" />
</VolumeModulationTarget>
<TranspositionModulationTarget Id="493">
<LockEnvelope Value="0" />
</TranspositionModulationTarget>
<GrainSizeModulationTarget Id="494">
<LockEnvelope Value="0" />
</GrainSizeModulationTarget>
<FluxModulationTarget Id="495">
<LockEnvelope Value="0" />
</FluxModulationTarget>
<SampleOffsetModulationTarget Id="496">
<LockEnvelope Value="0" />
</SampleOffsetModulationTarget>
<PitchViewScrollPosition Value="-1073741824" />
<SampleOffsetModulationScrollPosition Value="-1073741824" />
<Recorder>
<IsArmed Value="false" />
<TakeCounter Value="1" />
</Recorder>
</FreezeSequencer>
</DeviceChain>
</ReturnTrack>
<ReturnTrack Id="3">
<LomId Value="0" />
<LomIdView Value="0" />
<IsContentSelected Value="false" />
<EnvelopeModePreferred Value="false" />
<TrackDelay>
<Value Value="0" />
<IsValueSampleBased Value="false" />
</TrackDelay>
<Name>
<EffectiveName Value="B-Delay" />
<UserName Value="" />
<Annotation Value="" />
<MemorizedFirstClipName Value="" />
</Name>
<ColorIndex Value="143" />
<AutomationEnvelopes>
<Envelopes />
</AutomationEnvelopes>
<TrackGroupId Value="-1" />
<TrackUnfolded Value="false" />
<DevicesListWrapper LomId="0" />
<ClipSlotsListWrapper LomId="0" />
<ViewData Value="{}" />
<DeviceChain>
<AutomationLanes>
<AutomationLanes>
<AutomationLane Id="0">
<SelectedDevice Value="1" />
<SelectedEnvelope Value="1" />
<IsContentSelected Value="false" />
<LaneHeight Value="85" />
</AutomationLane>
</AutomationLanes>
<AreAdditionalAutomationLanesFolded Value="false" />
</AutomationLanes>
<ClipEnvelopeChooserViewState>
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<PreferModulationVisible Value="false" />
</ClipEnvelopeChooserViewState>
<AudioInputRouting>
<Target Value="AudioIn/External/S0" />
<UpperDisplayString Value="Ext. In" />
<LowerDisplayString Value="1/2" />
</AudioInputRouting>
<MidiInputRouting>
<Target Value="MidiIn/External.All/-1" />
<UpperDisplayString Value="Ext: All Ins" />
<LowerDisplayString Value="" />
</MidiInputRouting>
<AudioOutputRouting>
<Target Value="AudioOut/Master" />
<UpperDisplayString Value="Master" />
<LowerDisplayString Value="" />
</AudioOutputRouting>
<MidiOutputRouting>
<Target Value="MidiOut/None" />
<UpperDisplayString Value="None" />
<LowerDisplayString Value="" />
</MidiOutputRouting>
<Mixer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="503">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<Sends>
<TrackSendHolder Id="0">
<Send>
<LomId Value="0" />
<Manual Value="0.0003162277571" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="504">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="505">
<LockEnvelope Value="0" />
</ModulationTarget>
</Send>
<Active Value="false" />
</TrackSendHolder>
<TrackSendHolder Id="1">
<Send>
<LomId Value="0" />
<Manual Value="0.0003162277571" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="524">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="525">
<LockEnvelope Value="0" />
</ModulationTarget>
</Send>
<Active Value="false" />
</TrackSendHolder>
</Sends>
<Speaker>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="506">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</Speaker>
<SoloSink Value="false" />
<PanMode Value="0" />
<Pan>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="507">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="508">
<LockEnvelope Value="0" />
</ModulationTarget>
</Pan>
<SplitStereoPanL>
<LomId Value="0" />
<Manual Value="-1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16171">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16172">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanL>
<SplitStereoPanR>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16173">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16174">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanR>
<Volume>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1.99526238" />
</MidiControllerRange>
<AutomationTarget Id="509">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="510">
<LockEnvelope Value="0" />
</ModulationTarget>
</Volume>
<ViewStateSesstionTrackWidth Value="93" />
<CrossFadeState>
<LomId Value="0" />
<Manual Value="1" />
<AutomationTarget Id="511">
<LockEnvelope Value="0" />
</AutomationTarget>
</CrossFadeState>
<SendsListWrapper LomId="0" />
</Mixer>
<DeviceChain>
<Devices>
<Delay Id="7">
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="10578">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="1" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="true" />
<UserName Value="Delay" />
<Annotation Value="" />
<SourceContext>
<Value>
<BranchSourceContext Id="0">
<OriginalFileRef>
<FileRef Id="0">
<HasRelativePath Value="true" />
<RelativePathType Value="5" />
<RelativePath>
<RelativePathElement Id="9" Dir="Devices" />
<RelativePathElement Id="10" Dir="Audio Effects" />
<RelativePathElement Id="11" Dir="Simple Delay" />
</RelativePath>
<Name Value="Dotted Eighth Note.adv" />
<Type Value="2" />
<Data />
<RefersToFolder Value="false" />
<SearchHint>
<PathHint />
<FileSize Value="0" />
<Crc Value="0" />
<MaxCrcSize Value="0" />
<HasExtendedInfo Value="false" />
</SearchHint>
<LivePackName Value="Core Library" />
<LivePackId Value="www.ableton.com/0" />
</FileRef>
</OriginalFileRef>
<BrowserContentPath Value="query:AudioFx#Simple%20Delay:Dotted%20Eighth%20Note.adv" />
<PresetRef>
<FilePresetRef Id="0">
<FileRef>
<HasRelativePath Value="true" />
<RelativePathType Value="5" />
<RelativePath>
<RelativePathElement Id="9" Dir="Devices" />
<RelativePathElement Id="10" Dir="Audio Effects" />
<RelativePathElement Id="11" Dir="Simple Delay" />
</RelativePath>
<Name Value="Dotted Eighth Note.adv" />
<Type Value="2" />
<Data />
<RefersToFolder Value="false" />
<SearchHint>
<PathHint />
<FileSize Value="0" />
<Crc Value="0" />
<MaxCrcSize Value="0" />
<HasExtendedInfo Value="false" />
</SearchHint>
<LivePackName Value="Core Library" />
<LivePackId Value="www.ableton.com/0" />
</FileRef>
</FilePresetRef>
</PresetRef>
<BranchDeviceId Value="device:ableton:audiofx:CrossDelay?n=Simple%20Delay" />
</BranchSourceContext>
</Value>
</SourceContext>
<OverwriteProtectionNumber Value="2561" />
<DelayLine_SmoothingMode>
<LomId Value="0" />
<Manual Value="0" />
<AutomationTarget Id="17335">
<LockEnvelope Value="0" />
</AutomationTarget>
</DelayLine_SmoothingMode>
<DelayLine_Link>
<LomId Value="0" />
<Manual Value="false" />
<AutomationTarget Id="10579">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</DelayLine_Link>
<DelayLine_PingPong>
<LomId Value="0" />
<Manual Value="false" />
<AutomationTarget Id="17336">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</DelayLine_PingPong>
<DelayLine_SyncL>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="10580">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</DelayLine_SyncL>
<DelayLine_SyncR>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="10586">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</DelayLine_SyncR>
<DelayLine_TimeL>
<LomId Value="0" />
<Manual Value="0.02209999785" />
<MidiControllerRange>
<Min Value="0.001000000047" />
<Max Value="5" />
</MidiControllerRange>
<AutomationTarget Id="17337">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17338">
<LockEnvelope Value="0" />
</ModulationTarget>
</DelayLine_TimeL>
<DelayLine_TimeR>
<LomId Value="0" />
<Manual Value="0.02289999276" />
<MidiControllerRange>
<Min Value="0.001000000047" />
<Max Value="5" />
</MidiControllerRange>
<AutomationTarget Id="17339">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17340">
<LockEnvelope Value="0" />
</ModulationTarget>
</DelayLine_TimeR>
<DelayLine_SimpleDelayTimeL>
<LomId Value="0" />
<Manual Value="22.1000004" />
<MidiControllerRange>
<Min Value="1" />
<Max Value="300" />
</MidiControllerRange>
<AutomationTarget Id="10584">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="10585">
<LockEnvelope Value="0" />
</ModulationTarget>
</DelayLine_SimpleDelayTimeL>
<DelayLine_SimpleDelayTimeR>
<LomId Value="0" />
<Manual Value="22.8999996" />
<MidiControllerRange>
<Min Value="1" />
<Max Value="300" />
</MidiControllerRange>
<AutomationTarget Id="10590">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="10591">
<LockEnvelope Value="0" />
</ModulationTarget>
</DelayLine_SimpleDelayTimeR>
<DelayLine_PingPongDelayTimeL>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="1" />
<Max Value="999" />
</MidiControllerRange>
<AutomationTarget Id="17341">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17342">
<LockEnvelope Value="0" />
</ModulationTarget>
</DelayLine_PingPongDelayTimeL>
<DelayLine_PingPongDelayTimeR>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="1" />
<Max Value="999" />
</MidiControllerRange>
<AutomationTarget Id="17343">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17344">
<LockEnvelope Value="0" />
</ModulationTarget>
</DelayLine_PingPongDelayTimeR>
<DelayLine_SyncedSixteenthL>
<LomId Value="0" />
<Manual Value="2" />
<AutomationTarget Id="10581">
<LockEnvelope Value="0" />
</AutomationTarget>
</DelayLine_SyncedSixteenthL>
<DelayLine_SyncedSixteenthR>
<LomId Value="0" />
<Manual Value="2" />
<AutomationTarget Id="10587">
<LockEnvelope Value="0" />
</AutomationTarget>
</DelayLine_SyncedSixteenthR>
<DelayLine_OffsetL>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-0.3330000043" />
<Max Value="0.3330000043" />
</MidiControllerRange>
<AutomationTarget Id="10582">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="10583">
<LockEnvelope Value="0" />
</ModulationTarget>
</DelayLine_OffsetL>
<DelayLine_OffsetR>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-0.3330000043" />
<Max Value="0.3330000043" />
</MidiControllerRange>
<AutomationTarget Id="10588">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="10589">
<LockEnvelope Value="0" />
</ModulationTarget>
</DelayLine_OffsetR>
<DelayLine_CompatibilityMode Value="0" />
<Feedback>
<LomId Value="0" />
<Manual Value="0.2099999934" />
<MidiControllerRange>
<Min Value="0" />
<Max Value="0.9499999881" />
</MidiControllerRange>
<AutomationTarget Id="10592">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="10593">
<LockEnvelope Value="0" />
</ModulationTarget>
</Feedback>
<Freeze>
<LomId Value="0" />
<Manual Value="false" />
<AutomationTarget Id="17345">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</Freeze>
<Filter_On>
<LomId Value="0" />
<Manual Value="false" />
<AutomationTarget Id="17346">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</Filter_On>
<Filter_Frequency>
<LomId Value="0" />
<Manual Value="999.999878" />
<MidiControllerRange>
<Min Value="49.9999962" />
<Max Value="18000.0059" />
</MidiControllerRange>
<AutomationTarget Id="17347">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17348">
<LockEnvelope Value="0" />
</ModulationTarget>
</Filter_Frequency>
<Filter_Bandwidth>
<LomId Value="0" />
<Manual Value="8" />
<MidiControllerRange>
<Min Value="0.5" />
<Max Value="9" />
</MidiControllerRange>
<AutomationTarget Id="17349">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17350">
<LockEnvelope Value="0" />
</ModulationTarget>
</Filter_Bandwidth>
<Modulation_Frequency>
<LomId Value="0" />
<Manual Value="0.5" />
<MidiControllerRange>
<Min Value="0.01000000071" />
<Max Value="39.9999962" />
</MidiControllerRange>
<AutomationTarget Id="17351">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17352">
<LockEnvelope Value="0" />
</ModulationTarget>
</Modulation_Frequency>
<Modulation_AmountTime>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="0" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="17353">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17354">
<LockEnvelope Value="0" />
</ModulationTarget>
</Modulation_AmountTime>
<Modulation_AmountFilter>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="0" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="17355">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="17356">
<LockEnvelope Value="0" />
</ModulationTarget>
</Modulation_AmountFilter>
<DryWet>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="10594">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="10595">
<LockEnvelope Value="0" />
</ModulationTarget>
</DryWet>
<DryWetMode Value="1" />
</Delay>
</Devices>
</DeviceChain>
<FreezeSequencer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="512">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<ClipSlotList />
<MonitoringEnum Value="1" />
<Sample>
<ArrangerAutomation>
<Events />
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</ArrangerAutomation>
</Sample>
<VolumeModulationTarget Id="513">
<LockEnvelope Value="0" />
</VolumeModulationTarget>
<TranspositionModulationTarget Id="514">
<LockEnvelope Value="0" />
</TranspositionModulationTarget>
<GrainSizeModulationTarget Id="515">
<LockEnvelope Value="0" />
</GrainSizeModulationTarget>
<FluxModulationTarget Id="516">
<LockEnvelope Value="0" />
</FluxModulationTarget>
<SampleOffsetModulationTarget Id="517">
<LockEnvelope Value="0" />
</SampleOffsetModulationTarget>
<PitchViewScrollPosition Value="-1073741824" />
<SampleOffsetModulationScrollPosition Value="-1073741824" />
<Recorder>
<IsArmed Value="false" />
<TakeCounter Value="1" />
</Recorder>
</FreezeSequencer>
</DeviceChain>
</ReturnTrack>
</Tracks>
<MasterTrack>
<LomId Value="0" />
<LomIdView Value="0" />
<IsContentSelected Value="false" />
<EnvelopeModePreferred Value="false" />
<TrackDelay>
<Value Value="0" />
<IsValueSampleBased Value="false" />
</TrackDelay>
<Name>
<EffectiveName Value="Master" />
<UserName Value="" />
<Annotation Value="" />
<MemorizedFirstClipName Value="" />
</Name>
<ColorIndex Value="166" />
<AutomationEnvelopes>
<Envelopes>
<AutomationEnvelope Id="0">
<EnvelopeTarget>
<PointeeId Value="10" />
</EnvelopeTarget>
<Automation>
<Events>
<EnumEvent Id="0" Time="-63072000" Value="201" />
</Events>
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</Automation>
</AutomationEnvelope>
<AutomationEnvelope Id="1">
<EnvelopeTarget>
<PointeeId Value="8" />
</EnvelopeTarget>
<Automation>
<Events>
<FloatEvent Id="0" Time="-63072000" Value="{{BPM}}" />
</Events>
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</Automation>
</AutomationEnvelope>
</Envelopes>
</AutomationEnvelopes>
<TrackGroupId Value="-1" />
<TrackUnfolded Value="false" />
<DevicesListWrapper LomId="0" />
<ClipSlotsListWrapper LomId="0" />
<ViewData Value="{}" />
<DeviceChain>
<AutomationLanes>
<AutomationLanes>
<AutomationLane Id="0">
<SelectedDevice Value="1" />
<SelectedEnvelope Value="2" />
<IsContentSelected Value="false" />
<LaneHeight Value="85" />
</AutomationLane>
</AutomationLanes>
<AreAdditionalAutomationLanesFolded Value="false" />
</AutomationLanes>
<ClipEnvelopeChooserViewState>
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<PreferModulationVisible Value="false" />
</ClipEnvelopeChooserViewState>
<AudioInputRouting>
<Target Value="AudioIn/External/S0" />
<UpperDisplayString Value="Ext. In" />
<LowerDisplayString Value="1/2" />
</AudioInputRouting>
<MidiInputRouting>
<Target Value="MidiIn/External.All/-1" />
<UpperDisplayString Value="Ext: All Ins" />
<LowerDisplayString Value="" />
</MidiInputRouting>
<AudioOutputRouting>
<Target Value="AudioOut/External/S0" />
<UpperDisplayString Value="Ext. Out" />
<LowerDisplayString Value="1/2" />
</AudioOutputRouting>
<MidiOutputRouting>
<Target Value="MidiOut/None" />
<UpperDisplayString Value="None" />
<LowerDisplayString Value="" />
</MidiOutputRouting>
<Mixer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="1">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="2" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<Sends />
<Speaker>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="2">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</Speaker>
<SoloSink Value="false" />
<PanMode Value="0" />
<Pan>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="3">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="4">
<LockEnvelope Value="0" />
</ModulationTarget>
</Pan>
<SplitStereoPanL>
<LomId Value="0" />
<Manual Value="-1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16175">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16176">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanL>
<SplitStereoPanR>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16177">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16178">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanR>
<Volume>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1.99526238" />
</MidiControllerRange>
<AutomationTarget Id="5">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="6">
<LockEnvelope Value="0" />
</ModulationTarget>
</Volume>
<ViewStateSesstionTrackWidth Value="93" />
<CrossFadeState>
<LomId Value="0" />
<Manual Value="1" />
<AutomationTarget Id="7">
<LockEnvelope Value="0" />
</AutomationTarget>
</CrossFadeState>
<SendsListWrapper LomId="0" />
<Tempo>
<LomId Value="0" />
<Manual Value="{{BPM}}" />
<MidiControllerRange>
<Min Value="60" />
<Max Value="200" />
</MidiControllerRange>
<AutomationTarget Id="8">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="9">
<LockEnvelope Value="0" />
</ModulationTarget>
</Tempo>
<TimeSignature>
<LomId Value="0" />
<Manual Value="201" />
<AutomationTarget Id="10">
<LockEnvelope Value="0" />
</AutomationTarget>
</TimeSignature>
<GlobalGrooveAmount>
<LomId Value="0" />
<Manual Value="100" />
<MidiControllerRange>
<Min Value="0" />
<Max Value="131.25" />
</MidiControllerRange>
<AutomationTarget Id="11">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="12">
<LockEnvelope Value="0" />
</ModulationTarget>
</GlobalGrooveAmount>
<CrossFade>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="13">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="14">
<LockEnvelope Value="0" />
</ModulationTarget>
</CrossFade>
<TempoAutomationViewBottom Value="60" />
<TempoAutomationViewTop Value="200" />
</Mixer>
<FreezeSequencer>
<AudioSequencer Id="0">
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="15">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<ClipSlotList />
<MonitoringEnum Value="1" />
<Sample>
<ArrangerAutomation>
<Events />
<AutomationTransformViewState>
<IsTransformPending Value="false" />
<TimeAndValueTransforms />
</AutomationTransformViewState>
</ArrangerAutomation>
</Sample>
<VolumeModulationTarget Id="16">
<LockEnvelope Value="0" />
</VolumeModulationTarget>
<TranspositionModulationTarget Id="17">
<LockEnvelope Value="0" />
</TranspositionModulationTarget>
<GrainSizeModulationTarget Id="18">
<LockEnvelope Value="0" />
</GrainSizeModulationTarget>
<FluxModulationTarget Id="19">
<LockEnvelope Value="0" />
</FluxModulationTarget>
<SampleOffsetModulationTarget Id="20">
<LockEnvelope Value="0" />
</SampleOffsetModulationTarget>
<PitchViewScrollPosition Value="-1073741824" />
<SampleOffsetModulationScrollPosition Value="-1073741824" />
<Recorder>
<IsArmed Value="false" />
<TakeCounter Value="1" />
</Recorder>
</AudioSequencer>
</FreezeSequencer>
<DeviceChain>
<Devices />
</DeviceChain>
</DeviceChain>
</MasterTrack>
<PreHearTrack>
<LomId Value="0" />
<LomIdView Value="0" />
<IsContentSelected Value="false" />
<EnvelopeModePreferred Value="false" />
<TrackDelay>
<Value Value="0" />
<IsValueSampleBased Value="false" />
</TrackDelay>
<Name>
<EffectiveName Value="Master" />
<UserName Value="" />
<Annotation Value="" />
<MemorizedFirstClipName Value="" />
</Name>
<ColorIndex Value="0" />
<AutomationEnvelopes>
<Envelopes />
</AutomationEnvelopes>
<TrackGroupId Value="-1" />
<TrackUnfolded Value="false" />
<DevicesListWrapper LomId="0" />
<ClipSlotsListWrapper LomId="0" />
<ViewData Value="{}" />
<DeviceChain>
<AutomationLanes>
<AutomationLanes>
<AutomationLane Id="0">
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<IsContentSelected Value="false" />
<LaneHeight Value="85" />
</AutomationLane>
</AutomationLanes>
<AreAdditionalAutomationLanesFolded Value="false" />
</AutomationLanes>
<ClipEnvelopeChooserViewState>
<SelectedDevice Value="0" />
<SelectedEnvelope Value="0" />
<PreferModulationVisible Value="false" />
</ClipEnvelopeChooserViewState>
<AudioInputRouting>
<Target Value="AudioIn/External/S0" />
<UpperDisplayString Value="Ext. In" />
<LowerDisplayString Value="1/2" />
</AudioInputRouting>
<MidiInputRouting>
<Target Value="MidiIn/External.All/-1" />
<UpperDisplayString Value="Ext: All Ins" />
<LowerDisplayString Value="" />
</MidiInputRouting>
<AudioOutputRouting>
<Target Value="AudioOut/External/S0" />
<UpperDisplayString Value="Ext. Out" />
<LowerDisplayString Value="1/2" />
</AudioOutputRouting>
<MidiOutputRouting>
<Target Value="MidiOut/None" />
<UpperDisplayString Value="None" />
<LowerDisplayString Value="" />
</MidiOutputRouting>
<Mixer>
<LomId Value="0" />
<LomIdView Value="0" />
<IsExpanded Value="true" />
<On>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="21">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</On>
<ParametersListWrapper LomId="0" />
<LastSelectedTimeableIndex Value="0" />
<LastSelectedClipEnvelopeIndex Value="0" />
<LastPresetRef>
<Value />
</LastPresetRef>
<LockedScripts />
<IsFolded Value="false" />
<ShouldShowPresetName Value="false" />
<UserName Value="" />
<Annotation Value="" />
<SourceContext>
<Value />
</SourceContext>
<Sends />
<Speaker>
<LomId Value="0" />
<Manual Value="true" />
<AutomationTarget Id="22">
<LockEnvelope Value="0" />
</AutomationTarget>
<MidiCCOnOffThresholds>
<Min Value="64" />
<Max Value="127" />
</MidiCCOnOffThresholds>
</Speaker>
<SoloSink Value="false" />
<PanMode Value="0" />
<Pan>
<LomId Value="0" />
<Manual Value="0" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="23">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="24">
<LockEnvelope Value="0" />
</ModulationTarget>
</Pan>
<SplitStereoPanL>
<LomId Value="0" />
<Manual Value="-1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16179">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16180">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanL>
<SplitStereoPanR>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="-1" />
<Max Value="1" />
</MidiControllerRange>
<AutomationTarget Id="16181">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="16182">
<LockEnvelope Value="0" />
</ModulationTarget>
</SplitStereoPanR>
<Volume>
<LomId Value="0" />
<Manual Value="1" />
<MidiControllerRange>
<Min Value="0.0003162277571" />
<Max Value="1.99526238" />
</MidiControllerRange>
<AutomationTarget Id="25">
<LockEnvelope Value="0" />
</AutomationTarget>
<ModulationTarget Id="26">
<LockEnvelope Value="0" />
</ModulationTarget>
</Volume>
<ViewStateSesstionTrackWidth Value="74" />
<CrossFadeState>
<LomId Value="0" />
<Manual Value="1" />
<AutomationTarget Id="27">
<LockEnvelope Value="0" />
</AutomationTarget>
</CrossFadeState>
<SendsListWrapper LomId="0" />
</Mixer>
<DeviceChain>
<Devices />
</DeviceChain>
</DeviceChain>
</PreHearTrack>
<SendsPre>
<SendPreBool Id="0" Value="false" />
<SendPreBool Id="1" Value="false" />
</SendsPre>
<SceneNames>
<Scene Id="0" Value=" 1">
<Annotation Value="" />
<ColorIndex Value="0" />
<LomId Value="0" />
<ClipSlotsListWrapper LomId="0" />
</Scene>
<Scene Id="1" Value=" 2">
<Annotation Value="" />
<ColorIndex Value="0" />
<LomId Value="0" />
<ClipSlotsListWrapper LomId="0" />
</Scene>
<Scene Id="2" Value=" 3">
<Annotation Value="" />
<ColorIndex Value="0" />
<LomId Value="0" />
<ClipSlotsListWrapper LomId="0" />
</Scene>
<Scene Id="3" Value=" 4">
<Annotation Value="" />
<ColorIndex Value="0" />
<LomId Value="0" />
<ClipSlotsListWrapper LomId="0" />
</Scene>
<Scene Id="4" Value=" 5">
<Annotation Value="" />
<ColorIndex Value="0" />
<LomId Value="0" />
<ClipSlotsListWrapper LomId="0" />
</Scene>
<Scene Id="5" Value=" 6">
<Annotation Value="" />
<ColorIndex Value="0" />
<LomId Value="0" />
<ClipSlotsListWrapper LomId="0" />
</Scene>
<Scene Id="6" Value=" 7">
<Annotation Value="" />
<ColorIndex Value="0" />
<LomId Value="0" />
<ClipSlotsListWrapper LomId="0" />
</Scene>
<Scene Id="7" Value=" 8">
<Annotation Value="" />
<ColorIndex Value="0" />
<LomId Value="0" />
<ClipSlotsListWrapper LomId="0" />
</Scene>
</SceneNames>
<Transport>
<PhaseNudgeTempo Value="10" />
<LoopOn Value="false" />
<LoopStart Value="8" />
<LoopLength Value="16" />
<LoopIsSongStart Value="false" />
<CurrentTime Value="0" />
<PunchIn Value="false" />
<PunchOut Value="false" />
<MetronomeTickDuration Value="0" />
<DrawMode Value="false" />
</Transport>
<SongMasterValues>
<SessionScrollerPos X="0" Y="0" />
</SongMasterValues>
<GlobalQuantisation Value="4" />
<AutoQuantisation Value="0" />
<Grid>
<FixedNumerator Value="1" />
<FixedDenominator Value="16" />
<GridIntervalPixel Value="20" />
<Ntoles Value="2" />
<SnapToGrid Value="true" />
<Fixed Value="false" />
</Grid>
<ScaleInformation>
<RootNote Value="{{ROOT}}" />
<Name Value="{{SCALE}}" />
</ScaleInformation>
<SmpteFormat Value="0" />
<TimeSelection>
<AnchorTime Value="0" />
<OtherTime Value="0" />
</TimeSelection>
<SequencerNavigator>
<BeatTimeHelper>
<CurrentZoom Value="0.254945054945054927" />
</BeatTimeHelper>
<ScrollerPos X="0" Y="0" />
<ClientSize X="754" Y="676" />
</SequencerNavigator>
<ViewStateLaunchPanel Value="false" />
<ViewStateEnvelopePanel Value="false" />
<ViewStateSamplePanel Value="true" />
<ContentSplitterProperties>
<Open Value="true" />
<Size Value="35" />
</ContentSplitterProperties>
<ViewStateFxSlotCount Value="4" />
<ViewStateSessionMixerHeight Value="120" />
<Locators>
<Locators>{{LOCATORS}}</Locators>
</Locators>
<DetailClipKeyMidis />
<TracksListWrapper LomId="0" />
<VisibleTracksListWrapper LomId="0" />
<ReturnTracksListWrapper LomId="0" />
<ScenesListWrapper LomId="0" />
<CuePointsListWrapper LomId="0" />
<ChooserBar Value="0" />
<Annotation Value="" />
<SoloOrPflSavedValue Value="true" />
<SoloInPlace Value="true" />
<CrossfadeCurve Value="2" />
<LatencyCompensation Value="2" />
<HighlightedTrackIndex Value="0" />
<GroovePool>
<Grooves />
</GroovePool>
<AutomationMode Value="false" />
<SnapAutomationToGrid Value="true" />
<ArrangementOverdub Value="false" />
<ColorSequenceIndex Value="5" />
<AutoColorPickerForPlayerAndGroupTracks>
<NextColorIndex Value="12" />
</AutoColorPickerForPlayerAndGroupTracks>
<AutoColorPickerForReturnAndMasterTracks>
<NextColorIndex Value="3" />
</AutoColorPickerForReturnAndMasterTracks>
<ViewData Value="{}" />
<MidiFoldIn Value="false" />
<MidiPrelisten Value="false" />
<UseWarperLegacyHiQMode Value="false" />
<VideoWindowRect Top="-2147483648" Left="-2147483648" Bottom="-2147483648" Right="-2147483648" />
<ShowVideoWindow Value="true" />
<TrackHeaderWidth Value="93" />
<ViewStateArrangerHasDetail Value="true" />
<ViewStateSessionHasDetail Value="true" />
<ViewStateDetailIsSample Value="false" />
<ViewStates>
<SessionIO Value="1" />
<SessionSends Value="1" />
<SessionReturns Value="1" />
<SessionMixer Value="1" />
<SessionTrackDelay Value="0" />
<SessionCrossFade Value="0" />
<SessionShowOverView Value="0" />
<ArrangerIO Value="1" />
<ArrangerReturns Value="1" />
<ArrangerMixer Value="1" />
<ArrangerTrackDelay Value="0" />
<ArrangerShowOverView Value="1" />
</ViewStates>
</LiveSet>
</Ableton>
`,oa=e=>e.replace(/[\u0000-\u001f]/g,` `).replace(/[&<>"]/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`})[e]).replace(/\{\{/g,`&#123;&#123;`),sa=(e,t)=>e.replace(/\{\{(\w+)\}\}/g,(e,n)=>String(t[n])),ca=[1,9,12,5,10,14,7,3],la=/<((?:\w*ModulationTarget)|AutomationTarget|ControllerTargets\.\d+) Id="\d+">/g;function ua(e,t){let n=e.indexOf(`<${t} `),r=e.indexOf(`</${t}>`)+t.length+4;return{around:`${e.slice(0,n)}{{CLIPS}}
${e.slice(r)}`,clip:e.slice(n,r)}}function da({bpm:e,audio:t,midi:n=[],key:r=null,markers:i=[]}){let a=Number(/<VolumeModulationTarget Id="(\d+)"/.exec(I)[1]);for(let e of I.matchAll(/ Id="(\d+)"/g))a=Math.max(a,Number(e[1])+1);let o=I.indexOf(`<AudioTrack `),s=I.indexOf(`</AudioTrack>`)+14,c=e=>e.replace(la,(e,t)=>`<${t} Id="${a++}">`),l=ua(I.slice(o,s),`AudioClip`),u=t?.tracks??[],d=u.map((n,r)=>{let i=ca[r%ca.length],a={NAME:oa(n.name),FILE:oa(n.file),DATE:Math.floor((t.date??Date.now())/1e3),CLIPCOLOR:i,FRAMES:n.frames,RATE:t.sampleRate,MARKER:60/e*.03125},o=n.clips.map((e,t)=>sa(l.clip,{...a,CLIP:t,START:e.start,END:e.end,CLIPNAME:oa(n.name)+(e.tail?` tail`:``)})).join(``);return sa(c(l.around),{...a,TRACK:100+r,TRACKCOLOR:140+i,CLIPS:o})}).join(``),f=ua(aa,`MidiClip`),p=n.map((e,t)=>{let n=u.length+t,r=ca[n%ca.length],i=e.clips.map((t,n)=>sa(f.clip,{CLIP:n,START:t.start,END:t.end,LENGTH:t.end-t.start,CLIPNAME:oa(t.name??e.name),CLIPCOLOR:r,KEYTRACKS:function(e){let t=new Map;for(let n of[...e].sort((e,t)=>e.start-t.start))t.set(n.pitch,[...t.get(n.pitch)??[],n]);let n=1;return[...t].sort((e,t)=>e[0]-t[0]).map(([e,t],r)=>`
<KeyTrack Id="${r}">
<Notes>
${t.map(e=>`<MidiNoteEvent Time="${e.start}" Duration="${e.length}" Velocity="${e.velocity}" OffVelocity="64" IsEnabled="true" NoteId="${n++}" />`).join(`
`)}
</Notes>
<MidiKey Value="${e}" />
</KeyTrack>`).join(``)}(t.notes),NEXTNOTE:t.notes.length+1})).join(``);return sa(c(f.around),{NAME:oa(e.name),TRACK:100+n,TRACKCOLOR:140+r,CLIPS:i})}).join(``),m=i.map((e,t)=>`
<Locator Id="${t}">
<LomId Value="0" />
<Time Value="${e.beat}" />
<Name Value="${oa(e.name)}" />
<Annotation Value="" />
<IsSongStart Value="false" />
</Locator>`).join(``)+`
`;return sa(I.slice(0,o)+d+p+I.slice(s),{BPM:e,NEXT:a,ROOT:r?.root??0,SCALE:r?.mode===`minor`?`Minor`:`Major`,LOCATORS:m})}var eo=Uint32Array.from({length:256},(e,t)=>{for(let e=0;e<8;e++)t=t&1?0xedb88320^t>>>1:t>>>1;return t>>>0});function to(e,t=0){let n=~t;for(let t=0;t<e.length;t++)n=eo[(n^e[t])&255]^n>>>8;return~n>>>0}async function no(e){let t=0;for(let n=0;n<e.size;n+=4e6)t=to(new Uint8Array(await e.slice(n,n+4e6).arrayBuffer()),t);return t}function ro(e,t=new Date){let n=t.getHours()<<11|t.getMinutes()<<5|t.getSeconds()>>1,r=Math.max(0,t.getFullYear()-1980)<<9|t.getMonth()+1<<5|t.getDate(),i=[],a=[],o=0,s=0;for(let t of e){let e=new TextEncoder().encode(t.name),c=i=>{let a=new DataView(new ArrayBuffer((i?46:30)+e.length)),s=0,c=e=>{a.setUint16(s,e,!0),s+=2},l=e=>{a.setUint32(s,e,!0),s+=4};return l(i?33639248:67324752),i&&c(20),c(20),c(2048),c(0),c(n),c(r),l(t.crc),l(t.data.size),l(t.data.size),c(e.length),c(0),i&&(c(0),c(0),c(0),l(0),l(o)),new Uint8Array(a.buffer).set(e,s),a.buffer},l=c(!1),u=c(!0);i.push(l,t.data),a.push(u),o+=l.byteLength+t.data.size,s+=u.byteLength}if(o+s>0xffffffff)throw Error(`more than 4 GB does not fit into one ZIP file`);let c=new DataView(new ArrayBuffer(22));return c.setUint32(0,0x6054b50,!0),c.setUint16(8,e.length,!0),c.setUint16(10,e.length,!0),c.setUint32(12,s,!0),c.setUint32(16,o,!0),new Blob([...i,...a,c.buffer],{type:`application/zip`})}var io=(e,t)=>(e=>new Response(new Blob([e]).stream().pipeThrough(new CompressionStream(`gzip`))).blob())(da({bpm:t,midi:e.map(e=>({name:e.name,clips:[{start:0,end:e.length/960,notes:e.notes.map(e=>({...e,start:e.start/960,length:e.length/960}))}]}))}));async function ao(e,t){let n={...e,lanes:e.lanes.map(e=>({...e,name:function(e){let t=ir(e);return t&&!e.name.includes(t)?`${e.name} ${t}`:e.name}(e)}))},r=new Set(n.lanes.filter(e=>e.notes.length).flatMap(e=>ir(e)??[])),i=r.size===1?[...r][0]:null,a=s(n,{split:!0,separateNote:t.separateNote,fill:t.fill}),o=s(n,{split:!1,separateNote:t.separateNote,fill:t.fill}),f=function(e,t,n){let r=new Set;return e.map(e=>{let i=l(e,t);for(let n=2;r.has(i.toLowerCase());n++)i=l(`${c(e)} ${n}`,t);return r.add(i.toLowerCase()),`${i}.${n}`})}([...a.parts.map(e=>e.name),i&&!n.name.includes(i)?`${n.name} ${i}`:n.name],n.bpm,`mid`),p=[],h=new Set,g=f[f.length-1],_=(e,t)=>p.push(new File([function(e,t){let n=[];for(let t of e.notes)n.push({at:t.start,order:1,bytes:[144,t.pitch,t.velocity]}),n.push({at:t.start+t.length,order:0,bytes:[128,t.pitch,64]});n.sort((e,t)=>e.at-t.at||e.order-t.order||e.bytes[1]-t.bytes[1]);let r=d(e.name),i=Math.round(6e7/t),a=[0,255,3,...u(r.length),...r,0,255,81,3,i>>16&255,i>>8&255,i&255,0,255,88,4,4,2,24,8],o=0;for(let e of n)a.push(...u(e.at-o),...e.bytes),o=e.at;if(o>e.length)throw Error(`a note is longer than the file`);a.push(...u(e.length-o),255,47,0);let s=e=>[e>>>24&255,e>>>16&255,e>>>8&255,e&255];return Uint8Array.from([...d(`MThd`),...s(6),0,0,0,1,3,192,...d(`MTrk`),...s(a.length),...a])}(e,n.bpm)],t,{type:`audio/midi`}));if(t.separate&&(a.parts.forEach((e,t)=>_(e,f[t])),a.remarks.forEach(e=>h.add(e))),t.whole&&(_(o.parts[0],g),o.remarks.forEach(e=>h.add(e))),t.live){let e=t.liveTracks===`drums`?a:o;p.push(new File([await io(e.parts,n.bpm)],g.replace(/mid$/,`als`),{type:`application/octet-stream`})),e.remarks.forEach(e=>h.add(e))}return r.size>1&&(t.whole||t.live&&t.liveTracks===`one`)&&h.add(`With all drums in one clip there is no place for the drum machine of each. Separate files and tracks show it.`),t.json&&p.push(new File([m(e)],g.replace(/mid$/,`json`),{type:`application/json`})),{files:p,bars:a.bars,remarks:[...h]}}async function oo(e,t){let n=[];for(let t of e)n.push({name:t.name,data:t,crc:await no(t)});return new File([ro(n)],t,{type:`application/zip`})}var so=()=>navigator.maxTouchPoints===0,co=e=>!so()&&!!navigator.canShare?.({files:e});function lo(e){let t=document.createElement(`a`),n=URL.createObjectURL(e);t.href=n,t.download=e.name,document.body.append(t),t.click(),t.remove(),setTimeout(()=>URL.revokeObjectURL(n),6e5)}var L=class{root=document.createElement(`dialog`);body;constructor(e){this.root.className=`sheet`,this.root.innerHTML=`<div class="sheet-head"><strong class="title"></strong><button class="close">Done</button></div><div class="sheet-body">${e}</div>`,document.body.append(this.root),this.body=P(`.sheet-body`,this.root),P(`.close`,this.root).onclick=()=>this.close()}set title(e){P(`.title`,this.root).textContent=e}get isOpen(){return this.root.open}open(){this.root.open||this.root.showModal(),this.body.scrollTop=0}close(){this.root.open&&this.root.close()}},uo=`<div class="tempo"><button class="slower" aria-label="Slower">−</button><label><input inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="BPM"><span>BPM</span></label><button class="faster" aria-label="Faster">+</button></div>`;function es(e,t,n){let r=P(`.tempo input`,e),i=()=>{r.value=ra(t())},a=e=>{Number.isFinite(e)&&n(Math.min(300,Math.max(20,Math.round(e*100)/100))),i()};return r.onfocus=()=>r.select(),r.onchange=()=>a(r.value.trim()?Number(r.value.replace(`,`,`.`)):NaN),r.onkeydown=e=>{e.key===`Enter`&&r.blur()},P(`.slower`,e).onclick=()=>a(t()-1),P(`.faster`,e).onclick=()=>a(t()+1),i}var ts=(e,t)=>`<div class="seg" data-key="${e}">${t.map(([e,t])=>`<button data-value="${e}">${t}</button>`).join(``)}</div>`,r=class{pattern;choice={separate:!0,whole:!0,live:!0,json:!1,separateNote:`c3`,liveTracks:`drums`,fill:null};ready=null;turn=0;showTempo;sheet=new L(`
    <section><h2>Tempo</h2>${uo}</section>
    <section><h2>Length in bars</h2>${ts(`fill`,[[``,`As is`],...o.map(e=>[String(e),String(e)])])}</section>
    <section><h2>Files</h2><div class="kinds">
      <button data-kind="separate"><b>Separate MIDI</b><span>One file per drum</span></button>
      <button data-kind="whole"><b>One MIDI file</b><span>Kick on C1, for a Drum Rack</span></button>
      <button data-kind="live"><b>Ableton Live Set</b><span>.als with MIDI clips only</span></button>
      <button data-kind="json"><b>Pattern file</b><span>JSON, for Patterner 27</span></button></div></section>
    <section><h2>Sound</h2><button class="mp3"><b>MP3 of all drums together</b><span>One or more parts in one file, to listen to</span></button></section>
    <section data-for="note"><h2>Note of separate drums</h2>${ts(`separateNote`,[[`c3`,`C3 (Simpler)`],[`rack`,`Drum Rack note`]])}</section>
    <section data-for="live"><h2>Tracks in the Live Set</h2>${ts(`liveTracks`,[[`drums`,`One per drum`],[`one`,`Whole pattern on one`]])}</section>
    <section><h2 class="count"></h2><p class="remarks"></p><div class="files"></div></section>
    <div class="actions"><p class="status" role="status"></p><div><button class="share">Share</button><button class="zip">Share as ZIP</button></div></div>`);constructor(e,t,n){this.pattern=e;let r=this.sheet.body;P(`.mp3`,r).onclick=n,this.sheet.title=`Export`,this.showTempo=es(r,()=>e().bpm,e=>{t(e),this.refresh()}),r.addEventListener(`click`,e=>{let t=e.target.closest(`button`);if(!t||t.classList.contains(`mp3`))return;let n=this.choice,r=t.parentElement?.dataset.key,i=t.dataset.kind;t.dataset.file?this.share([this.ready.files[Number(t.dataset.file)]]):i?(n[i]=!n[i],this.refresh()):r&&(Object.assign(n,{[r]:r===`fill`?t.dataset.value?Number(t.dataset.value):null:t.dataset.value}),this.refresh())}),P(`.share`,r).onclick=()=>void this.share(this.ready.files),P(`.zip`,r).onclick=()=>void this.share([this.ready.zip])}open(){this.showTempo(),P(`[data-key=fill] button`,this.sheet.body).textContent=`As is (${this.pattern().bars})`,this.sheet.open(),this.refresh()}status(e){P(`.status`,this.sheet.body).textContent=e}async refresh(){let e=++this.turn,t=this.pattern();this.ready=null,this.status(``),this.draw();try{let n=t.lanes.some(e=>e.notes.length)?await ao(t,this.choice):{files:[],bars:t.bars,remarks:[`The pattern has no notes yet.`]},r=await oo(n.files,`${l(t.name,t.bpm)}.zip`);if(e!==this.turn)return;this.ready={...n,zip:r}}catch(t){e===this.turn&&this.status(`The files could not be made: ${t instanceof Error?t.message:t}`)}this.draw()}draw(){let e=this.sheet.body,t=this.choice,n=this.ready,r=(e,t)=>{e.classList.toggle(`on`,t),e.setAttribute(`aria-pressed`,String(t))};e.querySelectorAll(`.seg`).forEach(e=>e.querySelectorAll(`button`).forEach(n=>r(n,String(t[e.dataset.key]??``)===n.dataset.value))),e.querySelectorAll(`[data-kind]`).forEach(e=>r(e,t[e.dataset.kind])),P(`[data-for=note]`,e).hidden=!t.separate&&!(t.live&&t.liveTracks===`drums`),P(`[data-for=live]`,e).hidden=!t.live;let i=n?.files.length??0;P(`.share`,e).disabled=P(`.zip`,e).disabled=!i,n&&(P(`.share`,e).textContent=so()?i>1?`Save ${i} files as ZIP`:`Save`:i>1?`Share ${i} files`:`Share`,P(`.zip`,e).hidden=so(),P(`.count`,e).textContent=i?`Ready: ${i} ${i===1?`file`:`files`}, ${n.bars} bars. ${so()?`Click one to save only that`:`Tap one to share only that`}`:`Nothing to share`,P(`.remarks`,e).textContent=n.remarks.join(` `),P(`.files`,e).innerHTML=n.files.map((e,t)=>`<button data-file="${t}">${F(e.name)}</button>`).join(``))}async share(e){if(this.status(``),!co(e)){let t=e.length>1?this.ready.zip:e[0];lo(t),this.status(`Saved to your downloads: ${t.name}`)}else try{await navigator.share({files:e})}catch(e){e.name!==`AbortError`&&this.status(`Sharing did not work (${e.message||e.name}). Try "Share as ZIP".`)}}},ns=class{root;rows;host;selected=null;head=P(`#playhead`);strip=P(`#strip`);pictures=[];perTick=.1;touched=0;drawn=``;constructor(e,t,n){this.root=e,this.rows=t,this.host=n,t.addEventListener(`click`,e=>this.tap(e)),t.addEventListener(`pointerdown`,e=>this.drag(e));for(let t of[`touchstart`,`touchmove`,`wheel`])e.addEventListener(t,()=>{this.touched=performance.now()},{passive:!0});new ResizeObserver(()=>this.draw()).observe(e)}get headWidth(){return parseFloat(getComputedStyle(this.root).getPropertyValue(`--head`))}draw(){let e=this.host.pattern(),t=this.host.step(),n=this.root.clientWidth-this.headWidth;if(n<=0)return;let r=this.perTick,i=this.root.scrollLeft/r;this.perTick=n/(Math.min(this.host.view(),e.bars)*M);let a=e=>`${(e*this.perTick).toFixed(2)}px`,o=e.bars*M,s=this.root.style;s.setProperty(`--width`,a(o)),s.setProperty(`--beat`,a(960)),s.setProperty(`--bar`,a(M)),s.setProperty(`--step`,a(t*this.perTick<6?960:t));let c=960*this.perTick>34?1:4,l=``;for(let t=0;t<e.bars*4;t+=c)l+=`<button data-tick="${t*960}" class="${t%4?``:`bar`}" style="left:${a(t*960)};width:${a(c*960)}">${t%4?`${Math.floor(t/4)+1}.${t%4+1}`:Math.floor(t/4)+1}</button>`;this.rows.innerHTML=`<div class="ruler"><span class="corner"></span><div>${l}</div></div>`+e.lanes.map((e,t)=>{let n=e.kit&&rr(e.kit,e).instead;return`<div class="row c${t%8}" data-lane="${t}"><button class="lane-head"><b${/\S{9}/.test(e.name)?` class="long"`:``}>${F(e.name)}</b><small${n?` class="near"`:``}>${e.kit??``}${n?` ≈ ${F(n)}`:``}</small></button><button class="lock" aria-label="Lock ${F(e.name)}" aria-pressed="${this.host.isLocked(e)}"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="${this.host.isLocked(e)?`M8 11V8a4 4 0 0 1 8 0v3`:`M8 11V7a4 4 0 0 1 7.5-2`}"/></svg></button><div class="cells">${e.notes.map((e,t)=>`<i data-note="${t}" class="${e===this.selected?.note?`sel`:``}${e.uncertain?` maybe`:``}" style="left:${a(e.start)};width:${a(Math.min(e.length,o-e.start))};--v:${(e.velocity/127).toFixed(3)}"><u></u></i>`).join(``)}</div></div>`}).join(``)+`<div class="row"><button class="add-lane">+ Add drum</button></div>`;let u=this.pictures.map(e=>`<img src="${e.url}" alt="" style="left:${a(e.start)};width:${a(e.length)}">`).join(``);u!==this.drawn&&(this.drawn=u,P(`div`,this.strip).innerHTML=u),r!==this.perTick&&(this.root.scrollLeft=i*this.perTick)}spot(e){let t=P(`.cells`,this.rows)?.getBoundingClientRect();return t?{tick:(e.clientX-t.left)/this.perTick,row:Math.floor((e.clientY-t.top)/t.height)}:null}tap(e){let t=e.target,n=this.host.pattern();if(t.closest(`.add-lane`))return this.host.addLane();let r=t.closest(`[data-tick]`);if(r)return this.host.playFrom(Number(r.dataset.tick));let i=t.closest(`[data-lane]`);if(!i)return;let a=n.lanes[Number(i.dataset.lane)];if(t.closest(`.lock`))return this.host.lock(a);if(t.closest(`.lane-head`))return this.host.openLane(a);let o=this.spot(e).tick,s=this.host.step(),c=n.bars*M;if(o<0||o>=c)return;let l=t.closest(`.sel`),u=l?a.notes[Number(l.dataset.note)]:_(a.notes,o,s,c);u?this.host.select(u===this.selected?.note?null:{lane:a,note:u}):this.host.add(a,Math.floor(o/s)*s)}drag(e){let t=e.target.closest(`.sel`),n=this.selected;if(!t||!n)return;let r=this.host.pattern(),i=this.spot(e),a=n.note.start,o=r.lanes.indexOf(n.lane),s=r.bars*M,c=!1,l=e.clientX,u=e.clientY,d=t=>{if(t.pointerId!==e.pointerId||!c&&Math.hypot(t.clientX-l,t.clientY-u)<8)return;c=!0;let d=this.spot(t),f=this.host.step(),p=a+Math.round((d.tick-i.tick)/f)*f,m=r.lanes[Math.min(r.lanes.length-1,Math.max(0,o+d.row-i.row))];p<0||p>=s||!g(m.notes,p,n.note)||p===n.note.start&&m===n.lane||(n.note.start=p,m!==n.lane&&(n.lane.notes=n.lane.notes.filter(e=>e!==n.note),m.notes.push(n.note),n.lane=m),this.host.dragged(n,!1))},f=t=>{if(t.pointerId!==e.pointerId||(removeEventListener(`pointermove`,d),removeEventListener(`pointerup`,f),removeEventListener(`pointercancel`,f),!c))return;let r=e=>{e.stopPropagation(),e.preventDefault()};addEventListener(`click`,r,{capture:!0,once:!0}),setTimeout(()=>removeEventListener(`click`,r,!0),50),this.host.dragged(n,!0)};addEventListener(`pointermove`,d),addEventListener(`pointerup`,f),addEventListener(`pointercancel`,f)}playhead(e){if(this.head.hidden=e===null,e===null)return;let t=e*this.perTick,n=this.root.clientWidth-this.headWidth,r=this.root.scrollLeft;this.head.style.transform=`translateX(${t}px)`,performance.now()-this.touched>2500&&!this.selected&&(t<r-1||t>r+n)&&(this.root.scrollLeft=Math.floor(t/n)*n)}},rs=1;function is(e,t=new Date){let n=e=>String(e).padStart(2,`0`);return`Patterner_27_backup_${t.getFullYear()}-${n(t.getMonth()+1)}-${n(t.getDate())}_${e}_${e===1?`pattern`:`patterns`}.json`}var z=e=>typeof e==`number`&&Number.isFinite(e),as=e=>z(e)&&e>=0&&e<=1,os=e=>!!e&&Object.hasOwn(E,e.style)&&as(e.density)&&as(e.complexity)&&as(e.human)&&z(e.swing)&&e.swing>=50&&e.swing<=75&&z(e.seed)&&z(e.bars)&&Array.isArray(e.variations)&&e.variations.every(z),ss=(e,t=0)=>!!e&&t<20&&as(e.x)&&z(e.seed)&&!!e.pins&&typeof e.pins==`object`&&Array.isArray(e.variations)&&e.variations.every(z)&&[e.a,e.b].every(e=>cs(e,t+1)),cs=(e,t)=>{try{return!a(e).length&&e.lanes.every(e=>typeof e.name==`string`)&&(e.made===void 0||os(e.made))&&(e.blend===void 0||ss(e.blend,t))&&(e.locked===void 0||Array.isArray(e.locked))}catch{return!1}};function ls(e){let t=h(m(e));return os(e.made)&&(t.made=e.made),ss(e.blend)&&(t.blend=e.blend),Array.isArray(e.locked)&&(t.locked=e.locked.filter(e=>typeof e==`string`)),t}function us(e){let t;try{t=JSON.parse(e)}catch{throw Error(`this is not a backup file`)}if(t?.format!==`pattern-cloner-backup`)try{return{list:[{id:``,at:Date.now(),work:h(e)}],broken:0}}catch{throw Error(`this is not a backup file`)}if(!(t.version<=rs))throw Error(`this backup is from a newer version of the app`);if(!Array.isArray(t.saved))throw Error(`the backup is damaged`);let n=[];for(let e of t.saved)try{n.push({id:typeof e.id==`string`&&/^[a-z0-9]+$/.test(e.id)?e.id:``,at:z(e.at)?e.at:Date.now(),work:ls(e.work)})}catch{}return{list:n,broken:t.saved.length-n.length}}var ds=`<svg viewBox="0 0 24 24"><path d="M12 20.5S3.5 15.6 3.5 9.4A4.7 4.7 0 0 1 12 6.7a4.7 4.7 0 0 1 8.5 2.7c0 6.2-8.5 11.1-8.5 11.1Z"/></svg>`,ec=e=>{let t=[...new Set(e.lanes.filter(e=>e.notes.length).flatMap(e=>e.kit??[]))];return`${e.bpm} BPM · ${e.bars} ${e.bars===1?`bar`:`bars`}${t.length?` · ${t.join(`+`)}`:``}`},tc=class{saved;host;heard=null;target=null;last=null;sheet=new L(`<p class="tip" role="status"><span></span><button class="undo" hidden>Undo</button></p><div class="saved"></div><div class="actions"><div><button class="backup">Back up all</button><label class="pick">Restore<input type="file" accept=".json,application/json"></label></div></div>`);constructor(e,t){this.saved=e,this.host=t;let n=this.sheet.body;this.sheet.title=`Saved patterns`,this.sheet.root.classList.add(`library`),this.sheet.root.addEventListener(`close`,()=>{this.heard&&t.stop(),this.heard=null,t.closed()}),n.addEventListener(`click`,n=>{let r=n.target.closest(`button`),i=e.get(r?.closest(`[data-id]`)?.dataset.id??``);if(r){if(r.classList.contains(`undo`))return this.last?.undo?.()&&(this.last=null),this.heard&&!e.get(this.heard.id)&&(t.stop(),this.heard=null),this.fill();if(r.classList.contains(`backup`))return void this.backup();i&&(r.classList.contains(`hear`)?(this.heard===i&&t.playing()?t.stop():(this.heard=i,t.start()),this.draw()):r.dataset.use?(this.sheet.close(),t.use(i,r.dataset.use)):r.classList.contains(`remove`)&&e.remove(i.id)&&(this.heard===i&&(t.stop(),this.heard=null),this.last={text:`${i.work.name} was removed.`,undo:()=>e.restore(i)},this.fill()))}}),n.addEventListener(`change`,t=>{let n=t.target;if(n.type===`file`){let e=n.files?.[0];e&&this.restore(e).finally(()=>{n.value=``});return}let r=n.closest(`[data-id]`)?.dataset.id;if(!r)return;let i=this.heard?.id;e.rename(r,n.value),n.value=e.get(r).work.name,i&&(this.heard=e.get(i)??null)}),n.addEventListener(`keydown`,e=>{e.key===`Enter`&&e.target.blur()})}get isOpen(){return this.sheet.isOpen}open(e){this.target=e,this.last=null,this.heard=null,this.fill(),this.sheet.open(),document.activeElement?.blur()}say(e,t){this.last={text:e,undo:t},this.fill(),this.sheet.body.scrollTop=0}async backup(){let e=[...this.saved.list],t=new File([(e=>JSON.stringify({format:p,version:rs,saved:e}))(e)],is(e.length),{type:`application/json`}),n=()=>{this.saved.backedUp(e),this.say(`${e.length} ${e.length===1?`pattern is`:`patterns are`} in the backup file.`)};if(!co([t]))return lo(t),n();try{await navigator.share({files:[t]}),n()}catch(e){e.name!==`AbortError`&&this.say(`The backup could not be shared (${e.message||e.name}).`)}}async restore(e){try{let{list:t,broken:n}=us(await e.text()),r=this.saved.merge(t),i=r?.added.length??0;if(!r)return this.say(`The device has no room for this backup. Nothing was changed.`);this.saved.backedUp(r.added),this.say([i?`${i} ${i===1?`pattern`:`patterns`} added.`:`Nothing new in this file.`,r.already&&`${r.already} ${r.already===1?`was`:`were`} here already.`,n&&`${n} could not be read.`].filter(Boolean).join(` `),i?()=>this.saved.removeAll(r.added):void 0)}catch(e){this.say(`Not restored: ${e instanceof Error?e.message:e}.`)}}fill(){let e=this.sheet.body,t=this.saved.list;P(`.saved`,e).innerHTML=t.map(({id:e,work:t})=>{let n=Object.keys(x).filter(e=>t.lanes.some(t=>t.notes.length&&S(t)===e)),r=t.bars*M,i=100/Math.max(1,n.length),a=n.map((e,n)=>t.lanes.filter(t=>S(t)===e).flatMap(e=>e.notes).map(t=>`<i class="c${Object.keys(x).indexOf(e)}" style="left:${(t.start/r*100).toFixed(2)}%;top:${(n*i).toFixed(1)}%;height:${i.toFixed(1)}%"></i>`).join(``)).join(``);return`<section class="deck kept" data-id="${e}"><button class="hear" aria-label="Listen"></button><div class="what"><input maxlength="60" value="${F(t.name)}" aria-label="Name" enterkeyhint="done" autocomplete="off"><small>${ec(t)}</small></div><button class="remove" aria-label="Remove">✕</button><span class="mini" style="--bars:${t.bars}">${a}<u hidden></u></span><div class="do"><button data-use="a"${this.target===`a`?` class="on"`:``}>To A</button><button data-use="b"${this.target===`b`?` class="on"`:``}>To B</button></div></section>`}).join(``),this.draw()}draw(){let e=this.sheet.body,t=this.saved.list.length,n=this.saved.exposed;P(`.tip span`,e).textContent=this.last?this.last.text:t?`${t} saved${n?`, ${n===t?t===1?`not`:`none`:n===1?`1 not`:`${n} not`} in a backup yet`:`, all in a backup`}. Tap a name to change it.`:`Nothing saved yet. Tap the heart on a pattern you like, or restore a backup.`,P(`.tip .undo`,e).hidden=!this.last?.undo,P(`.backup`,e).disabled=!t,e.querySelectorAll(`.kept`).forEach(e=>{let t=this.heard?.id===e.dataset.id&&this.host.playing(),n=P(`.hear`,e);n.textContent=t?`■`:`▶`,n.classList.toggle(`on`,t),n.setAttribute(`aria-label`,t?`Stop`:`Listen`),t||(P(`u`,e).hidden=!0)})}playhead(e){let t=this.heard?.work,n=t&&this.sheet.body.querySelector(`[data-id="${this.heard.id}"] u`);t&&n&&(n.hidden=e===null,e!==null&&(n.style.left=`${e/(t.bars*M)*100}%`))}},nc=[`a`,`b`],rc={name:``,bpm:120,bars:1,lanes:[]},ic=class{host;cache=null;changed=null;message=``;sheet;constructor(e,t){this.host=e,this.sheet=new L(`
    <p class="tip" role="status"><span></span><button class="undo" hidden>Undo</button></p>
    <div class="decks">${nc.map(e=>`<section class="deck ${e}" data-deck="${e}"><h3><i>${e.toUpperCase()}</i><span></span></h3><button class="heart" data-keep="${e}" hidden>${ds}</button><small></small><div></div></section>`).join(``)}</div>
    <section class="deck mixed"><h3><i>Mix</i><span></span></h3><small></small><div><button class="heart" data-keep="mix">${ds}</button><button data-open="mix">Open</button><button data-copy="a" aria-label="Use the mix as A">To A</button><button data-copy="b" aria-label="Use the mix as B">To B</button></div></section>
    <div class="parts"></div>
    <p class="info hint">Tap a part to keep it on one side. Tap again for the other side, and again to give it back to the fader.</p>
    <div class="actions mix">
      <p class="now" role="status"></p>
      <label class="fader"><b>A</b><input type="range" min="0" max="100" step="1" aria-label="Crossfader"><b>B</b></label>
      <div><button class="play"></button><button class="shuffle">Shuffle</button><button class="share do">Mash</button></div></div>`);let n=this.sheet.body,r=P(`.fader input`,n);this.sheet.title=`Patterner 27`,this.sheet.root.classList.add(`home`);let i=document.createElement(`small`);i.textContent=`v`+t.split(` `)[0],P(`.close`,this.sheet.root).replaceWith(i);let a=document.createElement(`button`);a.className=`list`,a.onclick=()=>e.library(null),i.after(a),this.sheet.root.addEventListener(`cancel`,e=>e.preventDefault()),this.sheet.root.addEventListener(`close`,()=>{this.left||this.sheet.open()}),r.oninput=()=>{let t=Number(r.value);e.desk().x=(Math.abs(t-50)<3?50:t)/100,this.draw()},r.onchange=()=>{e.save(),this.draw()},n.addEventListener(`click`,t=>{let n=t.target.closest(`button`),r=e.desk();if(!n)return;let{open:i,another:a,clear:o,copy:s,part:c,keep:l,from:u}=n.dataset;if(this.message=``,i)return e.open(i);if(u)return e.library(u);if(l)return this.changed=null,this.message=e.keep(l),this.draw();if(n.classList.contains(`play`))return e.play();if(n.classList.contains(`do`))return e.finish(this.mashed);let d=(e,t)=>{this.changed={slot:e,text:t},this.fill()};if(a)e.another(a),d(a,`New pattern on ${a.toUpperCase()}.`);else if(o)e.playing()&&e.play(),e.clear(o),d(o,`${o.toUpperCase()} is empty now.`);else if(s)e.copy(`mix`,s),d(s,`The mix is on ${s.toUpperCase()} now.`);else if(n.classList.contains(`undo`))this.changed&&e.undo(this.changed.slot),this.changed=null,this.fill();else if(c){let e=c,t=this.mashed.sides[e],n=r.pins[e];n?n===(r.first?.[e]??n)?r.pins[e]=n===`a`?`b`:`a`:delete r.pins[e]:(r.pins[e]=t===`a`?`b`:`a`,r.first={...r.first,[e]:r.pins[e]}),!r.pins[e]&&r.first&&delete r.first[e]}else if(n.classList.contains(`shuffle`)){let e=()=>JSON.stringify(se(r.a,r.b,r)),t=e();for(let n=0;n<30&&e()===t;n++)r.seed=1+Math.floor(Math.random()*1e9)}e.save(),this.draw()})}get isOpen(){return this.sheet.isOpen}left=!0;show(){this.left=!1,this.changed=null,this.message=``,this.fill(),this.draw(),this.sheet.open(),document.activeElement?.blur()}close(){this.left=!0,this.sheet.close()}open(e){this.host.open(e)}filled(e,t){this.message=``,this.changed={slot:e,text:`${t} is on ${e.toUpperCase()} now.`},this.fill(),this.draw()}refresh(){this.fill(),this.draw()}say(e){this.message=e,this.isOpen&&this.draw()}full(e){return N(this.host.desk()[e])}get both(){return this.full(`a`)&&this.full(`b`)}playable(){return this.full(`a`)||this.full(`b`)}get pattern(){let e=this.host.desk();return this.both?this.mashed.pattern:this.full(`a`)?e.a:this.full(`b`)?e.b:rc}get mashed(){let e=this.host.desk(),t=[e.a,e.b,e.x,e.seed,JSON.stringify(e.pins)];return(!this.cache||t.some((e,t)=>e!==this.cache.key[t]))&&(this.cache={key:t,mashed:nt(e.a,e.b,e)}),this.cache.mashed}fill(){let e=this.host.desk(),t=this.sheet.body,n=this.full(`a`)?e.a:rc,r=this.full(`b`)?e.b:rc,i=this.full(`a`)?this.full(`b`)?null:`b`:`a`;for(let n of nc){let r=e[n],a=this.full(n),o=P(`.deck.${n}`,t);o.classList.toggle(`empty`,!a),o.classList.toggle(`next`,n===i),P(`h3 span`,o).innerHTML=a?ia(r.name):`<b>Empty</b>`,P(`small`,o).textContent=a?ec(r):`No pattern yet`,P(`div`,o).innerHTML=a?`<button data-open="${n}">Open</button>${r.made||r.blend?`<button data-another="${n}">New</button>`:``}<button class="clear" data-clear="${n}" aria-label="Empty deck ${n.toUpperCase()}">✕</button>`:this.host.savedCount()?`<button data-open="${n}">Make ${n.toUpperCase()}</button><button class="from" data-from="${n}">Saved</button>`:`<button data-open="${n}">Make pattern ${n.toUpperCase()}</button>`}let a=P(`.mixed`,t);a.hidden=!this.full(`mix`),a.hidden||(P(`h3 span`,a).innerHTML=ia(e.mix.name),P(`small`,a).textContent=ec(e.mix));let o=(e,t,n)=>{let r=e.bars*M,i=e.lanes.filter(e=>e.notes.length&&S(e)===n),a=100/Math.max(1,i.length);return`<span class="mini ${t}" style="--bars:${e.bars}">${i.map((e,t)=>e.notes.map(e=>`<i style="left:${(e.start/r*100).toFixed(2)}%;width:${Math.min(100-e.start/r*100,e.length/r*100).toFixed(2)}%;top:${t*a}%;height:${a}%;opacity:${(.45+e.velocity/127*.55).toFixed(2)}"></i>`).join(``)).join(``)}<u hidden></u></span>`};P(`.parts`,t).innerHTML=se(n,r,e).parts.map(e=>`<button class="part c${Object.keys(x).indexOf(e)}" data-part="${e}">${o(n,`a`,e)}<span class="who"><b>${F(x[e].name)}</b><small></small></span>${o(r,`b`,e)}</button>`).join(``)}draw(){let e=this.host.desk(),t=this.sheet.body,n=this.both,r=n?null:this.full(`a`)?`a`:this.full(`b`)?`b`:null,i=n?this.mashed:null,a=Math.round(e.x*100),o=r===`a`?`A is ready. B is empty, so make that one next.`:r===`b`?`B is ready. A is empty, so make that one next.`:n?`Both are ready. Move the fader, then tap Mash.`:`Start with pattern A. Then make pattern B and mix them.`;P(`.tip span`,t).textContent=this.message||(this.changed?this.changed.text:o),P(`.tip .undo`,t).hidden=!this.changed,t.querySelectorAll(`.part`).forEach(t=>{let a=t.dataset.part,o=i?i.sides[a]:r,s=n&&e.pins[a],c=o!==`both`&&!e[o].lanes.some(e=>e.notes.length&&S(e)===a);t.disabled=!n,t.dataset.side=o,t.classList.toggle(`pinned`,!!s),P(`small`,t).textContent=o===`both`?`A + B`:`${o===`a`?`◂ A`:`B ▸`}${c?` silent`:``}`,t.setAttribute(`aria-label`,`${x[a].name}, from ${o===`both`?`A and B in turns`:o.toUpperCase()}${s?`, kept there`:``}`)}),t.querySelectorAll(`[data-keep]`).forEach(e=>{let t=e.dataset.keep,n=this.full(t)&&this.host.isSaved(t);e.hidden=!this.full(t),e.classList.toggle(`kept`,n),e.setAttribute(`aria-pressed`,String(n)),e.setAttribute(`aria-label`,n?`Saved. Tap to remove`:`Save`)}),P(`.list`,this.sheet.root).textContent=`Saved${this.host.savedCount()?` (${this.host.savedCount()})`:``}`;let s=P(`.fader input`,t);s.value=String(n?a:r===`a`?0:r===`b`?100:50),s.disabled=!n,P(`.fader`,t).classList.toggle(`off`,!n),P(`.hint`,t).hidden=!n,P(`.now`,t).innerHTML=i?`<b>${100-a} % A · ${a} % B</b><span>${i.pattern.bpm} BPM${i.dropped?` · ${i.dropped} ${i.dropped===1?`hit`:`hits`} left out, they collide`:``}</span>`:`<span>The fader works when both decks have a pattern.</span>`,P(`.do`,t).disabled=!i?.pattern.lanes.length,P(`.shuffle`,t).disabled=!n,P(`.play`,t).disabled=!this.playable(),this.drawPlay()}drawPlay(){let e=P(`.play`,this.sheet.body),t=this.host.playing();e.textContent=t?`Stop`:`Play`,e.classList.toggle(`on`,t)}playhead(e){let t=this.host.desk();for(let n of nc){let r=(t[n]?.bars??1)*M,i=e!==null&&this.full(n);this.sheet.body.querySelectorAll(`.mini.${n} u`).forEach(t=>{t.hidden=!i,i&&(t.style.left=`${e%r/r*100}%`)})}}},ac=`<div class="drums">${Object.keys(k).map(e=>`<button data-drum="${e}">${k[e].name}</button>`).join(``)}</div>`,oc=e=>e.target.closest(`[data-drum]`)?.dataset.drum,sc=class{sheet=new L(`<p class="info">Choose the kind of drum. Name and MIDI note can be changed later.</p>${ac}`);constructor(e){this.sheet.title=`Add drum`,P(`.drums`,this.sheet.body).onclick=t=>{let n=oc(t);n&&(this.sheet.close(),e(n))}}open(){this.sheet.open()}},cc=class{host;lane;sheet=new L(`
    <section><h2>Name</h2><div class="named"><input class="text name" maxlength="40" enterkeyhint="done" autocomplete="off" aria-label="Name"><button class="listen">Listen</button></div></section>
    <section><h2>Drum machine</h2><div class="seg">${er.map(e=>`<button data-machine="${e}">${e}</button>`).join(``)}</div><p class="info">What you hear here, and part of the name in every export. MIDI itself has no sound.</p></section>
    <section><h2>Kind of drum</h2>${ac}<p class="info instead"></p></section>
    <section><h2>MIDI note in a Drum Rack</h2><div class="stepper"><button class="down" aria-label="Lower">−</button><output></output><button class="up" aria-label="Higher">+</button></div><p class="info">Choosing a kind of drum sets its standard note.</p></section>
    <section><h2>Order</h2><div class="two"><button class="earlier">Move up</button><button class="later">Move down</button></div></section>
    <section><h2>Remove</h2><div class="two"><button class="clear">Clear notes</button><button class="remove danger">Delete drum</button></div></section>`);constructor(e){this.host=e;let t=this.sheet.body,n=P(`.name`,t),r=t=>()=>{t(),e.changed(),this.draw()};n.onchange=r(()=>{this.lane.name=n.value.trim()||(this.lane.drum?k[this.lane.drum].name:`Drum`)}),n.onkeydown=e=>{e.key===`Enter`&&n.blur()},P(`.listen`,t).onclick=()=>e.listen(this.lane),P(`.drums`,t).onclick=t=>{let n=oc(t),i=this.lane;n&&(r(()=>{let t={...i};i.drum&&i.name!==k[i.drum].name||(i.name=k[n].name),i.drum=n,i.note=k[n].note,e.remapped(t,i)})(),e.listen(i))},t.querySelectorAll(`[data-machine]`).forEach(t=>{t.onclick=()=>{r(()=>{this.lane.kit=t.dataset.machine})(),e.listen(this.lane)}});let i=e=>r(()=>{this.lane.note=Math.min(127,Math.max(0,this.lane.note+e))});P(`.down`,t).onclick=i(-1),P(`.up`,t).onclick=i(1);let a=t=>r(()=>{let n=e.pattern().lanes,r=n.indexOf(this.lane);n[r+t]&&([n[r],n[r+t]]=[n[r+t],n[r]])});P(`.earlier`,t).onclick=a(-1),P(`.later`,t).onclick=a(1),P(`.clear`,t).onclick=r(()=>{this.lane.notes=[]}),P(`.remove`,t).onclick=()=>{let t=e.pattern();t.lanes=t.lanes.filter(e=>e!==this.lane),this.sheet.close(),e.changed()}}open(e){this.lane=e,this.draw(),this.sheet.open()}draw(){let e=this.lane,t=this.sheet.body,n=this.host.pattern().lanes,r=e.kit&&rr(e.kit,e).instead;this.sheet.title=e.name,P(`.name`,t).value=e.name,t.querySelectorAll(`[data-drum]`).forEach(t=>{let n=t.dataset.drum===e.drum;t.classList.toggle(`on`,n),t.setAttribute(`aria-pressed`,String(n))}),P(`.instead`,t).textContent=r?`The ${e.kit} does not have this drum. You hear: ${r}. Exports leave out the machine.`:``,t.querySelectorAll(`[data-machine]`).forEach(t=>{let n=t.dataset.machine===e.kit;t.classList.toggle(`on`,n),t.setAttribute(`aria-pressed`,String(n))});let i=n.find(t=>t!==e&&t.note===e.note);P(`output`,t).innerHTML=`<b>${(e=>[`C`,`C#`,`D`,`D#`,`E`,`F`,`F#`,`G`,`G#`,`A`,`A#`,`B`][e%12]+(Math.floor(e/12)-2))(e.note)}</b> ${e.note}${i?`<small>Same note as ${F(i.name)}</small>`:``}`,P(`.earlier`,t).disabled=n[0]===e,P(`.later`,t).disabled=n[n.length-1]===e,P(`.clear`,t).disabled=!e.notes.length}},lc=[[480,`1/8`],[240,`1/16`],[120,`1/32`],[320,`1/8 triplet`],[160,`1/16 triplet`]],uc=class{step;sheet=new L(`
    <section><h2>Grid</h2><div class="drums steps">${lc.map(([e,t])=>`<button data-step="${e}">${t}</button>`).join(``)}</div><p class="info">The grid decides where new notes go. It does not move notes that are already there.</p></section>
    <section><h2>Quantize all notes to this grid</h2><div class="seg"><button data-strength="0.25">25%</button><button data-strength="0.5">50%</button><button data-strength="0.75">75%</button><button data-strength="1">100%</button></div><p class="info">Removes swing and small shifts. 100% puts every note exactly on the grid. Undo brings the timing back.</p><p class="remarks" role="status"></p></section>`);constructor(e,t,n){this.step=e;let r=this.sheet.body;this.sheet.title=`Grid and Quantize`,r.onclick=e=>{let i=e.target.closest(`button`);i?.dataset.step&&(t(Number(i.dataset.step)),P(`.remarks`,r).textContent=``,this.draw()),i?.dataset.strength&&(P(`.remarks`,r).textContent=n(Number(i.dataset.strength)))}}open(){P(`.remarks`,this.sheet.body).textContent=``,this.draw(),this.sheet.open()}draw(){this.sheet.body.querySelectorAll(`[data-step]`).forEach(e=>e.classList.toggle(`on`,Number(e.dataset.step)===this.step()))}},dc=class{host;sheet;constructor(e,t){this.host=e,this.sheet=new L(`
      <section><h2>Name</h2><input class="text name" maxlength="60" enterkeyhint="done" autocomplete="off" aria-label="Name"></section>
      <section><h2>Length</h2><div class="stepper"><button class="less" aria-label="Fewer bars">−</button><output></output><button class="more" aria-label="More bars">+</button></div><button class="wide double">Double, with a copy of all notes</button><p class="remarks" role="status"></p></section>
      <section><h2>Start over</h2><div class="two"><button class="new">New pattern</button><button class="demo">Test pattern</button></div><label class="pick wide">Open a pattern file<input type="file" accept=".json,application/json"></label><p class="info">Replaces the current pattern. Undo brings it back. To keep it, export it as a pattern file first.</p></section>
      <section class="reading"><h2>Reading report</h2><pre class="report"></pre><div class="two"><button class="share">Share</button><button class="copy">Copy</button></div><p class="info">Counts what you corrected after the import. Correct every note first; then the numbers show how well the picture was read.</p></section>
      <p class="info">Patterner 27 v${F(t)}. Notes are saved on this device after every change. <a href="./help.html">Help</a> · <a href="./rescue.html">Rescue</a> · <a href="./licenses.txt" target="_blank">Licenses</a></p>`);let n=this.sheet.body,r=P(`.name`,n),i=P(`input[type=file]`,n),a=e=>{P(`.remarks`,n).textContent=e};this.sheet.title=`Pattern`,r.onchange=()=>{e.rename(r.value.trim()||`Pattern`),this.draw()},r.onkeydown=e=>{e.key===`Enter`&&r.blur()};let o=t=>()=>{a(e.bars(e.pattern().bars+t)),this.draw()};P(`.less`,n).onclick=o(-1),P(`.more`,n).onclick=o(1),P(`.double`,n).onclick=()=>{e.double(),a(``),this.draw()},P(`.new`,n).onclick=()=>{e.fresh(!1),this.sheet.close()},P(`.demo`,n).onclick=()=>{e.fresh(!0),this.sheet.close()},P(`.share`,n).onclick=()=>void navigator.share?.({text:P(`.report`,n).textContent}).catch(()=>{}),P(`.copy`,n).onclick=()=>void navigator.clipboard.writeText(P(`.report`,n).textContent).then(()=>{P(`.copy`,n).textContent=`Copied`,setTimeout(()=>{P(`.copy`,n).textContent=`Copy`},1500)},()=>{}),i.onchange=async()=>{let t=i.files?.[0];if(i.value=``,t)try{await e.open(t),this.sheet.close()}catch(e){a(`"${t.name}" could not be opened: ${e instanceof Error?e.message:e}.`)}}}open(){P(`.remarks`,this.sheet.body).textContent=``,this.draw(),this.sheet.open()}draw(){let e=this.sheet.body,t=this.host.pattern();P(`.name`,e).value=t.name;let n=this.host.report();P(`.reading`,e).hidden=!n,P(`.report`,e).textContent=n,P(`output`,e).innerHTML=`<b>${t.bars}</b> ${t.bars===1?`bar`:`bars`}`,P(`.less`,e).disabled=t.bars<=1,P(`.more`,e).disabled=t.bars>=64,P(`.double`,e).disabled=t.bars*2>64}};function el(e){return new Worker(new URL(`mp3.worker-BYfG2zjR.js`,import.meta.url).href,{name:e?.name})}var tl=[1,2,4,8,12,16,24,32,48,64,96,128],nl=`pattern-cloner:song`,rl=e=>e<26?String.fromCharCode(65+e):String(e+1),il=(e,t)=>e*240/t,al=e=>`${Math.floor(Math.round(e)/60)}:${String(Math.round(e)%60).padStart(2,`0`)}`,ol=class{host;song={steps:[],bpm:null};file=null;worker=null;turn=0;showTempo;sheet=new L(`
    <section><h2>Tempo of the whole file</h2>${uo}<p class="remarks"></p></section>
    <section><h2>Parts, in this order</h2><ol class="song"></ol></section>
    <section><h2>Add a part at the end</h2><div class="add"></div></section>
    <div class="actions one"><p class="total"></p><p class="status" role="status"></p><audio class="heard" controls hidden></audio><progress max="1" hidden></progress><div><button class="share">Make MP3</button></div></div>`);constructor(e){this.host=e;let t=this.sheet.body;this.sheet.title=`MP3`,this.showTempo=es(t,()=>this.bpm,e=>{this.song.bpm=e,this.changed()}),this.sheet.root.addEventListener(`close`,()=>this.reset()),t.addEventListener(`click`,e=>{let t=e.target.closest(`button`),n=Number(t?.closest(`li`)?.dataset.i),r=this.song.steps;if(t){if(t.dataset.add)r.length===1&&r[0].bars===64&&(r[0].bars=16),r.push({id:t.dataset.add,bars:16});else if(t.classList.contains(`remove`))r.splice(n,1);else if(t.classList.contains(`up`))r.splice(n-1,0,...r.splice(n,1));else if(t.dataset.by)r[n].bars=tl[tl.indexOf(r[n].bars)+Number(t.dataset.by)]??r[n].bars;else if(t.classList.contains(`share`))return void(this.file?this.share():this.make());else return;this.changed()}})}open(){let e=this.host.choices();this.host.quiet(),this.song=function(e,t,n){try{let t=JSON.parse(e.getItem(nl)??`null`),r=t.steps.filter(e=>n(e.id)&&tl.includes(e.bars));if(r.length>1)return{steps:r,bpm:typeof t.bpm==`number`&&t.bpm>0?t.bpm:null}}catch{}return{steps:n(t)?[{id:t,bars:64}]:[],bpm:null}}(localStorage,this.host.open(),t=>e.some(e=>e.id===t)),this.reset(),this.draw(),this.sheet.open()}get parts(){let e=this.host.choices();return this.song.steps.flatMap(t=>{let n=e.find(e=>e.id===t.id);return n?[{...t,...n}]:[]})}get bpm(){return this.song.bpm??this.parts[0]?.work.bpm??120}status(e){P(`.status`,this.sheet.body).textContent=e}changed(){(function(e,t){try{e.setItem(nl,JSON.stringify(t))}catch{}})(localStorage,this.song),this.reset(),this.draw()}reset(){this.turn++,this.worker?.terminate(),this.worker=null;let e=P(`.heard`,this.sheet.body);e.pause(),e.removeAttribute(`src`),e.hidden=!0,this.file&&URL.revokeObjectURL(this.file.url),this.file=null,this.status(``),this.drawAction()}draw(){let e=this.sheet.body,t=this.parts,n=this.bpm,r=t.reduce((e,t)=>e+t.bars,0),i=t.flatMap((e,t)=>e.work.bpm===n?[]:[`${rl(t)} (${ra(e.work.bpm)})`]);this.showTempo(),P(`.remarks`,e).textContent=i.length?`Made at another tempo: ${i.join(`, `)}. In this file everything plays at ${ra(n)}.`:``,P(`.song`,e).innerHTML=t.map((e,t)=>`<li data-i="${t}"><b>${rl(t)}</b><div class="what"><span>${F(e.work.name)}</span><small>${e.tag} · ${ec(e.work)}</small></div><button class="up" aria-label="Move up"${t?``:` disabled`}>↑</button><button class="remove" aria-label="Remove">✕</button>
      <div class="long"><button data-by="-1" aria-label="Shorter"${e.bars===tl[0]?` disabled`:``}>−</button><span>${e.bars} ${e.bars===1?`bar`:`bars`} · ${al(il(e.bars,n))}</span><button data-by="1" aria-label="Longer"${e.bars===tl[tl.length-1]?` disabled`:``}>+</button></div></li>`).join(``),P(`.add`,e).innerHTML=this.host.choices().map(e=>`<button data-add="${F(e.id)}"><span>${F(e.work.name)}</span><small>${e.tag} · ${ra(e.work.bpm)} BPM</small></button>`).join(``)||`<p>No pattern has notes yet.</p>`,P(`.total`,e).textContent=t.length?`${r} ${r===1?`bar`:`bars`}, ${al(il(r,n))}`:`No parts yet`,this.tooLong(r)&&this.status(`The limit is 128 bars and 5 minutes. Shorten or remove a part.`),this.drawAction()}tooLong(e){return e>128||il(e,this.bpm)>300}drawAction(){let e=P(`.share`,this.sheet.body),t=this.parts.reduce((e,t)=>e+t.bars,0);e.textContent=this.worker?`Making the MP3…`:this.file?`${so()?`Save`:`Share`} MP3 (${(this.file.file.size/1e6).toFixed(1)} MB)`:`Make MP3`,e.disabled=!!this.worker||!t||this.tooLong(t),P(`progress`,this.sheet.body).hidden=!this.worker}async make(){this.reset();let e=this.turn,t=this.parts,n=this.bpm,r=this.host.kit(),i=P(`progress`,this.sheet.body),a=this.worker=new el,o=t=>{e===this.turn&&(this.reset(),this.status(`The MP3 could not be made: ${t}.`))};i.value=0,this.drawAction(),a.onerror=()=>o(`the encoder did not start`),a.onmessage=r=>{let s=r.data;if(e!==this.turn)return;if(`done`in s){i.value=s.done;return}if(`error`in s)return o(s.error);a.terminate(),this.worker=null;let c=new File([s.bytes],((e,t)=>`${l(`${e[0]}${e.length>1?` ${e.length} parts`:``} Drums`,t)}.mp3`)(t.map(e=>e.work.name),n),{type:`audio/mpeg`}),u=URL.createObjectURL(c),d=P(`.heard`,this.sheet.body);this.file={file:c,url:u},d.src=u,d.hidden=!1,this.status(`Ready: ${c.name}`),this.drawAction()};try{let i=await this.host.samples([...new Set(t.flatMap(e=>e.work.lanes.map(e=>e.kit??r)))]),o={parts:t.map(e=>({pattern:{name:e.work.name,bpm:n,bars:e.work.bars,lanes:e.work.lanes},bars:e.bars})),bpm:n,samples:i,kit:r};e===this.turn&&a.postMessage(o)}catch(e){o(e instanceof Error?e.message:String(e))}}async share(){let e=[this.file.file];if(!co(e))lo(e[0]),this.status(`Saved to your downloads: ${e[0].name}`);else try{await navigator.share({files:e})}catch(e){e.name!==`AbortError`&&this.status(`Sharing did not work (${e.message||e.name}). Tap Share again.`)}}},sl=[{key:`density`,name:`Density`,low:`Sparse`,high:`Full`,min:0,max:100,scale:100},{key:`complexity`,name:`Complexity`,low:`Plain`,high:`Wild`,min:0,max:100,scale:100},{key:`swing`,name:`Swing`,low:`Straight`,high:`Shuffled`,min:50,max:72,scale:1},{key:`human`,name:`Human feel`,low:`Machine`,high:`Loose`,min:0,max:100,scale:100}],cl=class{host;genre=0;sheet=new L(`
    <p class="info mix" hidden></p>
    <section><h2>Genre</h2><div class="seg genres">${rt.map((e,t)=>`<button data-genre="${t}">${e.name}</button>`).join(``)}</div></section>
    <section><h2>Style</h2><div class="kinds styles"></div></section>
    <section><h2>Length in bars</h2><div class="seg">${[1,2,4,8].map(e=>`<button data-bars="${e}">${e}</button>`).join(``)}</div></section>
    <section class="sliders">${sl.map(e=>`<label><span>${e.name}<output data-of="${e.key}"></output></span><input type="range" data-key="${e.key}" min="${e.min}" max="${e.max}"><small><i>${e.low}</i><i>${e.high}</i></small></label>`).join(``)}</section>
    <p class="info">Style and sliders rebuild every drum that is not locked, also the ones you edited. A longer length keeps the pattern and repeats it. Undo takes back either.</p>
    <div class="actions"><div><button class="share generate">Generate</button><button class="play"></button></div></div>`);constructor(e){this.host=e;let t=this.sheet.body;this.sheet.title=`Style`,t.addEventListener(`click`,t=>{let n=t.target.closest(`button`);if(n){if(n.dataset.genre){this.genre=Number(n.dataset.genre);let t=rt[this.genre].styles;t.length===1&&!e.mixed()&&e.choose(t[0])}else n.dataset.style?e.choose(n.dataset.style):n.dataset.bars?e.bars(Number(n.dataset.bars)):n.classList.contains(`generate`)?e.generate():n.classList.contains(`play`)&&e.play();this.draw()}}),t.querySelectorAll(`input[type=range]`).forEach(t=>{let n=sl.find(e=>e.key===t.dataset.key);t.oninput=()=>this.label(n.key,Number(t.value)),t.onchange=()=>{e.change({[n.key]:Number(t.value)/n.scale}),this.draw()}})}open(){this.genre=Math.max(0,rt.findIndex(e=>e.styles.includes(this.host.recipe().style))),this.draw(),this.sheet.open()}get isOpen(){return this.sheet.isOpen}label(e,t){P(`[data-of=${e}]`,this.sheet.body).textContent=`${t}%`}draw(){let e=this.sheet.body,t=this.host.recipe(),n=this.host.mixed(),r=(t,n)=>e.querySelectorAll(t).forEach(e=>{e.classList.toggle(`on`,n(e)),e.setAttribute(`aria-pressed`,String(n(e)))});P(`.styles`,e).innerHTML=rt[this.genre].styles.map(e=>`<button data-style="${e}"><b>${E[e].name}</b><span>${E[e].about}</span></button>`).join(``);let i=P(`.mix`,e);i.hidden=!n,i.textContent=n?`A mix of ${n.join(` and `)}. Generate makes both anew and mixes them the same way. The sliders change both. A style below replaces the mix.`:``,r(`[data-genre]`,e=>Number(e.dataset.genre)===this.genre),r(`[data-style]`,e=>!n&&e.dataset.style===t.style),r(`[data-bars]`,e=>Number(e.dataset.bars)===t.bars);for(let n of sl){let r=Math.round(t[n.key]*n.scale);P(`[data-key=${n.key}]`,e).value=String(r),this.label(n.key,r)}P(`.play`,e).textContent=this.host.playing()?`Stop`:`Play`}},ll=`pattern-cloner:saved`,ul=`pattern-cloner:backed-up`,dl=()=>`${Date.now().toString(36)}${Math.random().toString(36).slice(2,7)}`,eu=e=>JSON.stringify([e.bpm,e.bars,e.lanes.filter(e=>e.notes.length).map(e=>[e.drum,e.note,e.kit,e.notes.map(e=>[e.start,e.length,e.velocity])])]),tu=class{storage;list=[];prints=new Map;constructor(e){this.storage=e;try{let t=JSON.parse(e.getItem(ll)??`[]`);this.list=t.filter(e=>{try{return!!e.id&&!a(e.work).length}catch{return!1}}),this.list.length!==t.length&&e.setItem(`${ll}:damaged`,JSON.stringify(t))}catch{try{let t=e.getItem(ll);t&&e.setItem(`${ll}:damaged`,t)}catch{}}}find(e){let t=eu(e);return this.list.find(e=>this.print(e)===t)}get(e){return this.list.find(t=>t.id===e)}add(e){let{source:t,...n}=e,r={id:dl(),at:Date.now(),work:structuredClone({...n,name:this.free(e.name)})};return this.write([r,...this.list])?r:null}remove(e){return this.write(this.list.filter(t=>t.id!==e))}restore(e){return this.write([...this.list,e].sort((e,t)=>t.at-e.at))}rename(e,t){let n=t.trim().slice(0,60);return!n||this.write(this.list.map(t=>t.id===e?{...t,work:{...t.work,name:n}}:t))}merge(e){let t=new Set(this.list.map(e=>this.print(e))),n=new Set(this.list.map(e=>e.id)),r=new Set(this.list.map(e=>e.work.name)),i=[];for(let a of[...e].sort((e,t)=>e.at-t.at)){let e=eu(a.work);if(t.has(e))continue;let o=structuredClone({id:a.id&&!n.has(a.id)?a.id:dl(),at:a.at,work:{...a.work,name:this.free(a.work.name,r)}});t.add(e),n.add(o.id),r.add(o.work.name),i.push(o)}return!i.length||this.write([...this.list,...i].sort((e,t)=>t.at-e.at))?{added:i,already:e.length-i.length}:null}removeAll(e){let t=new Set(e.map(e=>e.id));return this.write(this.list.filter(e=>!t.has(e.id)))}backedUp(e){try{this.storage.setItem(ul,JSON.stringify([...new Set([...this.inBackup(),...e.map(e=>e.id)])].filter(e=>this.get(e))))}catch{}}get exposed(){let e=this.inBackup();return this.list.filter(t=>!e.has(t.id)).length}inBackup(){try{return new Set(JSON.parse(this.storage.getItem(ul)??`[]`))}catch{return new Set}}print(e){let t=this.prints.get(e.id);return t||this.prints.set(e.id,t=eu(e.work)),t}free(e,t=new Set(this.list.map(e=>e.work.name))){let n=e.replace(/ \d\d$/,``),r=e=>String(e).padStart(2,`0`);if(!t.has(e))return e;let i=2;for(;t.has(`${n} ${r(i)}`);)i++;return`${n} ${r(i)}`}write(e){try{this.storage.setItem(ll,JSON.stringify(e))}catch{return!1}return this.list=e,!0}},nu=document.querySelector(`#splash small`);nu&&(nu.textContent=`v1.0.1`),P(`#app`).innerHTML=`
  <header>
    <button id="menu"><i></i><span></span></button>
    <button id="undo" aria-label="Undo"><svg viewBox="0 0 24 24"><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/></svg></button>
    <button id="redo" aria-label="Redo"><svg viewBox="0 0 24 24"><path d="m15 5 5 5-5 5M20 10H10a6 6 0 0 0 0 12h3"/></svg></button>
    <button id="export">Export</button>
  </header>
  <div id="tools">${uo}<button id="step"></button><button id="out" aria-label="Show more bars"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7 10h6"/></svg></button><button id="in" aria-label="Show fewer bars"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg></button></div>
  <main id="grid"><div id="stage"><div id="strip" hidden><button><b>Picture</b><small></small></button><div></div></div><div id="rows"></div><div id="playhead" hidden></div></div></main>
  <div id="doubts" hidden><span></span><button>Next</button></div>
  <div id="note" hidden>
    <p class="doubt"><span></span><button class="keep">It is right</button><button class="next">Next</button></p>
    <div class="velocity"><span>Velocity</span><input type="range" min="1" max="127" aria-label="Velocity"><output></output></div>
    <div class="edit">
      <button data-nudge="-10" aria-label="Earlier">◂</button><span class="at"></span><button data-nudge="10" aria-label="Later">▸</button>
      <button data-length="-1">Shorter</button><button data-length="1">Longer</button><button class="delete danger">Delete</button></div>
  </div>
  <footer><p id="status" role="status"></p>
    <div id="make"><button id="style"><small></small><b></b></button><button id="vary">Variation</button><button id="generate">Generate</button><button id="home">Decks</button></div><div id="transport">
    <button id="play">Play</button><button id="loop" aria-label="Loop"><svg viewBox="0 0 24 24"><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/></svg></button>
    <button id="save">${ds}</button>${er.map(e=>`<button data-kit="${e}">${e}</button>`).join(``)}</div></footer>`;var B=function(e){try{return{...e,...JSON.parse(localStorage.getItem(ui)??`{}`)}}catch{return e}}({kit:`909`,loop:!0,step:240,view:innerWidth>innerHeight?2:1,picture:!0,recipe:e(`trap`)}),V=function(){let e=ta(ea)??function(){let e;try{let t=localStorage.getItem(`pattern-cloner:pattern`);t&&(e={...h(t),...ta(di)&&{source:ta(di)},...ta(`pattern-cloner:made`)})}catch{}let t=ta(`pattern-cloner:mash`);if(!t?.a&&!t?.b)return{a:e,slot:`a`};let{a:n,b:r,seek:i,result:a,...o}=t;if(a)return{...o,a:n,b:r,mix:e,slot:`mix`};let s=i===`a`?r:n;return s&&e&&m(s)===m(e)?{...o,a:n,b:r,slot:i===`a`?`b`:`a`}:{...o,a:n,b:r,[i]:e,slot:i}}(),t=Number(e.x);return{x:t>=0&&t<=1?t:.5,pins:e.pins??{},seed:e.seed??0,slot:[`a`,`b`,`mix`].includes(e.slot)?e.slot:`a`,first:e.first,mixes:e.mixes??{},a:na(e.a),b:na(e.b),mix:na(e.mix)}}(),ru=()=>({name:`New pattern`,bpm:120,bars:2,lanes:[]}),H=V[V.slot]??ru(),iu={a:new n(200),b:new n(200),mix:new n(200)},au=()=>iu[V.slot],U=new t(()=>Z.isOpen&&Z.heard?Z.heard.work:Q.isOpen?Q.pattern:H,()=>Q.isOpen);U.kit=er.includes(B.kit)?B.kit:`909`,U.loop=B.loop;var ou=()=>{for(let e of H.lanes)e.kit??=U.kit};ou();for(let e of[`a`,`b`,`mix`])iu[e].reset(e===V.slot?H:V[e]??ru());var su=0;function W(e){P(`#status`).textContent=e,clearTimeout(su),e&&(su=window.setTimeout(()=>W(``),6e3))}function G(){ou(),au().mark(H),cu(),$()}function cu(){V[V.slot]=H,function(e){try{return localStorage.setItem(ea,JSON.stringify(e)),!0}catch{return!1}}(V)||W(`This change could not be saved on the device. Export a pattern file to keep it.`)}function K(e){q.selected=null,H=e}var lu=()=>{{let e={...B,kit:U.kit,loop:U.loop};try{localStorage.setItem(ui,JSON.stringify(e))}catch{}}},q=new ns(P(`#grid`),P(`#rows`),{pattern:()=>H,step:()=>B.step,view:()=>B.view,select(e){td(e),e&&!U.playing&&U.preview(e.lane,e.note.velocity)},add(e,t){if(!g(e.notes,t))return;let n={start:t,length:B.step,velocity:100};e.notes.push(n),q.selected={lane:e,note:n},G(),U.playing||U.preview(e,n.velocity)},openLane:e=>rd.open(e),addLane:()=>nd.open(),isLocked:e=>!!H.locked?.includes(Y(e)),lock(e){let t=Y(e),n=H.locked??[],r=!n.includes(t);H.locked=r?[...n,t]:n.filter(e=>e!==t),G(),W(r?`${e.name} is locked. Generate and Variation leave it as it is.`:``)},playFrom:e=>void U.play(e),dragged(e,t){delete e.note.uncertain,t?G():$()}}),uu=``;async function du(){let e=H.source?.pictures??[],t=P(`#strip`),n=B.picture;t.hidden=!e.length,t.classList.toggle(`closed`,!n),P(`#grid`).classList.toggle(`pictured`,!!e.length&&n),P(`#grid`).classList.toggle(`picture-closed`,!!e.length&&!n),P(`#strip small`).textContent=n?`Hide`:`Show`;let r=JSON.stringify(e);if(r===uu)return;uu=r;let i=await Promise.all(e.map(async e=>({...e,url:await li(e.id)})));r===uu&&(q.pictures=i.flatMap(e=>e.url?[{url:e.url,start:e.start,length:e.length}]:[]),q.draw())}var ed=()=>H.lanes.flatMap(e=>e.notes.filter(e=>e.uncertain).map(t=>({lane:e,note:t}))).sort((e,t)=>e.note.start-t.note.start);function td(e){q.selected=e,$(),e&&P(`.sel`,P(`#rows`))?.scrollIntoView({block:`nearest`,inline:`nearest`})}var nd=new sc(e=>{let t=R(e,[]),n=H.lanes.filter(t=>t.drum===e).length;n&&(t.name+=` ${n+1}`),H.lanes.push(t),G(),P(`#grid`).scrollTop=1e6,U.playing||U.preview(t)}),rd=new cc({pattern:()=>H,changed(){q.selected=null,G()},listen:e=>void U.preview(e),remapped(e,t){let n=e=>e.drum??e.name;for(let r of H.source?.read??[])n(r)===n(e)&&(r.drum=t.drum,r.name=t.name,r.note=t.note)}}),id=new uc(()=>B.step,e=>{B.step=e,lu(),$()},e=>{q.selected=null;let t=ee(H,B.step,e);return G(),[t.moved?`${t.moved} notes moved.`:`All notes were on the grid already.`,t.joined&&`${t.joined} landed on another note and were joined with it.`,t.wrapped&&`${t.wrapped} moved from the end to the start of the loop.`].filter(Boolean).join(` `)});function ad(e){q.selected=null;let t=e>H.bars&&N(H),n=te(H,e);return G(),n?`${n} ${n===1?`note`:`notes`} after the end removed. Undo brings them back.`:t?`The new bars repeat the pattern. Variation changes parts of it.`:``}var od=new dc({pattern:()=>H,rename(e){H.name=e,G()},bars:ad,double(){(function(e){let t=e.bars*M;e.bars*=2;for(let n of e.lanes)n.notes.push(...n.notes.map(e=>({...e,start:e.start+t})))})(H),G()},fresh(e){U.stop(),K(e?{name:`Pattern`,bpm:124,bars:2,lanes:[R(`kick`,[y(0,120),y(4,112),y(8,120),y(12,112),y(16,120),y(20,112),y(24,120),y(27,70),y(28,112)]),R(`clap`,[y(4,100),y(12,100),y(20,100,30),y(28,100)]),R(`closedHat`,Array.from({length:32},(e,t)=>y(t,[100,45,80,60][t%4],t%2?60:0))),R(`openHat`,[y(2,90,0,v),y(6,90,0,v),y(10,90,0,v),y(14,90,0,v)]),R(`crash`,[y(0,127,0,960)])]}:{name:`Pattern`,bpm:H.bpm,bars:2,lanes:[`kick`,`snare`,`clap`,`closedHat`,`openHat`].map(e=>R(e,[]))}),G()},async open(e){let t=h(await e.text());U.stop(),K(t),G()},report(){if(!H.source)return null;let e=ne(H,{lanes:H.source.read}),t=t=>e.reduce((e,n)=>e+t(n),0),n=e=>`${Math.floor(e/M)+1}.${Math.floor(e/960)%4+1}.${Math.floor(e%960/240)+1}`,r=(e,t,n,r,i)=>`${e}: ${t} right, ${n} missed, ${r} extra, ${i} misplaced`;return[`Patterner 27 v1.0.1 (a31792e)`,r(`All`,t(e=>e.right),t(e=>e.missed.length),t(e=>e.extra.length),t(e=>e.moved.length)),...e.flatMap(e=>[r(e.name,e.right,e.missed.length,e.extra.length,e.moved.length),...e.missed.length?[`  missed at ${e.missed.map(n).join(`, `)}`]:[],...e.extra.length?[`  extra at ${e.extra.map(n).join(`, `)}`]:[],...e.moved.length?[`  misplaced at ${e.moved.map(e=>n(e.to)).join(`, `)}`]:[]])].join(`
`)}},`1.0.1 (a31792e)`),sd=e=>{H.bpm=e,G()},cd=es(P(`#tools`),()=>H.bpm,sd),ld=new ol({open:()=>V.slot,choices:()=>[...[`a`,`b`,`mix`].flatMap(e=>N(V[e])?[{id:e,tag:e===`mix`?`Mix`:`Deck ${e.toUpperCase()}`,work:V[e]}]:[]),...X.list.map(e=>({id:e.id,tag:`Saved`,work:e.work}))],samples:e=>U.samples(e),kit:()=>U.kit,quiet:()=>U.stop()}),ud=new r(()=>H,sd,()=>ld.open()),dd=new cl({recipe:()=>ef(),mixed:()=>H.blend?tn(H):null,playing:()=>U.playing,choose(e){let t=E[e];(J().style!==e||!H.made||H.blend)&&(U.kit=t.kit,rf({...J(),style:e,swing:t.swing,human:t.human,seed:O(),variations:[]},t.bpm))},change(e){if(!H.blend)return rf({...J(),...e});let t=nn(H.blend,t=>({...t,...e}));tf(t,ln(t,H.bars,nf()))},bars(e){N(H)?ad(e):rf({...J(),bars:e})},generate:()=>af(),play:()=>P(`#play`).click()}),J=()=>({...H.made??B.recipe,bars:H.bars}),ef=()=>{let e=H.blend?en(H):[],t=t=>e.reduce((e,n)=>e+n[t],0)/e.length;return e.length?{...J(),density:t(`density`),complexity:t(`complexity`),swing:t(`swing`),human:t(`human`)}:J()};function tf(e,t){K({...H,blend:e,lanes:t}),G()}var Y=e=>e.drum??e.name,nf=()=>H.lanes.filter(e=>H.locked?.includes(Y(e)));function rf(e,t=H.made?H.bpm:E[e.style].bpm){let n=nf();K({...ut(e,t,n),made:e,...n.length&&{locked:n.map(Y)}}),B.recipe=e,lu(),G()}var af=()=>{if(H.blend){let e=un(H.blend,H.bars,O(),nf());return tf(e.blend,e.lanes)}H.made||(U.kit=E[J().style].kit),rf({...J(),seed:O(),variations:[]})},of=e=>e.drum?Object.keys(k).indexOf(e.drum):99,sf=()=>H.lanes.length>0&&nf().length===H.lanes.length;function cf(e,t){iu[e].mark(t),V[e]=t,e===V.slot&&K(t),cu()}var X=new tu(localStorage);function lf(e){let t=X.find(e);if(t)return X.remove(t.id)?`${t.work.name} was removed from Saved. Tap the heart to save it again.`:`This could not be removed.`;let n=X.add(e);return n?`Saved as ${n.work.name}.`:`The device has no room to save this. Remove a saved pattern first.`}var Z=new tc(X,{playing:()=>U.playing,start:()=>void U.play(),stop:()=>U.stop(),use(e,t){cf(t,structuredClone(e.work)),Q.filled(t,e.work.name)},closed:()=>Q.refresh()}),Q=new ic({isSaved:e=>!!X.find(V[e]),keep:e=>lf(V[e]),savedCount:()=>X.list.length,library(e){U.stop(),Z.open(e)},desk:()=>V,save:cu,playing:()=>U.playing,play:()=>P(`#play`).click(),open(e){V.slot=e,K(V[e]??ru()),N(H)||U.stop(),W(``),cu(),Q.close(),$(),P(`#grid`).scrollTo(0,0),!N(H)&&e!==`mix`&&dd.open()},another(e){let t=V[e],n=t.lanes.filter(e=>t.locked?.includes(Y(e)));if(t.blend)return cf(e,{...t,...un(t.blend,t.bars,O(),n)});let r={...t.made,bars:t.bars,seed:O(),variations:[]},i={...ut(r,t.bpm,n),made:r,...n.length&&{locked:t.locked}};for(let e of i.lanes)e.kit??=t.lanes.find(t=>Y(t)===Y(e))?.kit??t.lanes[0]?.kit??E[r.style].kit;cf(e,i)},clear:e=>cf(e,ru()),copy:(e,t)=>cf(t,structuredClone(V[e])),undo(e){let t=iu[e].undo();t&&(V[e]=t,e===V.slot&&K(t),cu())},finish(e){let t=new Set(Object.values(e.sides)),n=t.size===1&&!t.has(`both`)?[...t][0]:null,r=n&&V[n],i=structuredClone(e.pattern),a=r?r.blend:function(e,t,n,r){if(!e.made&&!e.blend&&!t.made&&!t.blend)return null;let i={};for(let[e,t]of Object.entries(r))t!==`both`&&(i[e]=t);return{a:dt(e),b:dt(t),x:n.x,seed:n.seed,pins:i,variations:[]}}(V.a,V.b,V,e.sides),o=r?r.made:en(V.x<=.5?V.a:V.b)[0]??en(V.a)[0]??en(V.b)[0];if(a&&(i.blend=structuredClone(a)),o&&(i.made={...o,bars:i.bars,variations:r?o.variations:[]}),V.mix&&eu(V.mix)===eu(i))i.name=V.mix.name;else if(i.name!==V.a.name&&i.name!==V.b.name){let e=de(i.name,[...X.list.map(e=>e.work.name),...[V.a,V.b,V.mix].flatMap(e=>e?.name??[])],V.mixes?.[i.name]);V.mixes={...V.mixes,[i.name]:e},i.name+=` ${String(e).padStart(2,`0`)}`}cf(`mix`,i),Q.open(`mix`)}},`1.0.1 (a31792e)`),uf=[.5,1,2,4,8,16,32,64],df=e=>()=>{let t=Math.min(B.view,H.bars),n=e>0?uf.find(e=>e>t):[...uf].reverse().find(e=>e<t);n&&(B.view=Math.min(n,uf.find(e=>e>=H.bars)),lu(),$())};function $(){P(`#menu i`).textContent=V.slot===`mix`?`Mix`:V.slot.toUpperCase(),P(`#menu span`).innerHTML=ia(H.name),P(`#undo`).disabled=!au().canUndo,P(`#redo`).disabled=!au().canRedo,P(`#step`).innerHTML=F(lc.find(e=>e[0]===B.step)?.[1]??`1/16`).replace(` triplet`,`<small>T</small>`),P(`#in`).disabled=B.view<=uf[0],P(`#out`).disabled=B.view>=H.bars,document.activeElement!==P(`#tools input`)&&cd(),du();let e=H.blend?tn(H):null;P(`#style small`).textContent=e?e.length===2?`${e[0]} x`:`Mix of`:rt.find(e=>e.styles.includes(J().style))?.name??``,P(`#style b`).textContent=e?e.length===2?e[1]:`${e.length} patterns`:E[J().style].name,P(`#vary`).disabled=!H.lanes.some(e=>e.notes.length);let t=N(H),n=t&&!!X.find(H),r=P(`#save`);r.disabled=!t,r.classList.toggle(`kept`,n),r.setAttribute(`aria-pressed`,String(n)),r.setAttribute(`aria-label`,n?`Saved. Tap to remove`:`Save`),q.draw(),ep(),tp();let i=ed().length;P(`#doubts`).hidden=!i||!!q.selected?.note.uncertain,P(`#doubts span`).textContent=`${i} ${i===1?`note`:`notes`} to check`}function ep(){let e=q.selected?.note,t=P(`#note`);if(t.hidden=!e,!e)return;P(`.doubt`,t).hidden=!e.uncertain,P(`.doubt span`,t).textContent=e.uncertain??``,P(`.velocity input`,t).value=String(e.velocity),P(`.velocity output`,t).textContent=`${e.velocityEstimated?`≈ `:``}${e.velocity}`;let n=B.step,r=e.start-Math.round(e.start/n)*n,i=Math.floor(e.start/960);P(`.at`,t).innerHTML=`${Math.floor(e.start/M)+1}.${i%4+1}.${Math.floor(e.start%960/240)+1}<small>${r?`${r>0?`+`:`−`}${Math.abs(r*6e4/H.bpm/960).toFixed(0)} ms`:`on grid`}</small>`}function tp(){P(`#play`).textContent=U.playing?`Stop`:`Play`,P(`#play`).classList.toggle(`on`,U.playing);let e=(e,t)=>{e.classList.toggle(`on`,t),e.setAttribute(`aria-pressed`,String(t))};e(P(`#loop`),U.loop),document.querySelectorAll(`[data-kit]`).forEach(t=>e(t,H.lanes.length?H.lanes.every(e=>e.kit===t.dataset.kit):t.dataset.kit===U.kit))}var np=0;function rp(){Z.isOpen?Z.playhead(U.position):Q.isOpen?Q.playhead(U.position):q.playhead(U.position),np=U.playing?requestAnimationFrame(rp):0}U.onChange=()=>{tp(),dd.isOpen&&dd.draw(),Q.isOpen&&Q.drawPlay(),Z.isOpen&&Z.draw(),np||rp()},U.onError=e=>{let t=/909/.test(e)?`${e[0].toUpperCase()}${e.slice(1)}.`:`No sound: ${e}. Tap Play again.`;W(t),Q.say(t)},P(`#menu`).onclick=()=>od.open(),P(`#style`).onclick=()=>dd.open(),P(`#generate`).onclick=()=>{sf()?W(`Every drum is locked. Unlock one to change it.`):af()},P(`#vary`).onclick=()=>{if(sf())return W(`Every drum is locked. Unlock one to change it.`);let e=J(),t=O(),n=nf(),r=H.lanes.filter(e=>!n.includes(e)),{blend:i}=H;if(i)return tf({...i,variations:[...i.variations,t]},[...dn(r,i,H.bars,t,n),...n].sort((e,t)=>of(e)-of(t)));let a=lt(r,e,t,n);K({...H,lanes:H.lanes.flatMap((e,t)=>n.includes(e)||H.lanes.findIndex(t=>Y(t)===Y(e))<t?[e]:a.filter(t=>Y(t)===Y(e)).slice(0,1)).concat(a.filter(e=>!H.lanes.some(t=>Y(t)===Y(e)))),made:{...e,variations:[...e.variations,t]}}),G()},P(`#save`).onclick=()=>{let e=lf(H);$(),W(e)},P(`#home`).onclick=()=>{U.playing&&Q.playable()||U.stop(),Q.show()},P(`#strip button`).onclick=()=>{B.picture=!B.picture,lu(),$()};var ip=()=>{let e=ed(),t=e.findIndex(e=>e.note===q.selected?.note),n=e[(t+1)%e.length],r=q.selected?.note.start??0;td(t<0?e.find(e=>e.note.start>=r)??n:n),W(``),P(`.sel`,P(`#rows`))?.scrollIntoView({block:`center`,inline:`center`})};P(`#doubts button`).onclick=ip,P(`#export`).onclick=()=>{ud.open()};var ap=e=>{e&&(K(e),cu(),$())};P(`#undo`).onclick=()=>ap(au().undo()),P(`#redo`).onclick=()=>ap(au().redo()),P(`#step`).onclick=()=>id.open(),P(`#out`).onclick=df(1),P(`#in`).onclick=df(-1),P(`#play`).onclick=()=>{U.playing?U.stop():U.play()},P(`#loop`).onclick=()=>{U.loop=!U.loop,lu(),tp()},P(`footer`).addEventListener(`click`,e=>{let t=e.target.closest(`[data-kit]`)?.dataset.kit;if(!t)return;let n=nf(),r=n.filter(e=>e.kit!==t);U.kit=t;for(let e of H.lanes)n.includes(e)||(e.kit=t);H.blend&&(H.blend.kit=t),lu(),G(),W(r.length?`Locked, so not changed: ${r.map(e=>`${e.name} ${e.kit}`).join(`, `)}.`:``)});var op=P(`.velocity input`);op.oninput=()=>{let e=q.selected?.note;e&&(e.velocity=Number(op.value),delete e.velocityEstimated,q.draw(),ep())},op.onchange=()=>{let e=q.selected;e&&(G(),U.playing||U.preview(e.lane,e.note.velocity))},P(`#note`).addEventListener(`click`,e=>{let t=e.target.closest(`button`),n=q.selected;if(!t||!n)return;let r=n.note,i=H.bars*M;if(t.dataset.nudge){let e=r.start+Number(t.dataset.nudge);if(e<0||e>=i)return W(`The note is at the edge of the pattern.`);if(!g(n.lane.notes,e,r))return W(`Another note starts there.`);r.start=e,delete r.uncertain}else if(t.dataset.length){let e=B.step/2;r.length=Math.min(i-r.start,Math.max(e,(Math.round(r.length/e)+Number(t.dataset.length))*e))}else if(t.classList.contains(`delete`))n.lane.notes=n.lane.notes.filter(e=>e!==r),q.selected=null;else if(t.classList.contains(`keep`))delete r.uncertain;else if(t.classList.contains(`next`))return ip();G()}),document.addEventListener(`gesturestart`,e=>e.preventDefault()),navigator.serviceWorker?.register(`./sw.js`).catch(()=>{}),navigator.storage?.persist?.().catch(()=>{}),U.preload(),async function(e){try{let t=await ci(`readwrite`);for(let n of await si(t.getAllKeys()))e.includes(String(n))||t.delete(n)}catch{}}([`a`,`b`,`mix`].flatMap(e=>V[e]?.source?.pictures.map(e=>e.id)??[])),$(),Q.show(),document.documentElement.dataset.started=``;