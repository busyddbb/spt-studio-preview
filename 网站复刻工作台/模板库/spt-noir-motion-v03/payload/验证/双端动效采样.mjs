import {spawn} from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promises as fs} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const target=process.argv[2]||'candidate';
if(target==='ref'&&!process.env.REF_URL){console.error('参考站地址只记在本机，不在仓库里：采参考那一端用 REF_URL=参考站网址 node 验证/双端动效采样.mjs ref；不带参数默认只采复刻这一端。');process.exit(2)}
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
const js=async expr=>{
  const data=await call('Runtime.evaluate',{expression:expr,returnByValue:true});
  if(data.exceptionDetails) throw Error(expr+' '+data.exceptionDetails.exception?.description);
  return data.result.value;
};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const go=async url=>{let loaded=new Promise(r=>listeners.set('Page.loadEventFired',r));await call('Page.navigate',{url});await loaded};
const dims=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
const shot=async name=>{const {data}=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(path.join(out,name),Buffer.from(data,'base64'))};
const deadline=setTimeout(()=>{browser.kill();process.exit(2)},150000);
try {
const version=(await call('Browser.getVersion')).product;
const {targetInfos}=await call('Target.getTargets');session=(await call('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true})).sessionId;
await call('Page.enable');await call('Page.bringToFront');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});
const ref=target==='ref';const report={};
for(const [w,h] of [[1440,900],[390,844]]){
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});await dims(w,h);await call('Emulation.setTouchEmulationEnabled',{enabled:w<500});await call('Page.navigate',{url:ref?new URL(process.env.REF_URL).href:(target==='baseline'?new URL(process.argv[3]).href:target==='live'?'https://busyddbb.github.io/spt-studio-preview/templates/spt-noir-motion-v03/':base)});
 for(let i=0;i<90;i++){await delay(240);if(await js("!!document.querySelector('h1') && document.readyState==='complete'"))break}
 assert(await js("!!document.querySelector('h1')"));await delay(1400);
 const visible=s=>`[...document.querySelectorAll('${s}')].find(e=>e.getBoundingClientRect().width>0)`;
 const lead=ref?`[...document.querySelectorAll(\'[data-framer-name="Banner Section"] [data-framer-name="Image"]\')].find(e=>e.getBoundingClientRect().width>0 && [...e.querySelectorAll(\'[data-framer-name="Your Image Here"]\')].some(i=>i.getBoundingClientRect().width>0))`: "document.querySelector('.lead>div')";
 const pano=ref?`[...document.querySelectorAll('[data-framer-name="Banner Section"] [data-framer-name="Image"]')].filter(e=>e.getBoundingClientRect().width>0)[1]`:"document.querySelector('.panorama')";
 const sticky=ref?visible('[data-framer-name="Process Section"] [data-framer-name="Content"] [data-framer-name="Left"]'):"document.querySelector('.sticky-print')";
 const mark=ref?visible('[data-framer-name="Client Logo"]'):"document.querySelector('.marks b')";
 const samples={};
 for(const [key,sel] of [['lead',lead],['pano',pano]]){
  await js('window.box='+sel+';window.layer='+ (ref?'[...box.querySelectorAll("[data-framer-name]")].find(e=>e.getAttribute("data-framer-name")==="Your Image Here" && e.getBoundingClientRect().width>0)':'box.querySelector("img")')+';true');
  samples[key]=[];
  for(const p of [.88,.65,.35,.10,.35,.65]){
   await js('window.scrollBy({top:box.getBoundingClientRect().top-innerHeight*'+p+',behavior:"instant"})');await delay(1150);
   samples[key].push(await js("({top:+(box.getBoundingClientRect().top/innerHeight).toFixed(3),scale:+new DOMMatrix(getComputedStyle(layer).transform.replace(/^none$/,'matrix(1,0,0,1,0,0)')).a.toFixed(3)})"));
  }
 }
 await js('window.pinned='+sticky+';window.scrollBy({top:pinned.parentElement.getBoundingClientRect().top+160,behavior:"instant"})');await delay(550);
 samples.sticky=await js("({mode:getComputedStyle(pinned).position,top:Math.round(pinned.getBoundingClientRect().top),inset:getComputedStyle(pinned).top})");
 await js('window.mark='+mark+';window.scrollBy({top:mark.getBoundingClientRect().top-innerHeight*.5,behavior:"instant"})');await delay(500);
 samples.mark=[];for(let i=0;i<4;i++){samples.mark.push(await js("Math.round(mark.getBoundingClientRect().left)"));await delay(300)}
 await js("scrollTo({top:0,behavior:'instant'})");await delay(800);await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:100,y:380,deltaY:500,deltaX:0});samples.wheel=[];for(const n of [50,120,280,550]){await delay(n);samples.wheel.push(await js("Math.round(scrollY)"))}
 report[w]=samples;
}
await fs.writeFile(path.join(out,'动效实测-'+target+'.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}