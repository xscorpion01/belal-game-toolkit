// One atomic update. No third-party requests or other projects' caches.
importScripts('./files.js');
const CACHE='belal-mobile-'+BUILD_ID;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    for(let n=0;n<FILES.length;n+=12)await cache.addAll(FILES.slice(n,n+12));
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    for(const key of keys)if(key.startsWith('belal-mobile-')&&key!==CACHE)await caches.delete(key);
    await clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const path=new URL(req.url).pathname;
    const cached=await cache.match(path.endsWith('/')?'./index.html':req,{ignoreSearch:true});
    if(!cached)return fetch(req);
    const range=req.headers.get('range');
    if(!range)return cached;
    // WebKit and Chromium can request only part of a local voice line.
    const m=/^bytes=(\d+)-(\d*)$/.exec(range);
    if(!m)return cached;
    const blob=await cached.blob(), start=Number(m[1]);
    const end=Math.min(m[2]?Number(m[2]):blob.size-1,blob.size-1);
    if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
    return new Response(blob.slice(start,end+1),{status:206,headers:{
      'Content-Type':blob.type,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),
      'Content-Range':'bytes '+start+'-'+end+'/'+blob.size
    }});
  })());
});
