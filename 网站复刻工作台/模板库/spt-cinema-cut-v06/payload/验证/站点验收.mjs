import {spawn} from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promises as fs} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../site/',import.meta.url));
const out=fileURLToPath(new URL('../交付/',import.meta.url));
const profile=await fs.mkdtemp(path.join(path.dirname(path.resolve(root)),'浏览器验收临时数据-'));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
let bodies=[], errors=[];
const server=http.createServer(async(req,res)=>{
 try {
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';
 const file=path.resolve(root,name.endsWith('/')?name+'index.html':name);
 if(!file.startsWith(path.resolve(root)+path.sep)||!mime[path.extname(file)])throw Error('unknown path');
 const body=gzipSync(await fs.readFile(file));bodies.push({name,size:body.length});
 res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':'no-store'});res.end(body);
 }catch{errors.push(req.url);res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=spawn(process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--disable-extensions','--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-crash-reporter','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let seq=0,buf='',session,requests=new Map(),listeners=new Map();
browser.stdio[4].setEncoding('utf8').on('data',chunk=>{buf+=chunk;let i;while((i=buf.indexOf('\0'))>=0){const msg=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1);if(msg.id){let r=requests.get(msg.id);if(r){requests.delete(msg.id);msg.error?r[1](Error(msg.error.message)):r[0](msg.result)}}else if(listeners.has(msg.method)){listeners.get(msg.method)(msg);listeners.delete(msg.method)}}});
const call=(method,params={},sid=session)=>new Promise((ok,no)=>{let id=++seq;requests.set(id,[ok,no]);browser.stdio[3].write(JSON.stringify({id,method,params,sessionId:sid})+'\0')});
const js=async expr=>(await call('Runtime.evaluate',{expression:expr,returnByValue:true})).result.value;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const go=async url=>{let loaded=new Promise(r=>listeners.set('Page.loadEventFired',r));await call('Page.navigate',{url});await loaded};
const dims=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
const shot=async name=>{const {data}=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(path.join(out,name),Buffer.from(data,'base64'))};
const deadline=setTimeout(()=>{browser.kill();process.exit(2)},150000);
try {
const version=(await call('Browser.getVersion')).product;
const {targetInfos}=await call('Target.getTargets');session=(await call('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true})).sessionId;
await call('Page.enable');await call('Page.bringToFront');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});
const summary={version,pages:0,viewports:{}};await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
// Check the actual contact sheet at tablet and desktop widths as well as mobile.
for (const width of [390, 768, 1024, 1440]) {
  await dims(width, 900); await go(base); await delay(250);
  const layout=await js("(()=>{const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}};return {cards:[...document.querySelectorAll('.project')].map(box),images:[...document.querySelectorAll('.project-img')].map(box),root:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}})()");
  assert.equal(layout.cards.length,6);assert.equal(layout.root,layout.viewport);
  for(const rect of layout.images) assert(Math.abs(rect.width/rect.height - 108/85)<.01);
  const [lead,small,third,fourth,fifth,last]=layout.cards;
  if (width>740) {
    assert(lead.width>small.width*1.9 && last.width>fourth.width*1.9);
    assert(Math.abs(lead.y-small.y)<1 && Math.abs(small.x-third.x)<1);
    assert(third.y>=small.bottom && fifth.y>=fourth.bottom && fourth.y>=lead.bottom);
  } else assert(layout.cards.every(card=>Math.abs(card.x-lead.x)<1));
}
const sections=['.cut-sequence','.cut-screen','#work','#about','.method','#services','.quotes','#faq','#contact','footer'];
for(const [width,height] of [[1440,900],[390,844]]){
 await dims(width,height);await go(base);await delay(850);
 assert(await js("document.documentElement.scrollWidth<=document.documentElement.clientWidth && innerWidth==="+width));
 await shot('复刻-'+width+'-首页.png');
 await js("document.querySelectorAll('img').forEach(i=>i.loading='eager');true");
 await call('Runtime.evaluate',{expression:"Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))",awaitPromise:true});
 const fullHeight=await js("document.documentElement.scrollHeight");
 const {data:longImage}=await call('Page.captureScreenshot',{format:'jpeg',quality:82,captureBeyondViewport:true,clip:{x:0,y:0,width:await js("document.documentElement.clientWidth"),height:fullHeight,scale:width>500?.6:1}});
 await fs.writeFile(path.join(out,'全页-'+width+'.jpg'),Buffer.from(longImage,'base64'));
 const info=await js("Object.fromEntries("+JSON.stringify(sections)+".map(s=>{const e=document.querySelector(s),b=e.getBoundingClientRect();return [s,Math.round(b.top+scrollY)]}))");
 summary.viewports[width]=info;
 const jump=async (sel,offset=0)=>{await js("scrollBy({top:document.querySelector("+JSON.stringify(sel)+").getBoundingClientRect().top-"+offset+",behavior:'instant'})");await delay(720)};
 for(const [sel,label] of [['.project','作品'],['.method-grid','流程'],['#services','服务'],['.quotes','手记'],['#contact','联系']]){await jump(sel,16);await shot('复刻-'+width+'-'+label+'.png')}
 const paths=await js("Array.from(document.querySelectorAll('.project'),x=>x.href)");assert.equal(paths.length,6);
 for(const url of paths){await go(url);assert(await js("!!document.querySelector('.case h1')&&document.documentElement.scrollWidth<=innerWidth"));await js("document.querySelector('.case>img').loading='eager'");await delay(100);assert(await js("document.querySelector('.case>img').naturalWidth>0"));summary.pages++}
 await go(base);await delay(160);summary.pages++;
 await jump('.step:nth-child(2)',height*.3);assert(await js("document.querySelector('.sticky-print img.show').src.endsWith('ridge.webp')"), JSON.stringify(await js("({width:innerWidth,scrollY,src:document.querySelector('.sticky-print img.show').src,steps:[...document.querySelectorAll('.step')].map(e=>Math.round(e.getBoundingClientRect().top))})")));
 await jump('.step:first-child',height*.3);assert(await js("document.querySelector('.sticky-print img.show').src.endsWith('tide.webp')"));
 await js("document.querySelectorAll('#services summary')[2].click()");await delay(80);assert(await js("document.querySelectorAll('#services details[open]').length===1&&document.querySelectorAll('#services details')[2].open"));
 await js("document.querySelectorAll('#faq summary')[3].click()");assert(await js("document.querySelectorAll('#faq details')[3].open"));
 await js("document.querySelector('#brief-open').click()");assert(await js("document.querySelector('dialog').open"));await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});assert(await js("!document.querySelector('dialog').open"));
 const hrefs=await js("Array.from(document.querySelectorAll('a[href^=\"#\"]'),a=>a.hash).every(h=>!!document.getElementById(h.slice(1)))");assert(hrefs);
}
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await go(base);assert.equal(await js("getComputedStyle(document.querySelector('.quote-track')).animationName"),'none');
await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:120,y:400,deltaX:0,deltaY:360});
await delay(420);assert(await js("scrollY>100"));
await call('Emulation.setTouchEmulationEnabled',{enabled:true});
const beforeTouch=await js("scrollY");
await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:110,y:610}]});
for(const y of [570,500,440,360]){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:110,y}]});await delay(30)}
await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(350);assert(await js("scrollY")>beforeTouch+80);
const samples=await fs.mkdtemp(path.join(out,'简报测试-'));
await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:samples});
await js("document.querySelector('#brief-open').click();document.querySelector('[name=project]').value='Test edition';document.querySelector('[name=idea]').value='Design a foldout programme';document.querySelector('form').requestSubmit()");
const downloaded=path.join(samples,'SPT-Studio-项目简报.txt');
let saved='';for(let i=0;i<24&&!saved;i++){await delay(150);try{saved=await fs.readFile(downloaded,'utf8')}catch{}}
assert(saved.includes('Test edition')&&saved.includes('Design a foldout programme'));
summary.interactions=['six case routes','sticky image forward and reverse','service and FAQ accordions','dialog Escape','reduced motion','wheel','touch','download contents'];
assert.deepEqual(errors,[]);await fs.writeFile(path.join(out,'验收数据.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}
