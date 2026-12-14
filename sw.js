'use strict';
const ROOT=new URL(self.registration.scope);
const PREFIX='xunshi-shell:'+ROOT.pathname+':';
const CACHE=PREFIX+'736926068871';
const HOME=new URL('index.html',ROOT).href;
const ASSETS=['manifest.webmanifest','icon-192.png','icon-512.png'].map(path=>new URL(path,ROOT).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll([HOME,...ASSETS].map(path=>new Request(path,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys()) {
      if(name.startsWith(PREFIX)&&name!==CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
async function openPage(request) {
  const cache=await caches.open(CACHE);
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),4000);
  try {
    const online=await fetch(request,{signal:controller.signal,cache:'no-cache'});
    if(online.ok) return online;
    return (await cache.match(HOME)) || online;
  } catch {
    return (await cache.match(HOME)) || Response.error();
  } finally {
    clearTimeout(timeout);
  }
}
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET') return;
  const url=new URL(event.request.url);
  if(url.origin!==ROOT.origin) return;
  if(event.request.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===new URL(HOME).pathname)) {
    event.respondWith(openPage(event.request));
    return;
  }
  const asset=ASSETS.find(path=>path===url.href);
  if(asset) event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(asset))||fetch(event.request)));
});
