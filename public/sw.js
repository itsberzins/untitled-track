// Only immutable assets and app chrome are cached. API traffic bypasses this worker.
const cacheName='ut-static-v1-'+new URL(self.registration.scope).pathname
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(['./','./manifest.webmanifest','./triumph-logo.png','./icon-192.png','./icon-512.png']))))
self.addEventListener('fetch',event=>{const url=new URL(event.request.url),base=new URL(self.registration.scope)
 if(event.request.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return
 const path=url.pathname.slice(base.pathname.length)
 if(!/^(assets\/[\w.-]+\.(js|css)|triumph-logo\.png|icon-(192|512)\.png|manifest\.webmanifest|index\.html|)$/.test(path)||url.search)return
 event.respondWith((async()=>{const cache=await caches.open(cacheName);try{const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response}catch{const saved=await cache.match(event.request);if(saved)return saved;throw Error('Asset unavailable offline')}})())
})
self.addEventListener('activate',event=>event.waitUntil((async()=>{const scope=new URL(self.registration.scope).pathname;for(const key of await caches.keys())if(key!==cacheName&&key.startsWith('ut-static-')&&key.endsWith('-'+scope))await caches.delete(key)})()))
