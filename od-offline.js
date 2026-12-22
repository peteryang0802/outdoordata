/* Restrict fallback to the public OutdoorData homepage. Never handle other sites,
   the European dashboard, API requests, or versioned scripts. */
const cacheName='OutdoorData:reading-v1';
const home=new URL('./',self.registration.scope).href;
let pending=Promise.resolve();
function edition(s){return (s.match(/class="od-cap">[^\n]*?<span>(\d{4}-\d\d-\d\d \d\d:\d\d)/)||[])[1]||''}
async function snapshot(r){
 if(!r.ok || r.type!=='basic'|| !(r.headers.get('content-type')||'').includes('text/html'))return;
 const s=await r.clone().text();
 if(!s.includes('id="brief-shell"')||!s.includes('</html>')||!edition(s))return;
 pending=pending.catch(()=>{}).then(async()=>{
  const cache=await caches.open(cacheName),previous=await cache.match(home);
  if(previous&&edition(await previous.text())>edition(s))return;
  await cache.put(home,r);
 });
 await pending;
}
self.addEventListener('install',event=>event.waitUntil(
 fetch(home,{cache:'reload'}).then(snapshot).catch(()=>{}).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||e.request.method!=='GET'||![home,home+'index.html'].includes(u.origin+u.pathname))return;
 let saved;
 const live=fetch(e.request).then(r=>{
   if(r.status>=500)throw Error('temporarily unavailable');
   saved=r.clone(); return r;
 });
 e.waitUntil(live.then(()=>snapshot(saved)).catch(()=>{}));
 e.respondWith(live.catch(async()=>{
   const r=await (await caches.open(cacheName)).match(home);
   if(!r)return Response.error();
   const raw=await r.text();
   const lead=raw.indexOf('<!--OD_FULL-->')>=0?raw.split('<!--OD_FULL-->')[0]+'</body></html>':raw;
   const s=lead.replace('<body class="od-start">','<body class="od-start" data-od-offline="1"><div style="text-align:center;padding:10px;background:#fff2d0">当前离线，以下为上次保存的简报</div>');
   return new Response(s,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})
 }));
});
