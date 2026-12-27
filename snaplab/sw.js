'use strict';
// Only static, same-directory files on this allowlist can enter this cache.
// File inputs, blob URLs, camera frames, prints and downloads never enter it.
const scope=self.registration.scope;
const prefix='snaplab-app-'+scope+'-';
const cacheName=prefix+'20261227-5a';
const files=['./','desk.css','paper.css','filmstrip.css?v=5','pocket.css?v=5','stock.js','optics.js?v=2',
  'looks.js','filmstrip.js?v=5','pocket.js?v=5','lab.js?v=5','install.js','app.webmanifest','spt.svg',
  'grain.svg','fonts/Formanormal.woff2','fonts/Codenormal.woff2','snap-180.png','snap-192.png',
  'snap-512.png','snap-mask.png','media/27.jpg','media/30.jpg','media/272-1.webp',
  'thumb/78.jpg','thumb/35.jpg','thumb/28.jpg','thumb/64.jpg','thumb/29.jpg','thumb/23.jpg','thumb/59.jpg'];
const assets=new Set(files.map(f=>new URL(f,scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll([...assets].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||!req.url.startsWith(scope)||req.headers.has('range'))return;
  const url=new URL(req.url);
  const nav=req.mode==='navigate'&&(url.pathname===new URL(scope).pathname||url.pathname===new URL('index.html',scope).pathname);
  if(!nav&&!assets.has(url.href))return;
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if(nav){
      try{
        const fresh=await fetch(req);
        if(fresh.ok||fresh.status<500)return fresh;
      }catch{}
      return await cache.match(scope)||Response.error();
    }
    return await cache.match(req)||fetch(req);
  })());
});
