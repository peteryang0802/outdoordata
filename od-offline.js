/* Restrict fallback to the public OutdoorData homepage and its edition-matched UI. Never handle other sites,
   the European dashboard, API requests, or data requests. */
const cacheName='OutdoorData:reading-v1';
const home=new URL('./',self.registration.scope).href;
let pending=Promise.resolve();
function edition(s){return (s.match(/class="od-cap">[^\n]*?<span>(?:阅读版 · )?(\d{4}-\d\d-\d\d \d\d:\d\d)/)||[])[1]||''}
function complete(s){
 return edition(s)&&s.includes('<body class="od-start">')&&s.includes('id="brief-shell"')&&
    s.includes('<!--OD_FULL-->')&&bundle(s)&&/<\/html>\s*$/.test(s)
}
function bundle(s){
 const m=s.match(/setAttribute\("data-od-bundle","(assets\/interactive\.js\?v=[a-f0-9]{16})"\)/);
 return m?new URL(m[1],home).href:''
}
async function rememberUI(url,r){
 if(!r||!r.ok||r.type!=='basic')return;
 const text=await r.clone().text();
 if(!text.includes('window.odAppStarted=true')||!text.includes('"'+url.slice(home.length)+'"')||!text.endsWith('/* OD_COMPLETE */'))return;
 const cache=await caches.open(cacheName);
 await cache.put(url,r);
 // Keep the UI that matches the saved HTML, plus the last one requested.
 const latest=await cache.match(home);
 const saved=latest?bundle(await latest.text()):'';
 for(const req of await cache.keys()){
  if(req.url.startsWith(home+'assets/interactive.js?v=')&&req.url!==url&&req.url!==saved)await cache.delete(req)
 }
}
async function snapshot(r){
 if(r.status!==200 || r.type!=='basic'|| !(r.headers.get('content-type')||'').includes('text/html'))return;
 const s=await r.clone().text();
 if(!complete(s))return;
 pending=pending.catch(()=>{}).then(async()=>{
  const cache=await caches.open(cacheName),previous=await cache.match(home);
  if(previous&&edition(await previous.text())>edition(s))return;
  await cache.put(home,r);
 });
 await pending;
}
// Registration happens only when a complete interactive view has painted.
// Cache the matching UI on first install without prefetching on reader visits.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 try{
  const r=await fetch(home,{cache:'reload'});
  const link=bundle(await r.clone().text());
  await snapshot(r);
  if(link)await rememberUI(link,await fetch(link,{cache:'force-cache'}))
 }catch(ignore){}
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function fallback(response){
 try{
  const r=await (await caches.open(cacheName)).match(home);
  if(!r)return response;
  const raw=await r.text(),stamp=edition(raw);
  if(!stamp||!raw.includes('id="brief-shell"'))return response;
  // Old v1 pages use getAttribute as a truth test. The empty attribute
  // lets them run as well, with their own matching versioned data files.
  const legacy=!raw.includes('od-online-retry');
  const recovery=legacy?'<script>document.getElementById("od-online-retry").onclick=function(){location.reload()};window.addEventListener("online",function(){location.reload()})</script>':'';
  const note='<div id="od-offline-note" role="status" style="text-align:center;padding:6px 10px;background:#fff2d0;color:#563e15;font:14px/1.5 system-ui">暂时无法更新。缓存版 · '+stamp+' 北京 <button type="button" style="color:#07594e;font:inherit;font-weight:600;padding:8px;text-decoration:underline" id="od-online-retry">检查更新</button></div>';
  const html=raw.replace('<body class="od-start">','<body class="od-start" data-od-offline="">'+note+recovery);
  return new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})
 }catch(ignore){return response}
}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method==='GET'&&e.request.destination==='script'&&u.origin+u.pathname===home+'assets/interactive.js'&&/^\?v=[a-f0-9]{16}$/.test(u.search)){
  let copy;
  const backup=async fallback=>(await (await caches.open(cacheName)).match(u.href))||fallback;
  const ui=fetch(e.request).then(res=>{
   if(!res.ok)return backup(res);
   copy=res.clone();return res
  },()=>backup(Response.error()));
  e.respondWith(ui);
  e.waitUntil(ui.then(()=>copy&&rememberUI(u.href,copy)).catch(()=>{}));
  return
 }
 if(e.request.mode!=='navigate'||e.request.method!=='GET'||![home,home+'index.html'].includes(u.origin+u.pathname))return;
 let saved;
 // Return the saved copy directly on a disconnected device. A failed network
 // navigation can otherwise race a user's next tap on Android.
 if(self.navigator.onLine===false){
  e.respondWith(fallback(Response.error()).then(r=>r.type==='error'?fetch(e.request):r));return
 }
 const live=fetch(e.request).then(r=>{
   if(r.status>=500)return fallback(r);
   saved=r.clone();return r
 },()=>fallback(Response.error()));
 e.waitUntil(live.then(()=>saved&&snapshot(saved)).catch(()=>{}));
 e.respondWith(live);
});
