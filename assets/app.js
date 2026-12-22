'use strict';window.odAppStarted=true;
// Android WebViews and older Safari versions may parse the app but lack these
// methods. Only fill missing features. All properties stay non-enumerable.
;(function () {
 'use strict';
 function add(target, key, fn) {
  if (typeof target[key] !== 'function') {
   Object.defineProperty(target, key, {value:fn, writable:true, configurable:true});
  }
 }
 add(Object, 'hasOwn', function (value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
 });
 add(Object, 'fromEntries', function (entries) {
  var result = {};
  for (var item of entries) {
   if (Object(item) !== item) throw new TypeError('Invalid entry');
   Object.defineProperty(result, item[0], {
    value:item[1], enumerable:true, writable:true, configurable:true
   });
  }
  return result;
 });
 function at(i) {
  i = Math.trunc(+i || 0);
  if (i < 0) i += this.length;
  return i >= 0 && i < this.length ? this[i] : undefined;
 }
 add(Array.prototype, 'at', at);
 add(String.prototype, 'at', at);
 add(Array.prototype, 'findLastIndex', function (test, ctx) {
  if (typeof test !== 'function') throw new TypeError('Expected a predicate');
  for (var i = this.length - 1; i >= 0; i--) {
   if (test.call(ctx, this[i], i, this)) return i;
  }
  return -1;
 });
 add(Array.prototype, 'flat', function (depth) {
  var result = [];
  function flatten(arr, count) {
   arr.forEach(function (item) {
    if (count > 0 && Array.isArray(item)) flatten(item, count - 1);
    else result.push(item);
   });
  }
  flatten(this, depth === undefined ? 1 : Math.trunc(+depth || 0));
  return result;
 });
 add(Array.prototype, 'flatMap', function (fn, ctx) {
  return this.map(fn, ctx).flat();
 });
 add(String.prototype, 'replaceAll', function (value, replacement) {
  if (value instanceof RegExp) {
   if (!value.global) throw new TypeError('Expected a global regular expression');
   return this.replace(value, replacement);
  }
  var escaped = String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return this.replace(new RegExp(escaped, 'g'), replacement);
 });
 // The .size accessor arrived several years after URLSearchParams itself.
 if (typeof URLSearchParams === 'function' && !('size' in URLSearchParams.prototype)) {
  Object.defineProperty(URLSearchParams.prototype, 'size', {
   configurable:true,
   get:function () {
    var size = 0;
    this.forEach(function () { size++; });
    return size;
   }
  });
 }
})();

;

/* ===== world.js ===== */
/* Map geography: Natural Earth, 1:110m, admin 0. Longitudes and latitudes in hundredths of a degree. */
(function(){
'use strict';
const countries=window.COORD;
let currentCounts={};const names=Object.fromEntries(countries.map(d=>[d[0],d[1]])),R=Math.PI/180,{sin,cos,min,max,sqrt,atan2,asin}=Math;
const clamp=(v,l,h)=>min(h,max(l,v)),initial=()=>({lon:17,lat:45,zoom:1});let source=window.ATLAS_GEO;
let cand=source.filter(p=>names[p[0]]);
let current,view=initial(),engine=null,failed=false;
const land=(k,sel,hot)=>!names[k]||!currentCounts[names[k]]?'#234950':sel.includes(names[k])?'#efd185':k===hot?'#8defc9':'#3f9787';
function proj(lon,lat){const c=cos(lat*R),s=sin(lat*R);return (l,b)=>{const x=R*(l-lon),y=R*b,q=cos(y)*cos(x);return [cos(y)*sin(x),s*q-c*sin(y),s*sin(y)+c*q]}}
function inv(x,y,lon,lat){
 const v=1-x*x-y*y;if(v<0)return null;
 const z=sqrt(v),s=sin(lat*R),c=cos(lat*R),b=asin(clamp(s*z-c*y,-1,1))/R,l=lon+atan2(x,c*z+s*y)/R;return [((l+540)%360)-180,b];
}
function findCountry(point){
 if(!point)return;
 const x=point[0]*100,y=point[1]*100;
 for (const [k,xy] of cand){
  let inside=false;
  for(let j=0,i=xy.length-2;j<xy.length;i=j,j+=2){
   const a=xy[i],b=xy[i+1],u=xy[j],v=xy[j+1];
   if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)inside=!inside;
  }
  if(inside)return k;
 }
}
function graticule(ctx,fn,orb){
 ctx.beginPath();ctx.strokeStyle=orb?'#20494f':'#20484d';ctx.lineWidth=orb?1.3:.67;
 for(let a=orb?-180:-50;a<=(orb?180:80);a+=10){
  for(let b=orb?-90:14;b<=(orb?90:89);b+=1){
   const [x,y]=fn(a,b);if(b===(orb?-90:14))ctx.moveTo(x,y);else ctx.lineTo(x,y)
  }
 }
 for(let b=orb?-80:20;b<=(orb?80:80);b+=10){
  for(let a=orb?-180:-60;a<=(orb?180:70);a+=1){
   const [x,y]=fn(a,b);if(a===(orb?-180:-60))ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
 }ctx.stroke()
}
function polygons(ctx,fn,orb,sel,hot){
 ctx.lineJoin='round';
 for(const [k,xy] of source){
  if(!orb&&(xy[1]<1400||xy[0]<-6000||xy[0]>7000)&&!names[k])continue;
  ctx.beginPath();
  for(let i=0;i<xy.length;i+=2){
   let [x,y]=fn(xy[i]/100,xy[i+1]/100);
   if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)
  }
  ctx.closePath();ctx.fillStyle=land(k,sel,hot);ctx.fill();
  ctx.strokeStyle=names[k]?(sel.includes(names[k])?'#fff0be':'#8bbeb0'):'#102f34';
  ctx.lineWidth=orb?(names[k]?1.3:1):names[k]?.92:.64;ctx.stroke()
 }
}
function surface(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;
}
function textureMap(c,selected){
 const ctx=c.getContext('2d'),w=c.width,h=c.height,fn=(x,y)=>[(x/360+.5)*w,(.5-y/180)*h];
 ctx.fillStyle='#0d353d';ctx.fillRect(0,0,w,h);
 graticule(ctx,fn,true);polygons(ctx,fn,true,selected);
}
function getGL(){
 if(failed||!window.THREE)return null;
 if(engine&&!engine.webgl.getContext().isContextLost())return engine;
 try{
  const T=window.THREE,can=document.createElement('canvas');
  const context=can.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true}) || can.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!context){failed=true;return null}
  const webgl=new T.WebGLRenderer({canvas:can,context,alpha:true,antialias:true,preserveDrawingBuffer:true});
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);camera.position.z=3;
  const w=webgl.capabilities.maxTextureSize>=4096?4096:2048,tex=surface(w,w/2);
  const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=Math.min(4,webgl.capabilities.getMaxAnisotropy());
  const mat=new T.MeshBasicMaterial({map});
  const mesh=new T.Mesh(new T.SphereGeometry(1,128,80),mat);
  scene.add(mesh);
  engine={can,tex,webgl,scene,camera,mesh,map,key:null};
  return engine
 }catch(e){failed=true;return null}
}
function webglFrame(engine,W,H,cy,rad,dpr,s,v){
 const {webgl,scene,camera,mesh,tex,map}=engine;
 const key=s.join('|')+JSON.stringify(currentCounts);if(key!==engine.key){textureMap(tex,s);map.needsUpdate=true;engine.key=key}
 if(engine.size!==[W,H,dpr].join()){
  webgl.setPixelRatio(dpr);webgl.setSize(W,H);engine.size=[W,H,dpr].join()
 }
 camera.top=cy/rad;camera.bottom=(cy-H)/rad;camera.left=-W/2/rad;camera.right=W/2/rad;
 camera.updateProjectionMatrix();mesh.rotation.set(v.lat*R,-Math.PI/2-v.lon*R,0,'XYZ');
 webgl.render(scene,camera)
}
function raster(ctx,W,H,cx,cy,r,tex,v,lowRes){
 const [src,w,h]=tex,ds=lowRes?.75:2;
 const dest=surface(Math.ceil(W*ds),Math.ceil(H*ds)),g=dest.getContext('2d'),img=g.createImageData(dest.width,dest.height),u32=new Uint32Array(img.data.buffer);
 const s=sin(v.lat*R),c=cos(v.lat*R),q=w/360,p=h/180;
 for(let j=0;j<dest.height;j++){
  const y=((j+.5)/ds-cy)/r,zz=1-y*y;
  if(zz<0)continue;
  for(let i=0;i<dest.width;i++){
   const x=((i+.5)/ds-cx)/r,aa=zz-x*x;if(aa<0)continue;
   const z=sqrt(aa),b=asin(clamp(s*z-c*y,-1,1))/R,l=v.lon+atan2(x,c*z+s*y)/R;
   u32[j*dest.width+i]=src[(clamp(((90-b)*p)|0,0,h-1)*w)+((((l+540)%360)*q)|0)];
  }
 }
 g.putImageData(img,0,0);ctx.drawImage(dest,0,0,W,H);
}
// One keyboard-accessible destination per country. Keep small maps free of
// labels and retain every less frequent country in the expandable row.
function shortcuts(frame, counts, pick, globe){
 const area=document.createElement('div'), row=document.createElement('div'),
       drawer=document.createElement('div'),more=document.createElement('button');
 area.className='atm-places';row.className='atm-strip';drawer.className='atm-drawer';
 row.setAttribute('role','group');drawer.setAttribute('role','group');
 const caption=globe?'转到地球背面或边缘的地区':'按品牌起源地筛选';
 row.setAttribute('aria-label',caption);
 drawer.setAttribute('aria-label',caption+' · 其他地区');
 more.type='button';more.className='atm-more';
 more.setAttribute('aria-expanded','false');drawer.hidden=true;
 area.append(drawer,row);frame.append(area);
 function toggle(show){
  drawer.hidden=!show;more.setAttribute('aria-expanded',String(show));
  more.textContent=show?'收起':more.dataset.short;
  if(show)drawer.querySelector('button')?.focus({preventScroll:true});
  else more.focus({preventScroll:true})
 }
 more.onclick=()=>toggle(drawer.hidden);
 area.onkeydown=e=>{if(e.key==='Escape'&&!drawer.hidden){e.preventDefault();toggle(false)}};
 area.onfocusout=e=>{if(!drawer.hidden&&e.relatedTarget&&!area.contains(e.relatedTarget)){
  drawer.hidden=true;more.textContent=more.dataset.short;more.setAttribute('aria-expanded','false')
 }};
 let last='';
 return (list,w)=>{
  const sorted=list.slice().sort((a,b)=>counts[b[1]]-counts[a[1]]);
  let cap=globe?(w>=540?5:w>=455?4:w>=372?3:w>=305?2:1):(w>=400?4:w>=316?3:w>=254?2:1);
  const signature=cap+':'+sorted.map(([k])=>k).join(',');
  if(signature===last)return;
  last=signature; area.hidden=!sorted.length;
  row.replaceChildren();drawer.replaceChildren();drawer.hidden=true;more.setAttribute('aria-expanded','false');
  if(globe){
   const marker=document.createElement('span');
   marker.textContent='↻ 背面及边缘';marker.className='atm-key';row.append(marker)
  }
  sorted.forEach(([k,name],i)=>{
   const b=document.createElement('button'),num=document.createElement('b');
   b.type='button';b.dataset.atlasCountry=name;b.dataset.v=name;b.className='atm-country';
   b.title=(globe?'转向':'查看')+name+' · '+counts[name]+' 个品牌';b.setAttribute('aria-label',b.title);
   num.textContent=counts[name];b.append(name,num);
   b.onclick=()=>pick(k,name);
   (i<cap?row:drawer).append(b)
  });
  if(sorted.length>cap){
   const extra=sorted.length-cap;
   more.dataset.short=globe?'另 '+extra+' ▴':'另 '+extra+' 国 ▴';
   more.textContent=more.dataset.short;
   more.title='展开其他 '+extra+' 个地区';row.append(more)
  }
  // The inline labels may be wider in another system font.
  while(row.scrollWidth>row.clientWidth+2&&row.querySelectorAll('.atm-country').length>1){
   if(!more.parentNode)row.append(more);
   drawer.prepend(more.previousElementSibling);
   const extra=drawer.childElementCount;
   more.textContent=more.dataset.short=globe?'另 '+extra+' ▴':'另 '+extra+' 国 ▴';
   more.title='展开其他 '+extra+' 个地区'
  }
 }
}
function mini(el,counts,onPick){
 destroy();currentCounts=counts;
 const frame=document.createElement('div'),c=surface(1,1),ctx=c.getContext('2d');
 frame.className='atm-overview';el.replaceChildren(frame);
 c.setAttribute('aria-hidden','true');frame.append(c);
 const strip=shortcuts(frame,counts,(_,n)=>onPick(n),false);
 const list=countries.filter(([,n])=>counts[n]>0);
 const total=max(...list.map(([,n])=>counts[n]),1);
 let hover=null,w,h,observer;
 function draw(){
  w=c.clientWidth;h=c.clientHeight;if(!w||!h)return;
  const dpr=clamp(window.devicePixelRatio||1,1,2);
  c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const xy=(l,b)=>[(l+180)*w/360,(84-b)*h/144];
  ctx.strokeStyle='#22484e';ctx.lineWidth=.55;
  ctx.beginPath();
  for(let x=0;x<360;x+=30){ctx.moveTo(x*w/360,0);ctx.lineTo(x*w/360,h)}
  for(let y=0;y<144;y+=24){ctx.moveTo(0,y*h/144);ctx.lineTo(w,y*h/144)}
  ctx.stroke();
  for(const [k,line] of source){
   const n=counts[names[k]]||0;
   ctx.beginPath();
   for(let i=0;i<line.length;i+=2){
    const q=xy(line[i]/100,line[i+1]/100);
    if(i)ctx.lineTo(...q);else ctx.moveTo(...q)
   }
   ctx.closePath();
   ctx.fillStyle=n?(hover===k?'#ffda82':'hsl(166 51% '+(42+14*sqrt(n/total))+'%)'):'#264d53';
   ctx.fill();ctx.strokeStyle='#0d333b';ctx.stroke()
  }
  for(const [k,,lon,lat] of list){
   const [x,y]=xy(lon,lat);
   ctx.fillStyle='#f4fff6';ctx.strokeStyle='#073f3e';ctx.lineWidth=.65;
   ctx.beginPath();ctx.arc(x,y,k===hover?3:1.7,0,2*Math.PI);ctx.fill();ctx.stroke()
  }
  strip(list,w)
 }
 function pick(e){
  const a=c.getBoundingClientRect(),x=(e.clientX-a.left)/a.width,y=(e.clientY-a.top)/a.height;
  const lon=x*360-180, lat=84-y*144;
  const k=findCountry([lon,lat]);
  if(k&&counts[names[k]])return k;
  // Slightly larger tap targets for tiny territories such as Switzerland.
  let near=null,limit=e.pointerType==='touch'?10:5;
  for(const [iso,,l,b] of list){
   const d=Math.hypot((lon-l)*w/360,(lat-b)*h/144);
   if(d<limit){near=iso;limit=d}
  }
  return near
 }
 function focus(k){
  if(hover===k)return;hover=k;
  c.title=k?'查看'+names[k]+'的 '+counts[names[k]]+' 个品牌':'打开世界地图';draw()
 }
 c.onpointermove=e=>{if(e.pointerType==='mouse')focus(pick(e))};
 c.onpointerleave=()=>focus(null);
 c.onclick=e=>onPick(names[pick(e)]||'');
 if('ResizeObserver' in window){observer=new ResizeObserver(draw);observer.observe(c)}
 else window.addEventListener('resize',draw);
 current=()=>{observer?.disconnect();window.removeEventListener('resize',draw);frame.remove()};
 draw()
}

function mount(el,mode,selected,counts,onPick){
 destroy();currentCounts=counts;
 const globe=mode==='globe',sel=Array.from(selected||[]),frame=document.createElement('div'),ctx=surface(1,1);
 frame.className='atm-world'+(globe?' atm-orb':'');frame.setAttribute('role','group');frame.setAttribute('aria-label',globe?'可拖动地球，点击地名选择国家':'世界地图，点击国名或地图区域筛选，可多选');
 let gl=globe?getGL():null,rasterSource,dispose=false,raf=0,drag=null,hot=null,resize,scope=new AbortController();
 const on=(node,type,fn,opt={})=>node.addEventListener(type,fn,{...opt,signal:scope.signal});
 const B=ctx.getContext('2d'),labels={};let W=0,H=0,Y=0,scale=0,dpr=1;
 ctx.className='atm-base';ctx.setAttribute('aria-hidden','true');
 if(gl){gl.can.className='atm-three';frame.appendChild(gl.can);on(gl.can,'webglcontextlost',ev=>{ev.preventDefault();failed=true;gl.can.remove();gl=null;draw()})}
 frame.appendChild(ctx);el.replaceChildren(frame);
 const setHot=k=>{
  if(hot===k)return;
  hot=k;ctx.style.cursor=hot?'pointer':globe?'grab':'default';
  request()
 };
 function select(k){if(!dispose&&names[k]&&counts[names[k]])onPick(names[k])}
 for(const [k,name] of countries){
  const label=document.createElement('button'),strong=document.createElement('b');
  label.type='button';label.className='atm-label';label.dataset.atlasCountry=name;
  label.setAttribute('aria-pressed',String(sel.includes(name)));
  label.setAttribute('aria-label',name+'，'+(counts[name]??0)+' 个品牌');
  label.title=name+' · '+(counts[name]??0)+' 个品牌，点击'+(sel.includes(name)?'取消选择':'筛选');
  strong.textContent=counts[name]??0;label.append(name,strong);
  on(label,'click',ev=>{ev.stopPropagation();select(k)});
  on(label,'pointerenter',()=>{if(!drag)setHot(k)});on(label,'pointerleave',()=>{if(hot===k)setHot(null)});
  on(label,'focus',()=>setHot(k));on(label,'blur',()=>setHot(null));
  labels[k]=label;frame.appendChild(label)
 }
 const bar=document.createElement('div');bar.className='atm-actions';const info=document.createElement('span');bar.appendChild(info);
 const act=(text,aria,fn)=>{
  const btn=document.createElement('button');btn.type='button';btn.textContent=text;btn.title=aria;btn.setAttribute('aria-label',aria);
  on(btn,'click',ev=>{ev.stopPropagation();fn()});bar.appendChild(btn);return btn
 };
 let plus,minus;
 if(globe){
  minus=act('−','缩小地球',()=>zoom(.77));plus=act('+','放大地球',()=>zoom(1.3));
  act('复位','重置视角，复位',()=>{view=initial();setHot(null);request()})
 }
 if(globe)frame.appendChild(bar);
 const orbit=globe?shortcuts(frame,counts,(k,n)=>{
  window.AtlasMap.center(n);
  if(sel.includes(n)){setHot(null);request()}
  else select(k)
 },true):null;
 function zoom(factor){
  view.zoom=clamp(view.zoom*factor,.84,4.6);setHot(null);request()
 }
 function draw(){
  if(dispose||!W||!H)return;
  const cx=W/2,displayH=H-(globe?88:0),cy=displayH/2;Y=cy;
  const v=globe?view:{lat:54.1,lon:8.65};
  const r=scale=globe?min(W*.483,displayH*.464)*v.zoom:min(W*1.57,displayH*1.49);
  const projview=proj(v.lon,v.lat);
  const at=(l,b)=>{const [x,y,z]=projview(l,b);return [cx+x*r,cy+y*r,z]};
  B.clearRect(0,0,W,H);
  if(globe){
   if(gl){
    try{webglFrame(gl,W,H,cy,r,dpr,sel,v)}catch(e){gl.can.remove();gl=null;failed=true}
   }
   if(!gl){
    if(!rasterSource){
     const tex=surface(3072,1536);textureMap(tex,sel);
     rasterSource=[new Uint32Array(tex.getContext('2d').getImageData(0,0,tex.width,tex.height).data.buffer),tex.width,tex.height]
    }
    raster(B,W,H,cx,cy,r,rasterSource,v,!!drag);
   }
   frame.dataset.renderer=gl?'three':'canvas';
   info.textContent=W<340?'拖动旋转':'拖动旋转 · 点国名筛选';
   minus.disabled=v.zoom<=.841;plus.disabled=v.zoom>=4.59;
   const rim=B.createRadialGradient(cx,cy,r*.6,cx,cy,r*1.09);
   rim.addColorStop(0,'rgba(140,228,222,0)');rim.addColorStop(.61,'rgba(0,12,19,.23)');rim.addColorStop(.79,'rgba(49,176,171,.17)');
   rim.addColorStop(.82,'rgba(116,240,221,.66)');rim.addColorStop(.83,'rgba(66,202,194,.14)');rim.addColorStop(1,'rgba(66,202,194,0)');
   B.fillStyle=rim;B.fillRect(0,0,W,H);
  }else{
   frame.dataset.renderer='map';
   B.fillStyle='#0D3036';B.fillRect(0,0,W,H);graticule(B,at,false);polygons(B,at,false,sel,hot)
  }
  // Focused countries get the first available slot. Points at the limb, on
  // the far side, or outside the zoomed viewport move into the country strip.
  const cols=[[],[]],outside=[],maxRows=max(1,1+Math.floor((displayH-40)/(W<385?35:37)));
  const order=countries.filter(([,name])=>counts[name]).map(c=>[c,...at(c[2],c[3])])
   .sort(([a,, ,p],[b,, ,q])=>Number(sel.includes(b[1]))-Number(sel.includes(a[1]))||q-p);
  const margin=max(77,W*.18);
  const inView=([,x,y,z])=>z>.44&&x>margin&&x<W-margin&&y>15&&y<displayH-15;
  const facing=order.filter(inView).sort((a,b)=>a[1]-b[1]);
  // A dense group around Europe should fan out on both sides of the globe.
  // Never drag an outlying dot across the whole view just to balance columns.
  const split=clamp(facing[Math.floor(facing.length/2)]?.[1]??W/2,W*.39,W*.61);
  for(const [c,x,y,z] of order){
   const [k,name]=c,elem=labels[k],active=sel.includes(name),over=hot===k;
   let column=x>=split?1:0;
   if(cols[column].length>=maxRows&&Math.abs(x-W/2)<W*.13)column=1-column;
   const visible=!globe||(inView([c,x,y,z])&&cols[column].length<maxRows);
   elem.hidden=!visible;
   if(!visible){delete elem.dataset.atlasCountry;outside.push(c);continue}
   elem.dataset.atlasCountry=name;
   elem.classList.toggle('atm-hot',over);
   cols[column].push({x,y,k,active,over,elem});
  }
  for(const [k,name] of countries)if(!counts[name]){labels[k].hidden=true;delete labels[k].dataset.atlasCountry}
  if(globe){
   orbit(outside,W);
   if(!outside.length)info.textContent=W<340?'可拖动旋转':'匹配地区已全部显示';
   if(!order.length)info.textContent='未匹配到地区';
  }
  for(const [j,side] of cols.entries()){
   const upper=22,bottom=displayH-18,gap=min(45,(bottom-upper)/max(side.length-1,1));
   side.sort((a,b)=>a.y-b.y);
   let prev=upper-gap;
   for(const [i,L] of side.entries()){
    const {x,y,active,over,elem}=L;
    const pos=clamp(y,prev+gap,bottom-(side.length-i-1)*gap);prev=pos;
    const boxW=elem.offsetWidth||64,boxH=elem.offsetHeight||30;
    const offset=W<350?8:W<420?12:16;
    const left=j?W-boxW-offset:offset;
    elem.style.left=Math.round(left)+'px';elem.style.top=Math.round(pos-boxH/2)+'px';
    const end=j?left-2:left+boxW+2,step=j?-1:1,bend=end+step*min(16,Math.abs(x-end)*.25);
    const color=active?'#ffdd8d':over?'#93ffdb':'#d2ede1';
    B.beginPath();B.moveTo(x,y);B.lineTo(bend,pos);B.lineTo(end,pos);
    B.lineWidth=active||over?1.55:.87;B.strokeStyle=color;
    B.globalAlpha=active||over?1:globe?.59:.84;B.stroke();B.globalAlpha=1;
    B.fillStyle=color;B.strokeStyle='#0D3036';B.lineWidth=1.25;B.beginPath();B.arc(x,y,active||over?3.85:2.65,0,Math.PI*2);B.fill();B.stroke()
   }
  }
 }
 function request(){
  if(!raf&&!dispose)raf=requestAnimationFrame(()=>{raf=0;draw()})
 }
 function fit(){
  W=frame.clientWidth;H=frame.clientHeight;if(!W||!H)return;
  dpr=clamp(window.devicePixelRatio||1,1,2);
  frame.classList.toggle('atm-mini',W<385);
  ctx.width=Math.round(W*dpr);ctx.height=Math.round(H*dpr);ctx.style.width=W+'px';ctx.style.height=H+'px';
  B.setTransform(dpr,0,0,dpr,0,0);draw()
 }
 function hit(e){
  const a=ctx.getBoundingClientRect(),x=(e.clientX-a.left)*W/a.width,y=(e.clientY-a.top)*H/a.height;
  const v=globe?view:{lat:54.1,lon:8.65};
  return findCountry(inv((x-W/2)/scale,(y-Y)/scale,v.lon,v.lat))
 }
 const fingers=new Map();let pinchRange=null;
 const distance=()=>{const [a,b]=fingers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
 on(ctx,'pointerdown',evt=>{
  if(evt.button!==0)return;
  if(globe&&evt.pointerType==='touch'){
   fingers.set(evt.pointerId,[evt.clientX,evt.clientY]);ctx.setPointerCapture(evt.pointerId);
   if(fingers.size>1){pinchRange=distance();drag=null;return}
  }
  if(drag)return;
  drag={x:evt.clientX,y:evt.clientY,lon:view.lon,lat:view.lat,id:evt.pointerId,moved:false};
  ctx.setPointerCapture(evt.pointerId)
 });
 on(ctx,'pointermove',evt=>{
  if(fingers.size>1&&fingers.has(evt.pointerId)){
   fingers.set(evt.pointerId,[evt.clientX,evt.clientY]);
   const range=distance();if(pinchRange)zoom(range/pinchRange);pinchRange=range;return;
  }
  if(!drag){if(evt.pointerType==='mouse')setHot(hit(evt));return}
  if(evt.pointerId!==drag.id)return;
  const dx=evt.clientX-drag.x,dy=evt.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<4)return;
  drag.moved=true;setHot(null);
  if(!globe)return;
  view.lon=((drag.lon-dx/(scale*R*max(.48,cos(drag.lat*R)))+180)%360+360)%360-180;
  view.lat=clamp(drag.lat+dy/(scale*R),-85,85);
  ctx.style.cursor='grabbing';request()
 });
 on(ctx,'pointerup',evt=>{
  fingers.delete(evt.pointerId);if(fingers.size<2)pinchRange=null;
  if(drag&&evt.pointerId===drag.id){
   const moved=drag.moved;drag=null;ctx.style.cursor=globe?'grab':'default';
   if(!moved){const k=hit(evt);if(k)select(k);else request()}else request()
  }
 });
 on(ctx,'pointercancel',e=>{fingers.delete(e.pointerId);drag=null;pinchRange=null;request()});
 on(ctx,'pointerleave',()=>{if(!drag)setHot(null)});
 if(globe)on(ctx,'wheel',evt=>{
  evt.preventDefault();zoom(Math.exp(-clamp(evt.deltaY,-240,240)*.002))
 },{passive:false});
 if('ResizeObserver'in window){resize=new ResizeObserver(fit);resize.observe(frame)}else on(window,'resize',fit);
 current=()=>{dispose=true;scope.abort();resize?.disconnect();cancelAnimationFrame(raf);frame.remove();rasterSource=null};
 fit()
}
function destroy(){if(current){current();current=null}}
window.AtlasMap={geography(data){source=data;cand=data.filter(p=>names[p[0]])},mount,mini,destroy,center(name){const q=countries.find(p=>p[1]===name);view=q?{lon:q[2],lat:q[3],zoom:1}:initial()}};
})();


;

/* ===== archive.js ===== */
'use strict';
// 本地资料仅从 file: 加载。公开数据与内部摘录分别生成。
const LIB=null;
const fullProfiles=window.INTEL.brands.slice(),coreBrands=fullProfiles.filter(b=>b.type==='品牌');
const editionEvents=INTEL.events.slice();
if(LIB){
 window.INTEL.events=LIB.events;window.INTEL.brands.push(...LIB.extras)}
const knownCatalog=new Map(INTEL.brands.map(b=>[b.id,b]));
for(const v of INTEL.catalog||[]){
 const prior=knownCatalog.get(v.id);
 if(prior){
  if(!prior.lite)throw Error('catalog overlap');
  const custom={alias:[prior.alias,v.alias].filter(Boolean).join(' '),lines:[...new Set([...(prior.lines||[]),...(v.lines||[])])],origin:v.origin||prior.origin};
  Object.assign(prior,v,custom);
 }else{INTEL.brands.push(v);knownCatalog.set(v.id,v)}
}
const mapBrands=INTEL.brands.filter(b=>b.type==='品牌'&&b.origin);
const subjects=new Map();
for(const e of window.INTEL.events) for(const id of e.ids){if(!subjects.has(id))subjects.set(id,[]);subjects.get(id).push(e)}
let maxVisible=8,dateMode='all',docTerm='',openDoc='',docPage='',studyFilter='',studyText='',oldScope='';
const sectionNames={overview:'品牌与定位',history:'历史与股权',products:'产品',market:'市场与渠道',finance:'财务',view:'分析与预测'},
evidenceLabel={report:'简报摘录',primary:'含一手来源',media:'媒体报道或整理',sponsored:'品牌赞助访谈',user:'用户讨论',uncertain:'原报缺外链'},
studyRows=k=>LIB?.study[k]||[],directData=b=>({full:!b.lite,all:true,cohort:b.finance.some(i=>F[i]?.sample43),study:studyRows(b.id).length>0,events:subjects.has(b.id),goout:showMagazineBrand(b.id)})[flt.collection||'full'],
uniqueChannels=b=>(b.channels||[]).filter(m=>!flt.channel||m.channel===flt.channel),
marketOK=(b,c)=>uniqueChannels(b).some(m=>m.country===c),

docPageName=(d,n)=>d.pages[n]?.tab||('第 '+n+' 页'),
docUri=(d,n='')=>d.where+(/\.pdf$/i.test(d.file)&&n?'#page='+n:''),
baseName=d=>d.file.split('/').pop(),
backup=d=>/\/(backup|备份)\//i.test(d.file),
dateHint=e=>({'公开日期':'公开日','报告日期':'简报日','简报标注':'简报标注','事件日':'事件日','登记日':'登记日'})[e.basis]||'日期待核',
effectiveTime=()=>LIB?.synced||D.time,
activeStamp=()=>effectiveTime().replace('T',' '),
openLabel=(r)=>r.date+' · '+(r.page?'第 '+r.page+(r.end&&r.end!==r.page?'–'+r.end:'')+' 页':'Word')+' · '+(r.observation?'补充观察':'第 '+r.row+' 条');
function journal(e){
 let rs=e.refs||[];
 return (e.related?.length?'<p>相关主体　'+e.related.map(i=>linkB(i)).join('、')+'</p>':'')+
 (rs.length?`<h3>原简报 · ${rs.length} 处记录</h3>${rs.map(r=>`<details class="cut"><summary>${esc(openLabel(r))}　${esc(r.brand)}</summary><p>${esc(r.text)}</p>${r.recovered?'<p>链接从同日的原始记录补回。</p>':''}${r.where?ext(r.where,r.file):esc(r.file)}</details>`).join('')}`:'')
}
function newsBand(){
 const when=effectiveTime().slice(0,10),msg=[];
 if(when!==date||D.time.slice(0,10)!==date)msg.push('今天还没有完成更新，以下是上次发布的内容。');
 else if(D.checks?.news?.failed>0)msg.push('部分新闻来源暂时不可用。');
 if(LIB&&!D.brief?.independent&&D.brief?.last?.slice(0,10)!==date)msg.push('今日晨报尚未同步。');
 return msg.length?'<div class="oldStamp">'+msg.join(' ')+btn('查看情况','status','','text')+'</div>':'';
}
function lastBrief(){
 if(!LIB)return '';
 return LIB.events.flatMap(e=>(e.refs||[]).map(r=>r.date)).sort().at(-1)||'';
}
const briefDate=lastBrief();
function runSummary(){
 if(!LIB)return '';
 const s=LIB.stats;
 return `<p>首次归档的 ${s.pdf} 份 PDF 共 ${s.rows} 条主表记录，合为 ${s.archived} 件事。另有 ${s.watch} 条补充观察。当前收录 ${s.wordDocs} 份 Word、${s.word} 条。加入网站资料后再次去重。</p>
 <p>主表保留 ${s.histLinks} 个链接位置，含 ${s.histUnique} 个不同网址。${s.noLinks} 条无外链。保留链接不表示今天逐条打开核实过。</p>
 <p>研究库只采用 PDF 和 PPT，共 ${s.papers} 份。财务数字另附公开出处。${s.ocr} 页用文字识别，图表和原数请对照原件。</p>
 <p>未归档 ${s.unassigned} 条，疑似重复 ${s.possible} 对，读取提示 ${s.warnings.length} 条。日期依次采用公开日期、简报标注、简报日期。后者可能晚于实际发生日。</p>
 <div class="row wrap">${ext('#','下载逐条归档清单')}${btn('研究资料库','papers','','soft')}</div>`
}
function closeLook(b){
 let check=D.checks?.news,miss=!!check?.success&&(!check.success.includes(b.monitorAs||b.id)||check.partialIds?.includes(b.monitorAs||b.id));
 return `<div class="modstatus"><span>${LIB&&miss?'本轮检索覆盖有限':''}</span>${financeLabel(b)}
 ${studyRows(b.id).length?btn('研究 '+studyRows(b.id).length+' 页 →','detail','study','text'):''}</div>`
}
function readPage(id,n,back=''){
 const d=LIB.docs[id],q=d?.pages[n];if(!q)return;
 const ix=Object.keys(d.pages),i=ix.indexOf(String(n)),urls=all(q.links.filter(u=>/^https?:\/\/[^\s]+$/i.test(u)));
 dialog(docPageName(d,n)+' · '+(q.ocr?'图片识别':'内部资料'),`<div class="row wrap">${back?btn('← '+(back==='file'?'整份资料':'返回搜索'),'docback',back):''}${i>0?btn('上一页','page',id+','+ix[i-1]+','+back):''}${i+1<ix.length?btn('下一页','page',id+','+ix[i+1]+','+back):''}</div>
 <h3>${ext(docUri(d,n),baseName(d))}</h3>
 <p class="hint">${q.ocr?'文字识别可能有误。':''}表格与图形请对照原文件。报告中的估计和建议保留原写法。</p>
 <div class="pageText">${esc(q.lines.join('\n')||'本页为图表或图像，请查看原件。')}</div>
 ${q.notes.length?'<details class="cut"><summary>演讲备注</summary><div class="pageText">'+esc(q.notes.join('\n'))+'</div></details>':''}
 ${urls.length?'<h3>该页原始链接</h3>'+urls.map((u,i)=>'<p>'+ext(u,(i+1)+' · '+u.split('/')[2])+'</p>').join(''):''}`)
}
function researchBox(id,cat='',limit=4){
 const idx=studyRows(id);
 if(!idx.length)return '';
 const active=cat==='study'?studyFilter:cat==='overview'?'':cat,term=cat==='study'?norm(studyText):'';
 let a=idx.filter(r=>!active||r.cat===active);
 if(term)a=a.filter(r=>{let d=LIB.docs[r.doc],p=d.pages[r.p];return norm([baseName(d),...p.lines,...p.notes].join(' ')).includes(term)});
 a.sort((x,y)=>Number(y.focus)-Number(x.focus)||Number(backup(LIB.docs[x.doc]))-Number(backup(LIB.docs[y.doc]))||x.doc.localeCompare(y.doc)||x.p-y.p)
 if(!a.length&&cat!=='study')return '';
 const grouped=new Map();
 for(let r of a){let rows=grouped.get(r.doc)||[];rows.push(r);grouped.set(r.doc,rows)}
 let out=[...grouped].slice(0,limit).map(([k,rs])=>{
 let d=LIB.docs[k],r=rs[0],full=cat==='study';
 return `<div class="paper"><span class="eyebrow">${backup(d)?'备份版本　':''}${rs.some(v=>v.focus)?'重点研究':'正文提及'}　·　${rs.length} 页</span>
 <h3>${btn(esc(baseName(d)),'paper',k,'titlelink')}</h3>
 ${rs.slice(0,full?rs.length:1).map(v=>`<button class="paperline" data-act="page" data-v="${v.doc},${v.p}"><small>${sectionNames[v.cat]} · ${esc(docPageName(d,v.p))}</small><span>${esc(v.short||'查看图表与原文')}</span></button>`).join('')}</div>`
 }).join('')
 return `<section class="section research"><div class="row wrap"><h2>本机研究 · ${a.length} 页</h2><span class="sp"></span>${cat!=='study'?btn('查看全部资料 →','detail','study','text'):''}</div>
 ${cat==='study'?'<p class="hint">打开页码查看摘录与链接。预测、估算及评论沿用原报告的判断。版本之间未合并计算。</p><div class="row wrap">'+opt('studyFilter','资料分类',[['','所有栏目'],...Object.entries(sectionNames).filter(([v])=>idx.some(r=>r.cat===v))],studyFilter)+'<input class="in" id="researchQ" type="search" placeholder="搜这家品牌的资料" value="'+esc(studyText)+'"></div>':''}
 <div id="researchRows">${out||'<p class="hint">该条件下没有匹配页。</p>'}</div></section>`
}

let normalizedPages;
function paperList(){
 let term=norm(docTerm), res=[];
 if(term&&!normalizedPages){
   normalizedPages=new Map();
   for(let [k,d]of Object.entries(LIB.docs)) normalizedPages.set(k,Object.entries(d.pages).map(([i,p])=>[i,norm([...p.lines,...p.notes].join(' '))]))
 }
 for(let [k,d]of Object.entries(LIB.docs).sort(([,a],[,b])=>Number(norm(baseName(b)).includes(term))-Number(norm(baseName(a)).includes(term))||Number(backup(a))-Number(backup(b)))){
  let hit=!term||norm(d.file).includes(term),pages=term?normalizedPages.get(k).filter(([i,s])=>s.includes(term)):[];
  if(hit||pages.length)res.push(`<div class="paper"><span class="eyebrow">${backup(d)?'备份　':''}${esc(d.file.split('/')[0])}　·　${Object.keys(d.pages).length} 页</span>
  <h3>${btn(esc(baseName(d)),'paper',k,'titlelink')}</h3>
  <div class="row wrap">${pages.slice(0,12).map(([p])=>btn(esc(docPageName(d,p)),'page',k+','+p+',list','tag')).join('')}${pages.length>12?btn('共 '+pages.length+' 处 →','paper',k,'text'):''}</div></div>`)
 }
 return '<p class="hint">匹配 '+res.length+' 份，含备份文件。</p>'+res.join('')
}
function showPapers(){
 dialog('本机研究库 · '+LIB.stats.papers+' 份',`<input id="papersQ" class="in" type="search" value="${esc(docTerm)}" aria-label="搜报告" placeholder="搜报告、正文或备注，例如 静安、渠道、库存">
 <p class="hint">原报告和内部判断按文件保留。重复版本不累计到品牌财务。</p><div id="paperList">${paperList()}</div>`)
}
function onePaper(k){
 openDoc=k;let d=LIB.docs[k],t=norm(docTerm),rs=Object.entries(d.pages),ids=B.filter(b=>studyRows(b.id).some(a=>a.doc===k&&a.focus));
 if(t)rs.sort(([,a],[,b])=>Number(norm([...b.lines,...b.notes].join(' ')).includes(t))-Number(norm([...a.lines,...a.notes].join(' ')).includes(t)))
 dialog(baseName(d),`<div class="row wrap">${btn('← 研究库','papers')} ${ext(d.where,'打开原件')}</div>
 <p class="hint">${esc(d.file)}　${t?'优先显示含检索词的页。':''}</p>
 ${ids.length?'<div class="row wrap">'+ids.slice(0,18).map(b=>linkB(b.id,'soft')).join('')+'</div>':''}
 ${rs.map(([p,v])=>`<button class="paperline" data-act="page" data-v="${k},${p},file"><small>${esc(docPageName(d,p))}${v.ocr?' · 识别':''}</small><span>${esc(v.lines.join(' · ').slice(0,104)||'图表或图像，请打开原件')}</span></button>`).join('')}`)
}
function associations(b){
 if(b.id==='goldwin-group')return '<div class="row wrap relative">自有品牌 '+linkB('goldwin','soft')+'<a class="soft" href="#brand/tnf/market">北面 · 日韩经营关系 →</a></div>';
 if(b.id==='tnf')return '<div class="row wrap relative">日韩商标权人 '+linkB('goldwin-group','soft')+'</div>';
 let grp=norm(b.name);
 let keys={'goldwin-group':['goldwin','tnf'],fenixoutdoor:['fjallraven','hanwag','devold'],schwan:['ortovox','deuter','maiersports','gonso'],tecnica:['lowa','nordica'],k2korea:['k2outdoor','eider'],abcmart:['danner'],compass:['511'],helenoftroy:['osprey','hydroflask'],decathlon:['quechua','forclaz','simond'],vfcorp:['altra','tnf'],amer:['arcteryx','salomon'],deckers:['hoka'],oberalp:['salewa','dynafit'],yeti:['mysteryranch'],clarus:['blackdiamond'],wolverine:['merrell']};
 let links=all([...(keys[b.id]||[]),...Object.keys(keys).filter(k=>keys[k].includes(b.id)),...fullProfiles.filter(v=>v.id!==b.id&&norm(v.company)===grp).map(v=>v.id)]).filter(i=>byId[i]);
 return links.length?'<div class="row wrap relative">'+(isBrandGroup(b)?'相关品牌档案 ':'相关档案 ')+links.map(i=>linkB(i,'soft')).join('')+'</div>':''
}
function extraPanels(b){
 const linked=E.filter(x=>x.related?.includes(b.id));
 if(!linked.length)return '';
 return `<section class="section"><details><summary>关联提及 · ${linked.length} 条</summary><p class="hint">下列事项的主角是其他主体，未计入本品牌动态。</p>${linked.map(e=>`<div class="point"><time>${e.date}</time>${btn(esc(e.title),'event',e.id,'text')}</div>`).join('')}</details></section>`
}
function excerpt(e){
 let t=e.title,s=e.summary||'';
 if(s.startsWith(t.replace(/…$/,''))){
   let h=s.split(/[。！？\n]/)[0];
   if((h.length<13||norm(h)===norm(brand(e.ids[0])))&&s.length>h.length+1){s=s.slice(h.length+1).trimStart();h=s.split(/[。！？\n]/)[0]}
   let z=h.length<=77?h:(h.match(/^.{18,72}(?=[，；。：])/u)?.[0]||h);
   t=z||t;
   if(s.startsWith(t))s=s.slice(t.length).replace(/^[，；。：\s]+/u,'')
 }
 return [t,s]
}

function searchReadout(){
 let a=D.checks?.news;if(!a?.engines)return '';
 let g=a.engines.google,b=a.engines.bing;
 let desc=(title,e)=>`<p><b>${title}</b>　请求 ${e.tried} 组，可读 ${e.ok} 组，有结果 ${e.positive} 组。${Object.entries(e.errors||{}).map(([k,n])=>esc(k)+' × '+n).join('，')}</p>`;
 return `<section class="sourcereport"><h3>新闻检索 · ${a.passed} / ${a.requests} 组可读</h3>
 <span class="sub">${a.since.slice(0,16).replace('T',' ')} 至 ${a.until.slice(0,16).replace('T',' ')}　北京时间</span>
 <p>${a.entities} 个监测对象。${a.positive} 组返回时间窗内的线索，${a.empty} 组没有结果，${a.failed} 组未能读取。${a.bingOnlyEmpty?'其中 '+a.bingOnlyEmpty+' 组只有 Bing 可读且没有结果，仍有漏查可能。':''}</p>
 ${desc('Google',g)}${desc('Bing',b)}
 <p>同一组可用两家检索，任一家返回有效订阅就计入可读。Google 限流时会转查 Bing。${a.distinct?'本轮按完整网址去重后有 '+a.distinct.toLocaleString()+' 条线索。':''}核对原文及新旧事件后再计入动态。</p>
 ${a.partialIds?.length?'<details><summary>仅部分检索渠道可用 · '+a.partialIds.length+' 个对象</summary><p>'+esc(a.partialIds.map(i=>brand(i)||i).join('、'))+'</p></details>':''}
 </section>`
}

// Keep news, history and research addressable without turning every archive into a row of menus.
function profileShortcuts(b,rows,hasHistory,papers){
 const events=btn('看动态 '+rows.length+' →','detail','events','text');
 const historyLink=hasHistory?btn(isRetailer(b)?'渠道沿革':isBrandGroup(b)?'集团沿革':'品牌沿革','detail','history','text'):'';
 const researchLink=papers.length?btn('研究资料 '+papers.length,'detail','study','text'):'';
 return `<div class="od-profile-lead">${latestShortcut(b)}<div class="od-profile-jumps">${events}${historyLink}${researchLink}</div></div>`
}
// Each source keeps its original market label. A joint announcement counts once, even when it names two markets.
function marketDigest(rows){
 const sample=rows.slice(1).filter(e=>days(e.date)>=0&&days(e.date)<30&&e.region);
 const sets=new Map();
 for(const row of sample){
  const k=row.region.trim();if(!k)continue;
  if(!sets.has(k))sets.set(k,[]);
  sets.get(k).push(row)
 }
 if(sets.size<2)return '';
 const items=[...sets].map(([region,a])=>{
  const head=a[0];
  const entry=x=>`<button data-act="event" data-v="${esc(x.id)}"><small>${esc(x.date.slice(5))}　${esc(x.kind)}</small>${esc(excerpt(x)[0])}</button>`;
  return `<div class="od-market-line"><div><b>${esc(region)}</b><small>${a.length} 条</small></div><div>${entry(head)}${a.length>1?`<details><summary>另 ${a.length-1} 条</summary>${a.slice(1).map(entry).join('')}</details>`:''}</div></div>`
 });
 return `<section class="od-market-digest"><h2>近 30 天 · 各地其他动态</h2>${items.slice(0,5).join('')}${items.length>5?'<details><summary>再看 '+(items.length-5)+' 组</summary>'+items.slice(5).join('')+'</details>':''}</section>`
}
function profileEventFeed(b,rows){
 const arr=rows.filter(a=>(!+period||days(a.date)>=0&&days(a.date)<+period)&&inGroup(a,subkind));
 const controls=opt('periodInArchive','动态时间范围',[['30','近 30 天'],['90','90 天'],['all','全部时间']],period).replace('data-k="periodInArchive"','data-archive-period');
 const filter=opt('subkind','档案动态类别',[['','所有类别'],...groupChoices,...allKinds],subkind);
 const tools=rows.length?`<div class="od-news-opts">${controls}${filter}</div>`:'';
 const head=`<div class="sec row wrap od-profile-events"><h2>动态 · ${arr.length} 条</h2>${tools}</div>`;
 const calendar=brandMonths(rows);
 const more=rows.length?`<details class="od-news-stats" ${monthYear||monthPick?'open':''}><summary>分类统计${calendar?'与品牌月历':''}</summary>${readerMix(rows)}${eventBreakdown(arr)}${calendar}</details>`:'';
 const body=arr.length?arr.map(e=>eventCard(e)).join(''):none(rows.length?'当前时间或类别没有匹配动态':'本版暂未收录相关动态',rows.length?'可调整日期或类别。':'资料覆盖有限，不能据此判断近期没有活动。',rows.length?btn('查看全部历史','historyAll'):'');
 return head+more+body+extraPanels(b)+groupContext(b.id)
}
document.addEventListener('change',ev=>{
 if(ev.target.hasAttribute('data-archive-period')){period=ev.target.value;render(true)}
});


// Switching panes can replace a tall profile header with a shorter one.
document.addEventListener('click',ev=>{
 const hit=ev.target.closest('[data-act="detail"]');
 if(!hit||cur!=='brand')return;
 const currentId=loc;
 requestAnimationFrame(()=>{
  if(cur!=='brand'||loc!==currentId)return;
  if(detail==='overview')scrollTo(0,0);
  else if(document.querySelector('.od-archive-tabs')?.getBoundingClientRect().top<document.querySelector('#bar').getBoundingClientRect().bottom)
    document.querySelector('.od-archive-tabs').scrollIntoView({block:'start'})
 });
});


;

/* ===== evidence.js ===== */
'use strict';
// Scope is explicit. The annual chart reads only verified series from D.fin.
let evidenceCache;
function evidenceFor(id){
 if(!evidenceCache){
  const pub=D.evidence||{}, local=LIB?.evidence||{}, ann=local.annotations||{};
  evidenceCache=new Map(B.map(b=>[b.id,{facts:[],mentions:[],issues:[],routes:[]}]));
  const push=(ids,k,row)=>ids.forEach(i=>evidenceCache.get(i)?.[k].push(row));
  for(const k of ['facts','issues','routes'])for(const x of [...(pub[k]||[]),...(local[k]||[])])push(x.ids,k,x);
  for(const e of E){
   if(e.kind!=='财务'&&!ann[e.id])continue;
   for(const i of new Set([...e.ids,...(e.related||[])])){
    const target=evidenceCache.get(i);
    if(!target || target.facts.some(f=>e.links.some(s=>s.split('#')[0]===f.url.split('#')[0])))continue;
    target.mentions.push({e,meta:ann[e.id],related:!e.ids.includes(i)});
   }
  }
 }
 return evidenceCache.get(id)||{facts:[],mentions:[],issues:[],routes:[]};
}
function financeCount(id){const z=evidenceFor(id);return z.facts.length+z.mentions.length}
function financeLabel(b){
 let n=financeCount(b.id);
 const a=[b.finance.length?b.finance.length+' 份相关报表':'',n?n+' 条补充资料':''].filter(Boolean);
 return btn('财务　'+(a.join(' · ')||'查来源'),'detail','finance','text')
}

function financeFactNote(f){
 const split=f.note.indexOf('按欧洲央行 ');
 if(split<0||!D.financeFx)return `<p>${esc(f.note)}</p>`;
 return `<p>${esc(f.note.slice(0,split).trim())}</p><details class="factFx"><summary>核对人民币汇率</summary><p>${esc(f.note.slice(split))} ${ext(D.financeFx.source,'欧洲央行原始报价')}</p></details>`
}
function evidenceRows(b){
 const z=evidenceFor(b.id),present=z.facts.length+z.mentions.length;
 const issues=z.issues.map(issue=>`<div class="whyDiff"><h3>${esc(issue.title)}</h3><p>${esc(issue.note)}</p><div class="row wrap">${issue.items.map(i=>i.url?ext(i.url,i.label):btn(esc(i.label),'page',i.doc+','+i.p,'text')).join('')}</div></div>`).join('');
 const fact=f=>`<article class="fstory">
 <div><div class="ftype ${/估计|预测/.test(f.kind)?'tentative':''}">${esc(f.kind)}</div>
 <div class="fwhen">${esc(f.period)}</div><div class="fsmall">${esc(f.scope)} · ${esc(f.entity)}</div></div>
 <div><strong>${esc(f.metric)}　${esc(f.value)}</strong>${financeFactNote(f)}
 <div class="row wrap">${ext(f.url,f.source)}<small>${f.date?'发布 '+esc(f.date):'未标发布日期'}　核对 ${esc(f.checked)}</small></div></div></article>`;
 const mention=({e,meta:m,related})=>{
  const host=e.links[0]?new URL(e.links[0]).hostname.replace(/^www\./,''):'';
  const lead=m?esc(m.metric)+(m.value?'　'+esc(m.value):''):esc(excerpt(e)[0]);
  return `<article class="fstory"><div><div class="ftype">${related?'关联主体 · ':''}${esc(e.refs?.length?'简报线索':e.by)}</div>
  <div class="fwhen">${esc(m?.period||e.region||'')}</div><div class="fsmall">${esc(m?.entity||e.ids.map(brand).join(' / '))}</div></div>
  <div><strong>${lead}</strong><p>${esc(m?.note||excerpt(e)[1])}</p>
  <div class="row wrap">${host?ext(e.links[0],host):''}${btn('详情与出处','event',e.id,'text')}<small>${dateHint(e)} ${esc(e.date)}</small></div></div></article>`
 }
 let list=z.facts.map(fact).concat(z.mentions.map(mention));
 const rows=list.slice(0,4).join('')+(list.length>4?'<details><summary>其余 '+(list.length-4)+' 条资料</summary>'+list.slice(4).join('')+'</details>':'');
 let routes=z.routes.map(r=>`<div class="froute"><b>${esc(r.name)} · ${esc(r.channel)}</b><p>${esc(r.scope)}</p><div class="row wrap">${r.links.map(([l,u])=>ext(u,l)).join('')}</div></div>`).join('');
 if(!present&&!routes&&!issues)return '';
 return `<section class="evidences">${issues}
 ${present?'<h2>财务与经营补充资料 <small>'+present+' 条</small></h2><p class="fsmall">季度与年度分开看。集团和分部不能相加。</p>'+rows:''}
 ${routes?'<details '+(!present&&!b.finance.length?'open':'')+'><summary>可查的报表与来源</summary>'+routes+'</details>':''}</section>`
}
function eventBreakdown(events){
 let kinds=new Map();
 for(const e of events)kinds.set(e.kind,(kinds.get(e.kind)||0)+1);
 return events.length?'<div class="eventmix">当前结果　'+[...kinds].sort((a,b)=>b[1]-a[1]).map(([k,n])=>esc(k)+' '+n).join('　')+'</div>':''
}
function brandSale(id){
 return id&&evidenceFor(id).facts.find(x=>x.scope==='单品牌'&&x.metric==='销售额'&&x.kind==='官方披露')
}
function hitReports(b){
 const k=flt.fin;
 if(!k)return '';
 if(k==='brand'&&brandSale(b.id))return brandSale(b.id).period+' · '+brandSale(b.id).value;
 if(k==='clues')return '财务与经营补充资料 '+financeCount(b.id)+' 条';
 return subjectIDs(b).filter(i=>predicate(k,{finance:[i]})).map(i=>{
  const z=F[i],value=['up','down'].includes(k)?'收入同比 '+pct(yoy(z,4)):['profit','loss','turn'].includes(k)?'净利润 '+money(z.net[4]):'收入 '+money(z.rev[4]);
  return z.label+'（'+z.scope+'） · '+fiscalStamp(z,4)+' · '+value
 }).join(' / ')
}


// One reviewed argument, with independent views for industry, entity and event.
function researchStamp(t){
 const x=[...(t.prior||[]),t].reverse().find(v=>!v.internal&&v.change!=='复核不变')||t;
 const update=(D.tracks||[]).find(v=>v.key===t.key)?.milestones.filter(r=>r.result).map(m=>m.id+'@'+m.checked).join(',');
 return (x.reviewedAt||x.checked)+(update?'|'+update:'')
}
function readerNotes(){return (D.research?.items||[]).filter(t=>t.state==='定稿')}
function noteCheckDate(t){const c=opChecks(t);if(c.length)return c.map(v=>v.checked).sort()[0];return t.key==='jp-outerwear-prices'&&D.outerwear?D.outerwear.checked:(D.tracks||[]).find(x=>x.key===t.key)?.checked||t.checked}
function noteStatus(t){
 if(t.change==='推翻')return '已撤回';
 if(opChecks(t).some(x=>x.blocked||x.due<=date))return '待复核';
 const track=D.tracks?.find(x=>x.key===t.key);
 if(track&&(track.blocked||track.due<=date||track.milestones.some(m=>!m.result&&m.due<=date)))return '待复核';
 if(t.pending?.length||days(noteCheckDate(t))>30)return '待复核';
 return '';
}
function proofList(t){
 return '<ol>'+t.proof.map(bit=>{
  const v=D.research.sources[bit.ref];
  return `<li>${proofMoney(bit.text)}<div>${ext(v.url,v.by)} <time>${esc(v.date.length===4?v.date+' 年 · 日期未详':v.date)}</time></div><small>${esc(v.locator)}</small></li>`
 }).join('')+'</ol>'
}
document.addEventListener('toggle',event=>{
 const el=event.target;
 if(!el.open||!el.matches('details.idea'))return;
 const target=el.querySelector('[data-od-proof]');
 if(!target)return;
 const show=()=>{
  target.textContent='正在获取依据…';
  window.odPart('notes').then(()=>{
   const row=readerNotes().find(v=>v.key===target.dataset.odProof);
   if(row&&target.isConnected)target.outerHTML=noteDetail(row)
  },()=>{target.innerHTML='<button class="text">点击重新获取依据</button>';target.firstChild.onclick=show})
 };show()
},true);
function noteDetail(t){
 if(t.odProofCount!==undefined)return '<div data-od-proof="'+esc(t.key)+'"></div>';
 const issuers=all(t.proof.map(p=>D.research.sources[p.ref].issuer));
 const seriesLink=t.series?.length?industryUrl({topic:D.industry.find(s=>t.series.includes(s.series))?.topic}):'';
 return `<div class="argument">
 ${t.pending?.length?'<div class="pending">'+esc(t.pending.join(' · '))+'，先参考上次判断。</div>':''}
 ${t.delta?'<p><b>'+(t.prior?.at(-1)?.internal?'发布前复核　':'这次改了什么　')+'</b>'+esc(t.delta)+'</p>':''}
 ${t.why?'<p class="whyNote">'+esc(t.why)+'</p>':''}<h4>依据</h4>${proofList(t)}
 <h4>可信程度 · ${esc(({A:'高',B:'中',C:'待验证'})[t.level])}</h4>
 <p>${esc(t.reason)}</p><small>资料来自${esc(issuers.join('、'))}。同一机构的多篇材料合计一个来源。</small>
 <h4>还不能说明什么</h4><p>${esc(t.limit)}</p>
 <h4>下一步看什么</h4><p>${esc(t.revisit)}</p>
 <div class="argRefs">${cur!=='research'?`<a class="soft" href="${perm(t)}">查看完整研究 →</a>`:''}${t.ids.filter(i=>cur!=='brand'||loc!==i).map(i=>linkB(i,'soft')).join('')}
 ${seriesLink&&cur!=='industry'?'<a class="soft" href="'+esc(seriesLink)+'">查看行业数据 →</a>':''}</div>
 <div class="od-next">${lensItems().filter(x=>x.research.includes(t.key)).map(x=>`<div><a class="text" href="${caseHref(x)}">${esc(x.due?checkpointText(x):'看验证办法')} →</a>${followLens(x)}</div>`).join('')}</div>
 ${t.prior?.length?'<details class="oldIdea"><summary>历次判断 · '+t.prior.length+'</summary>'+[...t.prior].reverse().map(q=>'<h4>'+esc((q.internal?'发布前初读 · ':'')+(q.reviewedAt||q.checked).replace('T',' ')+'　'+q.title)+'</h4><p>'+esc(q.why||q.reason)+'</p>'+(q.delta?'<p>'+esc(q.delta)+'</p>':'')+proofList(q)+'<p>改判条件　'+esc(q.revisit)+'</p>').join('')+'</details>':''}
 <details class="rankRule"><summary>怎样评可信程度</summary><p>高，原文直接支持、能复算，或经独立来源交叉验证。中，证据支持方向，样本、市场或时段有限。待验证，证据间接或存在冲突。转载同一消息只算一个来源。等级只适用于本条判断。</p></details>
 <small>${esc(t.author)} · ${esc(t.checked)}${t.state==='试读'?' · 试读稿，未经人工审定':''}</small>
 </div>`
}
function ideaCard(t,brief=''){
 const status=noteStatus(t);
 const line=brief||t.title;
 return `<details class="idea ${brief?'impact':''}" data-idea="${esc(t.key)}">
 <summary><span class="ideaTitle">${brief?'<em>AI 解读</em>':''}${esc(line)}</span>
 <span class="ideaFoot"><b>可信度${trust(t)} · ${brief?'':esc(t.source)+' ' }${t.origins===1?'单源':t.origins+' 源'}</b>
 ${brief?'':'<span>'+esc(t.basis)+'</span>'}<time>${esc(t.checked.slice(0,4)===date.slice(0,4)?t.checked.slice(5):t.checked)}</time><i>依据 ${t.odProofCount??t.proof.length} 条</i></span></summary>
 ${brief?'<div class="impactFull">'+esc(t.title)+'</div>':''}${noteDetail(t)}</details>`
}
function eventReading(id,inPanel=false){
 const t=readerNotes().find(r=>r.impact[id]);
 if(!t||noteStatus(t)==='已撤回'||(cur==='brand'&&detail==='overview'&&t.scope==='主体'&&t.ids.includes(loc)&&!inPanel))return '';
 return ideaCard(t,t.impact[id])
}
function noteList(rows,head){
 return rows.length?'<section class="researchDesk"><div class="noteHead"><strong>'+esc(head)+'</strong><small>'+(rows[0].state==='试读'?'AI 试读 · ':'')+esc(rows[0].tag)+'</small></div>'+rows.map(t=>ideaCard(t)).join('')+'</section>':''
}
function researchProfile(id){
 const own=readerNotes().filter(t=>t.scope==='主体'&&t.ids.includes(id));
 const related=readerNotes().filter(t=>t.scope==='跨品牌'&&t.ids.includes(id));
 return noteList(own,'当前判断')+(related.length?'<details class="otherNotes"><summary>跨品牌对照 · '+related.length+'</summary>'+related.map(t=>ideaCard(t)).join('')+'</details>':'')
}
function researchSeries(d,list){
 if(list.length<2||sectorFilters.year)return '';
 return noteList(readerNotes().filter(x=>x.scope==='行业'&&x.series[0]===d.series),'研究判断')
}


;

/* ===== discover.js ===== */
'use strict';
// Search within a single source, or within that source and the brand's own name.
// Joining the raw strings would allow matches crossing unrelated fields.
let discoveryRows, resultCache;
const tokens=s=>String(s||'').normalize('NFKC').split(/[\s、，,；;|]+/).map(norm).filter(Boolean);
const splitQuery=s=>String(s).split(/[、，,;；\n]/).map(x=>x.trim()).filter(x=>norm(x));
const locMatch=(text,t)=>t.length>1&&t.endsWith('系')?text.replaceAll('系列','').includes(t):text.includes(t);
function searchRecords(){
 return discoveryRows||(discoveryRows=B.map(indexSearchBrand))
}
function indexSearchBrand(b){
   const names=[b.name,b.id,...tokens(b.alias)].map(norm).filter(Boolean),shortTokens=new Set([...names,...tokens(b.name)]);
   const rows=[];
   function add(pane,title,info,...values){
    const keys=[title,info,...values].filter(Boolean);
    rows.push({pane,title,info,keys:keys.map(norm),short:new Set(keys.flatMap(tokens))})
   }
   const g=relationsIndex();
   for(const k of kinKeys(b.id)){
     const peer=byId[k]||g.nodes.get(k);
     const edge=g.by.get(b.id)?.find(z=>z.from===k||z.to===k);
     const rel=edge?[edge.market,edge.kind,edge.state==='现行'?'':edge.state].filter(Boolean).join(' · '):'集团关系';
     add('overview',g.name(k),g.name(k)+' · '+rel,peer?.alias)
   }
   for(const [name,txt,u] of b.products){
    const z=b.prices.find(p=>p.url===u);
    add('products',name,txt,...(b.features[u]||[]),z?.market,z?.price)
   }
   for(const item of magazineItems(b.id)){
    add('products',item.name,item.note,item.cat,item.line,item.kind);
    rows.at(-1).magazineItem=item.id;
   }
   for(const e of recent(b.id)){
     add('event',e.title,e.summary,e.region,...newsRegions(e.region),e.by,e.kind,e.date,...Object.values(e.action||{}))
     rows.at(-1).event=e.id;rows.at(-1).when=e.date
   }
   for(const label of b.privateLabels||[])add('overview',label.name,label.name+' · '+label.text);
   for(const r of brandRelations(b.id))add(profilePane(b,'market'),r.market,[r.operator,publicMode(r),r.note].filter(Boolean).join(' · '),r.channel,r.status,r.term,...newsRegions(r.market))
   for(const [date,txt] of b.history)add('history',date,txt);
   for(const k of b.finance){const f=F[k];add('finance',f.entity,f.headline||f.sco,f.label,f.readout,f.scope)}
   for(const f of evidenceFor(b.id).facts)add('finance',f.entity,f.metric+' '+f.value,f.note,f.period);
   const topics=[b.category,...b.sport,...b.sport.map(sceneLabel)].filter(Boolean);
   add('overview',b.name,b.intro,b.company,b.relation,b.place,b.origin,b.year,...topics);
   const identity=[b.name,b.id,b.alias,b.company,b.origin].filter(Boolean);
   return {b,names,shortTokens,identity:identity.map(norm),rows}
}
// Keep autocomplete useful during the first download. Only the small name index
// can be searched before product, channel and magazine records have arrived.
let nameRows,searchLoad,searchReady=false,searchSequence=0;
function showBrandMatches(value,failed=false){
 const panel=$('suggest'),term=norm(searchIntent(value));
 if(!nameRows)nameRows=B.map(b=>({b,name:norm(b.name),id:norm(b.id),aliases:tokens(b.alias)}));
 const rows=[];
 if(term)for(const {b,name,id,aliases} of nameRows){
  const score=term===name||term===id?0:aliases.includes(term)?1:name.startsWith(term)?2:
   name.includes(term)||aliases.some(x=>x.includes(term))?3:4;
  if(score<4)rows.push({b,score})
 }
 rows.sort((a,b)=>a.score-b.score||Number(!!a.b.lite)-Number(!!b.b.lite));
 panel.hidden=false;
 panel.innerHTML=rows.slice(0,5).map(({b})=>`<a href="#brand/${esc(b.id)}"><b>${esc(b.name)}</b><small>${esc([b.origin,b.category||b.type].filter(Boolean).join(' · '))}</small></a>`).join('')+
  (failed?'<p>完整资料暂时无法读取。<button type="button" class="text" data-search-retry>重新搜索</button></p>':'<p role="status">正在查找相关资料…</p>');
 panel.scrollTop=0
}
// Work in small slices after the first query. Never publish a partial index:
// route handlers calling searchRecords synchronously still see a complete set.
async function prepareSearch(){
 await window.odEnsureSearch();
 discoveryRows=resultCache=deskIndex=nameRows=undefined;
 const rows=[];
 while(!discoveryRows&&rows.length<B.length){
  await new Promise(resolve=>setTimeout(resolve,0));
  const stop=performance.now()+7;
  while(rows.length<B.length&&!discoveryRows){
   rows.push(indexSearchBrand(B[rows.length]));
   if(performance.now()>=stop)break
  }
 }
 if(!discoveryRows)discoveryRows=rows;
 searchReady=true
}
function dismissSearch(){
 searchSequence++;
 $('suggest').hidden=true;
 $('suggest').removeAttribute('aria-busy')
}
function requestSearch(submit=false){
 const value=$('q').value,panel=$('suggest'),ticket=++searchSequence;
 if(!value.trim()){dismissSearch();return}
 const finish=()=>submit?openSearchResult(value):suggest();
 if(!window.odEnsureSearch||searchReady){finish();return}
 panel.setAttribute('aria-busy','true');
 showBrandMatches(value);
 if(!searchLoad)searchLoad=prepareSearch().finally(()=>{searchLoad=null});
 searchLoad.then(()=>{
  if(ticket!==searchSequence)return;
  panel.removeAttribute('aria-busy');
  if($('q').value===value&&!panel.hidden)finish()
 },()=>{
  if(ticket!==searchSequence)return;
  panel.removeAttribute('aria-busy');
  if($('q').value===value&&!panel.hidden)showBrandMatches(value,true)
 })
}
// Strip only common question scaffolding. Keep product names, models,
// markets and concrete verbs intact. Results are links, not inferred facts.
function searchIntent(value){
 const input=String(value||'').trim();
 const q=input.replace(/^(?:请问|我想知道|帮我查一下)\s*/,'')
   .replace(/(?:谁|有哪些|哪[些个家]|有什么)(?:户外)?(?:品牌|企业|公司|商家|门店|零售商|经销商)?(?:最近|目前|已经)?(?:正在|还在|又在|在|有|会)?/g,' ')
   .replace(/[了呢吗？?！!。]+$/,'').trim();
 return norm(q)?q:input
}
function rankedResults(s){
 if(resultCache?.input===s)return resultCache;
 const groups=splitQuery(searchIntent(s)).map(g=>({raw:norm(g),parts:tokens(g)}));
 const hits=new Map(),tiny=t=>/^[a-z0-9]{1,3}$/.test(t);
 for(const {b,names,shortTokens,identity,rows} of searchRecords()){
  let best=Infinity,record=null;
  for(const {raw,parts} of groups){
   const rank=names[0]===raw||names[1]===raw||b.monitorAs&&norm(b.company)===raw?0:shortTokens.has(raw)?1:names[0].startsWith(raw)&&raw.length>=3?2:!tiny(raw)&&identity.some(t=>t.includes(raw))?3:Infinity;
   if(rank<best){best=rank;record=null}
   if(best<=3)continue;
   const clues=parts.filter(t=>!(tiny(t)?shortTokens.has(t):identity.some(v=>v.includes(t))));
   if(!clues.length&&parts.length>1){best=3;record=null;continue}
   for(const row of rows){
    const exact=row.keys[0]===raw,whole=tiny(raw)?row.short.has(raw):row.keys.some(x=>locMatch(x,raw));
    if(!whole&&parts.length>1&&parts.some(t=>/^\d+$/.test(t))&&!names.includes(parts[0]))continue;
    if(!whole&&(!clues.length||parts.length<2||!clues.every(t=>tiny(t)?row.short.has(t):row.keys.some(x=>locMatch(x,t)))))continue;
    const score=exact?4:(whole?5:10)+({products:0,event:1,market:2,history:3,finance:4,overview:5}[row.pane]);
    if(score<best){best=score;record=row}
   }
  }
  if(best!==Infinity)hits.set(b.id,{b,record,score:best});
 }
 const sorted=[...hits.values()].sort((x,y)=>x.score-y.score||(y.record?.when||'').localeCompare(x.record?.when||'')||Number(!!x.b.lite)-Number(!!y.b.lite)||x.b.name.localeCompare(y.b.name,'en'));
 return resultCache={input:s,hits,sorted,order:new Map(sorted.map((x,i)=>[x.b.id,i]))}
}
const paneName={products:'产品',event:'动态',market:'渠道',history:'沿革',finance:'财务',overview:'概览'};
function search(s){return rankedResults(s).sorted.map(z=>z.b)}
function targetFor(b,r){
 if(r?.event)return '#story/'+r.event;
 if(r?.magazineItem)return magazineBrandURL(b.id,{item:r.magazineItem});
 const pane=profilePane(b,r?.pane);
 return '#brand/'+b.id+(pane&&pane!=='overview'?'/'+pane:'')
}
function resultLine(r){
 if(!r)return '';
 const desc=r.pane==='overview'?r.info:r.pane==='market'||r.pane==='history'?r.title+' · '+r.info:r.title;
 return (r.magazineItem?'杂志选品':paneName[r.pane])+' · '+desc
}
// Index research separately. Index one record per article/case/event, never one per participating brand.
let deskIndex;
function deskResults(query){
 const terms=tokens(searchIntent(query)); if(!terms.length)return [];
 if(!deskIndex){
  deskIndex=[];
  function add(kind,href,title,meta,ids,fields,when=''){
   const owners=(ids||[]).flatMap(id=>[brand(id),byId[id]?.alias]).filter(Boolean);
   const values=[title,meta,...owners,...fields].filter(v=>typeof v==='string'&&v);
   deskIndex.push({kind,href,title,meta,when,label:norm(title),keys:values.map(norm),short:new Set(values.flatMap(tokens))})
  }
  for(const x of readerNotes())add('研究',perm(x),x.title,[x.period||x.basis,noteStatus(x)||'可信度'+trust(x)].filter(Boolean).join(' · '),x.ids,
    [x.topic,x.tag,x.impact,x.why,x.limit,x.revisit,x.delta,...(x.proof||[]).map(p=>p.text),...opChecks(x).flatMap(r=>[r.question,r.probe,r.checkpoint])],x.checked);
  for(const pair of D.operatorStudies?.retail||[])add('研究','#research/retail',pair.title,'海外零售对照',pair.members,[pair.finding,pair.limit,pair.next],pair.checked);
  for(const row of (D.tracks||[]).flatMap(t=>t.retail||[])){
   const latest=row.notes?.at(-1);
   if(latest)add('研究','#brand/'+row.id,brand(row.id)+' · 经营跟踪',latest.period,[row.id],[row.question,latest.fact,latest.limit],latest.checked)
  }
  for(const x of lensItems())add('案例',caseHref(x),x.title,[x.kind,x.markets.join(' / '),x.status].filter(Boolean).join(' · '),x.ids,
    [x.fact,x.next,x.metric,x.stop,x.condition,x.kind,...x.roles,...x.markets.flatMap(newsRegions)],x.date);
  for(const e of E)add('动态','#story/'+e.id,e.title,[e.region,e.actionStage,e.date].filter(Boolean).join(' · '),e.ids,[e.summary,e.kind,...newsRegions(e.region),...signals(e)],e.date);
  const seen=new Set();
  for(const r of D.industry){
   const id=r.topic+' '+r.metric+' '+r.region;
   if(seen.has(id))continue;
   seen.add(id);add('指标',industryUrl({word:r.metric,region:r.region,topic:r.topic}),r.metric,r.region+' · '+r.topic,[],[r.metric,r.topic,r.region])
  }
 }
 const tiny=t=>/^[a-z0-9]{1,3}$/.test(t);
 const scored=[];
 for(const row of deskIndex){
  if(!terms.every(t=>tiny(t)?row.short.has(t):row.keys.some(k=>k.includes(t))))continue;
  const words=terms.filter(t=>row.label.includes(t)).length;
  scored.push({...row,score:words===terms.length?0:words?1:2})
 }
 const priority={'研究':0,'案例':1,'指标':2,'动态':3};
 return scored.sort((a,b)=>a.score-b.score||priority[a.kind]-priority[b.kind]||String(b.when).localeCompare(String(a.when)))
}
function suggest(){
 const s=$('q').value.trim(),el=$('suggest');el.hidden=!s;if(!s)return;
 const {sorted}=rankedResults(s),raw=deskResults(s);
 // A joint event can match both brands and the article. Offer one link
 // to the event. An exact brand match takes precedence over its desk card.
 const newsLinks=new Set(raw.filter(r=>r.kind==='动态').map(r=>r.href));
 const targets=new Set();
 const unique=href=>{if(targets.has(href))return false;targets.add(href);return true};
 const res=sorted.filter(({b,record})=>{
  const href=targetFor(b,record);
  return !newsLinks.has(href)&&unique(href)
 });
 const notes=raw.filter(r=>unique(r.href));
 const brands=res.length?'<div class="eyebrow">相关档案 · '+res.length+'</div>'+
 res.slice(0,notes.length?3:7).map(({b,record:r})=>`<a href="${targetFor(b,r)}"><b>${esc(b.name)}</b><small>${esc(resultLine(r)||[b.origin,b.category||b.type].filter(Boolean).join(' · '))}</small></a>`).join('')+
 btn('档案列表与筛选 '+icon('arrow'),'result','','text'):'';
 const link=r=>`<a class="answerHit" href="${esc(r.href)}"><span>${r.kind}</span><div><b>${esc(r.title)}</b><small>${esc(r.meta)}</small></div></a>`;
 const answers=notes.length?'<div class="eyebrow">相关内容 · '+notes.length+'</div>'+notes.slice(0,4).map(link).join('')+
 (notes.length>4?'<details><summary>另外 '+(notes.length-4)+' 条</summary>'+notes.slice(4).map(link).join('')+'</details>':''):'';
 const first=answersFirst(sorted,raw);
 el.innerHTML=(first?answers+brands:brands+answers)||'<p>未找到匹配内容。可用品牌别名，或用空格分开品牌和市场。</p>';
 el.scrollTop=0
}
function answersFirst(res,notes){
 if(!notes.length||res[0]?.score<=2)return false;
 if(res[0]?.record?.pane==='products'&&res[0].score===4)return false;
 return !res.length||notes[0].score===0||notes[0].kind==='研究'&&notes[0].score===1;
}

function resultSource(b){
 if(!flt.word)return '';
 const r=rankedResults(flt.word).hits.get(b.id)?.record;
 return r?`<a class="sourcehit" href="${targetFor(b,r)}">${esc(resultLine(r))}</a>`:'';
}
function parallelBrands(b){
 if(!b.category||!b.sport.length)return '';
 const peers=B.filter(t=>t.id!==b.id&&t.category===b.category&&t.type==='品牌');
 const options=b.sport.filter(s=>peers.some(t=>t.sport.includes(s)))
 if(!options.length)return '';
 return `<section class="panel side peerpanel"><h2>同类${esc(b.category)}</h2><p>按使用场景找其他${isRetailer(b)?'渠道店':'品牌'}</p><div class="row wrap">${options.map(s=>btn(sceneLabel(s)+' '+icon('arrow',13),'peers',s,'soft')).join('')}</div></section>`
}
function choosePeer(s){
 if(!byId[loc]?.sport.includes(s))return;
 flt={...defaults(),cat:byId[loc].category,sport:s,omit:loc};maxVisible=8;wide=false;mapMobile=false;location.hash='find'
}
function newsClock(){
 const checked=D.checks?.news?.at?.slice(0,16).replace('T',' ')||activeStamp();
 return '最近检索 '+esc(checked)+' 北京时间'+(E.length?'　·　最新动态 '+esc(E[0].date):'')
}
function forReaders(b){
 const watching=D.watch?.includes(b.monitorAs||b.id),intro=watching?'每日检索':'专题收录';
 return `<span class="covernote">${intro}</span>`
}
function openStory(e){
 if(!e)return;
 eventPanel(e.id)
}
function relatedNews(b,pane){
 const groups={products:['产品','联名','召回'],market:['渠道','经营','合作','社群'],history:['股权','管理层']};
 if(!groups[pane])return '';
 const a=recent(b.id).filter(x=>groups[pane].includes(x.kind));
 if(!a.length)return '';
 return '<section class="section stream"><h3>相关进展</h3>'+a.slice(0,4).map(x=>`<div class="point"><time>${x.date}</time>${btn(esc(x.title),'event',x.id,'text')}</div>`).join('')+'</section>'
}


// Totals count unique events directly linked to each brand, never mentions or articles.
const commercialKinds=['经营','财务','渠道','股权','管理层','法务'];
const groupChoices=[['operations','经营类合计'],['gear','产品和联名']];
function inGroup(e,key){
 if(key?.startsWith('signal:'))return signals(e).includes(key.slice(7));
 return !key||(key==='operations'?commercialKinds.includes(e.kind):key==='gear'?['产品','联名'].includes(e.kind):e.kind===key)
}
const publicCounts=new Map();
for(const event of editionEvents)for(const id of new Set(event.ids))publicCounts.set(id,1+(publicCounts.get(id)||0));
function editionCount(id){
 const pub=id?(publicCounts.get(id)||0):editionEvents.length;
 const total=LIB?(id?recent(id).length:E.length):(id?D.coverage?.perBrand[id]:D.coverage?.total);
 return (LIB?'公开版 ':'本版收录 ')+pub+' 条'+(Number.isInteger(total)?' · 全库 '+total+' 条':'');
}
function fullCount(id){
 return LIB?recent(id).length:D.coverage?.perBrand[id]||0
}
function editionInfo(){
 const name=LIB?'本地工作台':'公开精选';
 return `<div class="edbar"><b>${name}</b><span>${editionCount()}</span>${btn('收录说明','scope','','text')}</div>`
}
function scopeText(){
 return `<p>${editionCount()}。公开版优先收录财报、股权、管理层、渠道和召回等重要变化，也选登有原文的新品、联名与社群消息。</p>
 <p>全库包含公开版和历史监测记录。相同事件只计一次，有实质进展再计一条。涉及多个品牌的同一件事，可分别出现在各自档案。仅被提及的品牌不计入。研究材料不计入动态，也不在公开版展示。</p>
 <p>收录量只说明本站整理了多少资料，不能用来给品牌的活跃度排名。筛选“经营类合计”可看经营、财务、股权、管理层、渠道和法务六类记录。</p>
 <p>公开日看原文发表时间，登记日看机构登记时间，事件日看事情发生时间。仅有简报日的记录不会算进“今天发布”。来源标签区分公告等一手资料、媒体、品牌赞助访谈和用户讨论。</p>`
}
function readerMix(rows){
 const n=rows.length,m=rows.filter(e=>inGroup(e,'operations')).length,g=rows.filter(e=>inGroup(e,'gear')).length;
 return `<div class="readermix"><span>${LIB?'全库':'本版'}全部历史</span>${[['operations','经营类',m],['gear','产品和联名',g],['','全部',n]].map(([v,l,count])=>btn(l+' '+count,'groupAll',v,'text')).join('')}${btn('收录说明','scope','','text')}</div>`
}


;

/* ===== industry.js ===== */
'use strict';
const topicRoutes={trail:'越野跑',road:'路跑',snow:'冰雪运动',retail:'户外零售'};
let sectorFilters={},industryView='all';
function readStatsHash(key){
 const [part,query]=(key||'').split('?'),params=new URLSearchParams(query||'');
 industryView=part;readObservationRoute(part,params);readMagazineRoute(part,params);sectorFilters={topic:Object.hasOwn(topicRoutes,part)?topicRoutes[part]:'',region:'',year:'',word:'',type:''};
 for(const x of ['region','year','word','type'])sectorFilters[x]=params.get(x)||''
}
function industryUrl(f){
 let route=Object.keys(topicRoutes).find(k=>topicRoutes[k]===f.topic)||'all';
 let args=new URLSearchParams();
 for(const x of ['region','year','word','type'])if(f[x])args.set(x,f[x]);
 return '#industry/'+route+(args.size?'?'+args:'')
}
function sectorMatch(d,q){
 const full=norm([d.topic,d.region,d.metric,d.period,d.unit,d.scope,d.by,d.type,d.locator, d.series.startsWith('utmb-')?'环勃朗峰赛事':'',d.topic==='越野跑'?'trail running 越野跑 跑山':'',d.region==='全球'?'世界':'',d.metric.includes('规模')?'规模':'',d.region==='中国'?'国内':'',d.unit.includes('人次')?'人次':''].join(' '));
 return q.trim().split(/\s+/).map(norm).every(t=>full.includes(t))
}
function sectorRows(f=sectorFilters){
 return D.industry.filter(r=>(!f.topic||r.topic===f.topic)&&(!f.region||r.region===f.region)&&(!f.year||r.period.slice(-4)===f.year||r.period.startsWith(f.year+' Q'))&&(!f.type||r.type===f.type)&&(!f.word||sectorMatch(r,f.word)))
}
const prettyStat=d=>(d.qualifier||'')+d.value.toLocaleString('zh-CN',{maximumFractionDigits:5});

function sectorCash(d){
 const fx=D.financeFx;
 const ccy=d.unit==='亿元'?'CNY':d.unit==='亿美元'?'USD':'';
 if(!ccy||(!fx&&ccy!=='CNY'))return null;
 const rate=ccy==='CNY'?1:fx.rates[ccy];
 return {ccy,rate,amount:d.value*rate}
}
function statAmount(d){
 const cash=sectorCash(d);
 if(!cash)return [prettyStat(d),d.unit];
 const value=(d.qualifier||'')+cash.amount.toLocaleString('zh-CN',{maximumFractionDigits:2});
 return [value,'亿元人民币']
}
function sectorExportFX(row){
 const cash=sectorCash(row);
 if(!cash)return ['','','','',''];
 const value=cash.amount.toFixed(6);
 return cash.ccy==='CNY'?[value,'','','','']:[value,cash.rate,D.financeFx.date,D.financeFx.fetchedAt,D.financeFx.source]
}
function statsCard(list){
 list.sort((a,b)=>a.period.localeCompare(b.period));
 const d=list.at(-1),hi=Math.max(...list.map(x=>Math.abs(x.value)))||1;
 const bars=list.length<2?'':`<div class="statbars">${list.map(r=>`<div><time>${esc(r.period)}</time><span><i style="width:${100*Math.abs(r.value)/hi}%;background:${r.value>=0?'#25917e':'#bb604b'}"></i></span><b>${esc(statAmount(r)[0])}</b></div>`).join('')}</div>`;
 const proof=list.slice().reverse().map(r=>`<div><b>${esc(r.period)}</b> ${esc(prettyStat(r)+r.unit)} · ${ext(r.url,r.by)}<p>${esc(r.published)}　${esc(r.locator)}</p></div>`).join('');
 const fx=D.financeFx,cash=sectorCash(d),[value,unit]=statAmount(d);
 const conversion=cash&&cash.ccy!=='CNY'?`<div class="conversion">原币 ${esc(prettyStat(d)+d.unit)} · 1 美元 ≈ ${cash.rate.toFixed(6)} 元<br>${ext(fx.source,'欧洲央行 '+fx.date+' 汇率')}　${esc(fx.fetchedAt.slice(0,10))} 取数</div>`:'';
 return `<article class="panel statcard" data-series="${esc(d.series)}"><div class="row"><span class="stplace">${esc(d.region)} · ${esc(d.topic)}</span><span class="sp"></span><span class="badge ${['机构估算','媒体引述'].includes(d.type)?'warn':''}">${esc(d.type)}</span></div><h2>${esc(d.metric)}</h2>
 <div class="statvalue"><strong>${esc(value)}</strong><span>${esc(unit)}</span><time>${esc(d.period)}</time></div>${conversion}${bars}<p>${esc(d.scope)}</p>
 ${researchSeries(d,list)}<div class="statfoot">${ext(d.url,d.by)}<details><summary>核对原文 · ${list.length} 期</summary>${proof}</details></div></article>`
}
function sectorResults(){
 const rows=sectorRows(),groups=new Map();
 for(const r of rows){if(!groups.has(r.series))groups.set(r.series,[]);groups.get(r.series).push(r)}
 const g=[...groups.values()];
 return `<div class="sectorline"><b>${g.length} 组指标</b>　${rows.length} 条数据<span class="sp"></span><span>每张卡片单独比较，柱长只在卡内有效</span></div>`+(g.length?`<div class="statgrid">${g.slice(0,6).map(statsCard).join('')}</div>${g.length>6?`<details class="statMore"><summary>其余 ${g.length-6} 组指标</summary><div class="statgrid">${g.slice(6).map(statsCard).join('')}</div></details>`:''}`:'<div class="empty panel">没有符合条件的数据。<button class="text" data-sector-reset>清除筛选</button></div>');
}
function industryPage(){
 if(industryView==='goout'&&magazineEnabled())return magazinePage();
 if(industryView==='prices')return pricePage();if(industryView==='actions')return actionsPage();
 const f=sectorFilters;
 const sel=(key,title,ls)=>opt('sector-'+key,title,[['',title],...ls],f[key]).replace('data-k=','data-sector=');
 const topics=all(D.industry.map(d=>d.topic));
 return heading('行业数据','同一指标按统计范围分开比较。')+sectionTabs('industry')+
 `<section class="sectorbar"><div class="row wrap sectorcontrols">${sel('topic','全部主题',topics)}<input class="in" id="sectorQ" type="search" value="${esc(f.word)}" aria-label="搜索行业数据" placeholder="搜指标、来源或关键词，如 越野跑鞋、UTMB">
 </div><details class="sectorExtra" ${f.region||f.type||f.year?'open':''}><summary>地区、年份与来源</summary><div>${sel('region','全部地区',all(D.industry.map(x=>x.region)))}${sel('year','全部年份',all(D.industry.map(x=>x.period.includes('–')?x.period.slice(-4):x.period.slice(0,4))).sort().reverse())}${sel('type','全部来源类型',all(D.industry.map(x=>x.type)))}<button class="text" data-sector-reset>清除筛选</button><button class="text" data-sector-export>${icon('download')} 导出结果</button></div></details></section>
 <div class="statnote">参赛人次可重复计算同一个人。单项赛事和平台样本各有范围，不能相加。跨年雪季按结束年份检索。</div>
 <div id="sectorList">${sectorResults()}</div>`
}
function refreshStats(){
 if(cur!=='industry')return;
 history.replaceState(history.state,'',industryUrl(sectorFilters));
 $('sectorList').innerHTML=sectorResults();
 doc.querySelectorAll('[data-topic]').forEach(el=>el.classList.toggle('on',el.dataset.topic===sectorFilters.topic))
}
document.addEventListener('input',e=>{if(e.target.id==='sectorQ'){sectorFilters.word=e.target.value;refreshStats()}});
document.addEventListener('change',e=>{if(e.target.dataset.sector){sectorFilters[e.target.dataset.sector.slice(7)]=e.target.value;refreshStats()}});
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-topic],[data-sector-export],[data-sector-reset]');if(!a||cur!=='industry')return;
 if(a.hasAttribute('data-topic')){sectorFilters.topic=a.dataset.topic;refreshStats()}
 if(a.hasAttribute('data-sector-reset')){readStatsHash('');history.replaceState(history.state,'','#industry');render()}
 if(a.hasAttribute('data-sector-export')){
  const rows=sectorRows();if(!rows.length)return notice('当前没有可导出的记录。');
  csv('行业数据_'+date,[['主题','地区','指标','统计期','约数或下限','原值','原单位','范围与局限','来源类型','来源','发布日期或报告年','原文位置','链接','金额(人民币亿元)','折人民币汇率(元/原币)','汇率日','取数时间(北京时间)','汇率来源'],...rows.map(x=>[x.topic,x.region,x.metric,x.period,x.qualifier,x.value,x.unit,x.scope,x.type,x.by,x.published,x.locator,x.url,...sectorExportFX(x)])])
 }
});



;

/* ===== channels.js ===== */
'use strict';
// This predicate applies only to the subject of a market record. Any company can still be its operator.
const productCategories=['鞋服','装备','包袋'];
function isProductBrand(b){return b?.type==='品牌'&&productCategories.includes(b.category)}
function isBrandGroup(b){return b?.category==='多品牌集团'}
function isRetailer(b){return b?.category==='多品渠道店'}
function profilePane(b,pane){return pane==='market'&&!isProductBrand(b)?'overview':pane}
function productRelations(){return D.relations.filter(r=>isProductBrand(byId[r.id]))}
function productNameMatch(b,q){
 return [b.id,b.name,b.alias,b.company,...kinTerms(b.id)].some(t=>t&&norm(t).includes(q))
}
function retailNotes(b){
 if(!isRetailer(b))return '';
 const records=brandRelations(b.id);
 const labels=b.privateLabels||[];
 const business=records.map(r=>`<div class="relpart"><b>${esc([r.market,r.operator].filter(Boolean).join(' · '))}</b><p>${esc(r.note)}</p>${relationSource(r)}</div>`).join('');
 const own=labels.map(t=>`<div class="relpart"><b>${esc(t.name)}</b><p>${esc(t.text)}</p><div class="proofs">${ext(t.url,'品牌原文')}${t.detail?ext(t.detail,'产品发布资料'):''}<small>核查于 ${esc(t.checkedAt)}</small></div></div>`).join('');
 return (business?`<section class="section retail-facts"><h2>零售业务</h2>${business}</section>`:'')+
        (own?`<section class="section retail-facts private-labels"><h2>自有品牌</h2>${own}</section>`:'')
}
const mainMarkets=['中国','日本','韩国','欧洲','美国'];
// A country counts towards its region, never the reverse. A European site
// alone cannot establish activity in any individual country.
const euroMarkets='欧洲 欧洲站 欧盟 英国 意大利 爱尔兰 荷兰 法国 冰岛 奥地利 挪威 瑞典 德国 丹麦 芬兰 瑞士 西班牙 比利时 葡萄牙 波兰 捷克 斯洛文尼亚 罗马尼亚 卢森堡 列支敦士登 立陶宛 爱沙尼亚 拉脱维亚 匈牙利 保加利亚 希腊 斯洛伐克 塞尔维亚 克罗地亚 乌克兰 白俄罗斯 摩尔多瓦 安道尔 摩纳哥 圣马力诺 马耳他 黑山 波黑 北马其顿 阿尔巴尼亚'.split(' ');
function marketTest(c,target){return !target||(target==='欧洲'?euroMarkets.includes(c):c===target)}
function partnerMode(r){
 if(r.mode)return r.mode;
 if(r.channel==='代理'&&r.exclusive==='独家')return '独家代理';
 if(r.channel==='经销'&&r.exclusive==='独家')return '独家经销';
 return r.channel
}
function brandRelations(id){return D.relations.filter(r=>r.id===id)}
function relationSource(r){
 return `<div class="proofs">${ext(r.url,'核对原文')}${(r.supplement||[]).map(t=>ext(t.url,t.label)).join('')}<small>核查于 ${esc(r.checkedAt)}</small></div>`
}
function ownershipDetails(r){
 return [r.exclusive==='未披露'&&!partnerMode(r).includes('独家')?'独家性未披露':'',r.term||(['代理','经销','合资运营','品牌授权'].includes(r.channel)?'到期日未查明':'')].filter(Boolean).join('　·　')
}
function opCandidate(r){
 return !!r.operator&&r.status==='有合作记录'&&['集团运营','品牌运营','合资运营','代理','经销','品牌授权','电商运营','自营电商'].includes(r.channel)&&!/中国地区页面/.test(r.mode||'')
}
function relLevel(r){
 if(!r)return 0;
 if(opCandidate(r))return ['电商运营','自营电商'].includes(r.channel)?3:4;
 if(r.status==='有合作记录'&&['经销','品牌授权','品牌运营'].includes(r.channel))return 2;
 if(['已结束','历史披露，续期待核','已签约，待启动','未核实','已宣布，交接进度待核'].includes(r.status))return 1;
 return 2
}
function orderRel(r){
 if(r.status==='历史披露，续期待核'&&r.operator&&['代理','经销','品牌授权'].includes(r.channel))return 240;
 return (r.priority&&r.market==='欧洲'&&r.status==='有合作记录'?510:relLevel(r)*100)+(r.priority?35:0)+(r.exclusive==='独家'?15:0)+(['代理','品牌授权','合资运营','集团运营'].includes(r.channel)?8:0)+(r.channel==='直营店'?12:0)+(r.channel==='实体店'?4:0)-(r.channel==='配送'?25:0)-(r.mode==='零售目录'?14:0)-(r.status==='已结束'?25:0)
}
function inZone(rows,k){return rows.filter(r=>marketTest(r.market,k)).sort((a,b)=>Number(opCandidate(b))-Number(opCandidate(a))||orderRel(b)-orderRel(a)||b.checkedAt.localeCompare(a.checkedAt))}
function relBadge(r){
 if(!r)return '待补资料';
 if(relLevel(r)===1)return r.status;
 if(r.channel==='电商运营'||r.channel==='自营电商')return opCandidate(r)?'网店经营':'网站线索';
 if(opCandidate(r))return r.channel;
 if(r.channel==='零售商')return '零售记录';
 return partnerMode(r)
}
function publicMode(r){
 if(r.exclusive==='非独家'&&!partnerMode(r).includes('非独家'))return partnerMode(r)+' · 非独家';
 if(r.exclusive==='独家'&&!partnerMode(r).includes('独家'))return partnerMode(r)+' · 独家';
 return partnerMode(r)
}
function marketOverview(b){
 if(!isProductBrand(b))return '';
 const rows=brandRelations(b.id),extra=all(rows.map(r=>r.market).filter(m=>!mainMarkets.some(k=>marketTest(m,k))));
 const entry=(r,k,top)=> {
  const spot=r.market===k?'':r.market+' · ';
  const level=relLevel(r),terms=ownershipDetails(r);
  return `<div class="relpart"><div class="row wrap"><b>${esc(spot+(r.operator||(['商品页','配送','实体店'].includes(r.channel)?'仅有渠道线索':'当地运营方未查明')))}</b><span class="badge tier${level}">${esc(publicMode(r))}</span>${level===1?'<span class="relwarn">'+esc(r.status)+'</span>':''}</div>${terms?'<small>'+esc(terms)+'</small>':''}<p>${esc(r.note)}</p>${relationSource(r)}</div>`
 };
 function one(k){
  const rel=inZone(rows,k),hero=rel[0];
  let shown=hero?[hero]:[];
  if(k!=='欧洲'&&hero){
   const next=rel.find((r,i)=>i>0&&r.operator&&r.operator!==hero.operator&&(opCandidate(r)||r.channel==='直营店'&&['snowpeak','helinox'].includes(r.id)&&r.operator!=='品牌直营'));
   if(next&&['aku','altra','nemo','adidas','snowpeak','eider','puma','nike'].includes(b.id))shown.push(next)
  }
  const rest=rel.filter(r=>!shown.includes(r));
  return `<div class="zone ${hero?'':'unknown'}" data-zone="${esc(k)}"><strong>${esc(k)}</strong><div>${!hero?'本站尚无可核实记录，不能据此判断代理权空缺。':shown.map(r=>entry(r,k,true)).join('')+(rest.length?`<details><summary>另外 ${rest.length} 条记录 · ${esc(all(rest.map(r=>r.market!==k?r.market:relBadge(r))).slice(0,4).join('、'))}</summary>${rest.map(r=>entry(r,k,false)).join('')}</details>`:'')}</div></div>`
 }
 return `<section class="section markets"><div class="row wrap"><h2>谁在当地经营 ${esc(b.name)}</h2><a href="#channels/${b.id}" class="soft">逐条查证 →</a></div><p class="sub">按产品线和渠道列出负责方。欧洲注明具体国家，网店与零售资料只说明相应渠道。</p>${mainMarkets.map(one).join('')}${extra.length?'<h3>其他市场</h3>'+extra.map(one).join(''):''}</section>`
}
function businessOperator(r){return opCandidate(r)&&relLevel(r)===4}
const matrixKeys=['待补资料','待核或历史','渠道线索','网店经营','经营或分销'];
function matrixRows(){
 const f=chFilter,q=norm(f.q),base=B.filter(b=>isProductBrand(b)&&marketTest(b.origin,f.geo)&&(!f.cat||b.category===f.cat));
 const grouped=new Map();
 for(const r of productRelations()){if(!grouped.has(r.id))grouped.set(r.id,[]);grouped.get(r.id).push(r)}
 return base.map(b=>{
  const rel=grouped.get(b.id)||[],zones=mainMarkets.map(k=>inZone(rel,k));
  return {b,zones,rel}
 }).filter(({b,rel,zones})=>(!q||productNameMatch(b,q)||rel.some(r=>norm([r.operator,r.mode,r.note].join(' ')).includes(q)))&&(!f.focus||f.focus==='core'&&zones[0].some(businessOperator)||f.focus==='fivecore'&&zones.every(z=>z.some(businessOperator))||f.focus==='five'&&zones.every(z=>z.some(opCandidate))||f.focus==='china'&&zones[0].some(opCandidate)||f.focus==='missing'&&!zones[0].some(opCandidate)||f.focus==='exclusive'&&zones[0].some(r=>opCandidate(r)&&r.exclusive==='独家')))
}

function matrixCell(k,z,b){
 const r=z[0],level=z.some(opCandidate)?Math.max(...z.map(relLevel)):relLevel(r);
 const name=!r?'暂无可核实记录':level===1?r.status:r.operator||(r.channel==='经销'?'分地区经销':relBadge(r));
 const second=!r?'':(r.market===k?'':r.market+' · ')+(level===1?[r.operator,partnerMode(r)].filter(Boolean).join(' · '):level===2&&r.channel==='零售商'?'零售记录':name===publicMode(r)?'经营方待查':publicMode(r));
 return `<a class="mcell tier${level}" data-country="${k}" href="#brand/${b.id}/market/${k}" aria-label="${esc(b.name+' · '+k+' · '+name+' '+second+'，查看依据')}" title="${esc(k+' · '+name+' '+second)}"><b>${esc(name)}</b>${second?'<small>'+esc(second)+'</small>':''}</a>`
}
const defaultChLimit=()=>matchMedia('(max-width: 820px)').matches?6:15;
let chLimit=defaultChLimit(),chMoreOpen=false;
const nextCh=n=>n>chLimit?`<button class="soft morech" data-morech>继续查看 · 还剩 ${n-chLimit} 条</button>`:'';
function pinnedBrands(){return all(chFilter.pin.split(',').filter(id=>isProductBrand(byId[id]))).slice(0,3)}
function pinnedMatrix(ids,shown){
 if(!ids.length)return '';
 const items=ids.map(id=>byId[id]);
 const tags=items.map(b=>`<button class="od-pin-clear" aria-label="取消对比 ${esc(b.name)}" data-pin="${esc(b.id)}">${esc(b.name)} ×</button>`).join('');
 const lines=shown.map(k=>`<div class="od-compare-market"><strong>${k}</strong>${items.map(b=>matrixCell(k,inZone(brandRelations(b.id),k),b)).join('')}</div>`).join('');
 return `<section class="od-pinned panel"><div class="od-pins-top"><b>${ids.length===1?'再选一个品牌':'已选品牌对照'}</b><button class="text" data-pin="">清空</button></div><div class="od-mxcompare" style="--pinned:${ids.length}"><div class="od-pins">${tags}</div>${ids.length>1?lines:'<small>可换关键词继续添加，最多比较 3 家。</small>'}</div></section>`
}
function matrixPanel(){
 const arr=matrixRows(),ids=pinnedBrands(),shown=chFilter.zone==='all'?mainMarkets:[chFilter.zone];
 if(chFilter.sort==='name')arr.sort((x,y)=>x.b.name.localeCompare(y.b.name,'en'));
 else if(chFilter.sort!=='original'){
  const score=entry=>entry.zones.reduce((t,z,j)=>t+((shown.length===1&&shown[0]===mainMarkets[j])?100:1)*(z.some(opCandidate)?15:z.length?1:0),0);
  arr.sort((x,y)=>score(y)-score(x))
 }
 const headers=shown.map(k=>`<div>${k}<small>${arr.filter(v=>v.zones[mainMarkets.indexOf(k)].some(opCandidate)).length} 个有经营方</small></div>`).join('');
 const rows=arr.slice(0,chLimit).map(({b,zones})=>`<article class="mxrow"><div class="od-mxname"><a class="mxname" href="#brand/${b.id}/market">${esc(b.name)}<small>${esc([b.origin,b.category].filter(Boolean).join(' · '))}</small></a><label><input type="checkbox" data-compare-brand="${esc(b.id)}" aria-label="对比 ${esc(b.name)}" ${ids.includes(b.id)?'checked':''}>对比</label></div>${shown.map(k=>matrixCell(k,zones[mainMarkets.indexOf(k)],b)).join('')}</article>`).join('');
 const count=check=>arr.filter(v=>shown.some(k=>v.zones[mainMarkets.indexOf(k)].some(check))).length;
 const n=count(opCandidate),other=count(businessOperator);
 const summ=`<div class="mxsum"><b>${arr.length} 个品牌</b><small>${shown.length===1?shown[0]:'至少一地'}经营或分销 ${other} · 仅核实网店方 ${n-other}</small><details><summary>统计口径</summary><div>${[4,3,2,1,0].map(l=>`<span class="tier${l}">${matrixKeys[l]}</span>`).join('')}</div><p>当前范围查到经营方 ${n} 个，其中 ${n-other} 个仅能确认网店经营方。五地均查到经营方 ${arr.filter(v=>v.zones.every(z=>z.some(opCandidate))).length} 个。经营方含网店运营方，有网店不代表取得经销权。欧洲查到其中一国即计入。每格先列主要记录，点开查其他合作方与原文。</p></details></div>`;
 return pinnedMatrix(ids,shown)+summ+(arr.length?`<div class="matrix od-matrix panel ${shown.length===1?'od-single':''}"><div class="mxrow mxhead"><div>品牌 / 起源地</div>${headers}</div>${rows}</div>`:none('没有符合条件的品牌','试试其他品牌名或合作方。'))+nextCh(arr.length)
}
function chSelect(k,label,ls){
 return opt('ch-'+k,label,[['',label],...ls],chFilter[k]).replace('data-k=','data-ch=')
}
function channelSwitchURL(){
 const {view,market,zone,pin,q,geo,only}=chFilter;
 const records=view==='matrix';
 const props=records?{view:'records',market:zone==='all'?'':zone}:{view:'matrix',zone:channelZone(market)};
 // With brands pinned the text box is used to find the next brand. Do
 // not let the last search hide the other selected brands on inspection.
 return '#channels/'+new URLSearchParams(Object.entries({...props,pin:pin||only,...(!pin?{q,geo}:{})}).filter(([,v])=>v));
}
function channelHeader(records,options,filters){
 const f=chFilter,filtered=filters.filter(key=>f[key]).length;
 const actions=records?'<button class="text" data-chexport>导出结果</button>':'<button class="text" data-mxexport>导出五地对照</button>';
 const current=records?'逐条查证':'品牌对照';
 const alt='<a class="text" href="'+esc(channelSwitchURL())+'">'+(records?'品牌对照':'逐条查证')+' →</a>';
 const primary=records?chSelect('market','经营市场',all([...mainMarkets,...productRelations().map(r=>r.market)])):opt('ch-zone','对照市场',[['all','五地对照'],...mainMarkets],f.zone).replace('data-k=','data-ch=');
 return `<div class="od-ch-tools"><div class="chquick"><h1>${current}</h1>${alt}</div>
 <div class="od-ch-main">${primary}<input id="chQ" type="search" class="in" value="${esc(f.q)}" placeholder="搜品牌或合作方" aria-label="查品牌或合作方"></div>
 <details class="od-ch-more" ${chMoreOpen?'open':''}><summary>更多筛选${filtered?' · '+filtered:''}</summary>
 <div class="row wrap sectorcontrols">${options}</div>
 <div class="od-ch-shortcuts"><a href="#channels/market=中国&channel=distribution&op=known">中国代理与经销</a><a href="#channels/geo=日本&market=中国&op=unknown">日本品牌 · 中国运营方待查</a><a href="#channels/market=中国&rights=独家&op=known">中国独家合作（含指定品类）</a></div>
 <div class="od-ch-shortcuts"><a href="#channels/view=${records?'records':'matrix'}">清除筛选</a>${actions}</div></details>
 ${f.only?linkB(f.only,'chip'):''}${records&&f.pin?'<p class="mxhint">仅看已选品牌　'+esc(pinnedBrands().map(brand).join('、'))+'</p>':''}<p class="mxhint">${records?'查看经营方、合作范围和核查时间。':'勾选 2–3 个品牌查看对照，点经营方查依据。'}缺少记录不代表代理权空缺。</p></div>`;
}
function channelMatrix(){
 const options=chSelect('geo','品牌起源地',all(['欧洲',...B.filter(isProductBrand).map(b=>b.origin).filter(Boolean).sort()]))+chSelect('cat','全部品类',productCategories)+chSelect('focus','按合作关系筛选',[['core','中国有经营或分销方（不含仅有网店）'],['china','中国有经营方（含网店）'],['exclusive','中国有独家安排（含单一品类）'],['missing','中国运营方待查'],['five','五地均查到经营方（含网店）'],['fivecore','五地均有经营或分销方（不含仅有网店）']])+chSelect('sort','资料多的在前',[['name','按品牌名称'],['original','按收录顺序']]);
 return channelHeader(false,options,['geo','cat','focus','sort'])+`<div id="channelResult">${matrixPanel()}</div>`
}
function setPinned(id){
 const ids=pinnedBrands();
 if(id&&ids.length===3&&!ids.includes(id)){notice('最多比较 3 个品牌，请先取消一个');return false}
 chFilter.pin=id?toggle(ids,id).join(','):'';
 updateChannel(false,true);
 if(pinnedBrands().length>=2)document.querySelector('.od-pinned')?.scrollIntoView({block:'center'});
 return true
}
document.addEventListener('click',e=>{
 const pin=e.target.closest('[data-pin]');
 if(pin){setPinned(pin.dataset.pin);return}
 if(e.target.closest('[data-morech]')){
  chLimit+=defaultChLimit();$('channelResult').innerHTML=chFilter.view==='matrix'?matrixPanel():channelList()
 }
 if(e.target.closest('[data-mxexport]')){
  const ids=pinnedBrands();
  const rows=ids.length?ids.map(id=>({b:byId[id],zones:mainMarkets.map(k=>inZone(brandRelations(id),k))})):matrixRows();
  csv('五地合作_'+date,[['品牌','品类','品牌起源地',...mainMarkets],...rows.map(({b,zones})=>[b.name,b.category,b.origin,...zones.map(z=>z.length?z.map(r=>[r.market,r.operator||'运营方未明',publicMode(r),r.status,r.term,r.url].filter(Boolean).join(' · ')).join('\n'):'暂无资料')])])
 }
});
document.addEventListener('change',e=>{
 const key=e.target.dataset.compareBrand;
 if(key&&!setPinned(key))e.target.checked=false
});

function brandStats(b){
 if(!isProductBrand(b))return '';
 const rows=brandRelations(b.id),countries=all(rows.filter(r=>!['历史合作','招募信息','配送','市场联络','官网主体'].includes(r.channel)&&['有合作记录','仅零售或配送'].includes(r.status)&&!['国际站','欧洲','欧洲站'].includes(r.market)).map(r=>r.market)),stores=rows.filter(r=>r.storeSample);
 const p=b.prices.map(z=>z.rmb).filter(num),f=b.finance.map(k=>F[k]).find(f=>f.scope==='单品牌'&&f.rev.some(num));
 const last=f?.rev.findLastIndex(num),single=brandSale(b.id);
 const current=inZone(rows,'中国').find(opCandidate);
 if(!b.prices.length&&!b.products.length&&!f)return '<div class="cnpartner">'+(current?'中国　<b>'+esc(current.operator)+'</b> · '+esc(publicMode(current)):'按地区查看运营方和渠道资料')+' '+btn('看五地合作 →','detail','market','text')+'</div>';
 const tile=(label,top,sub)=>`<div><small>${esc(label)}</small><b>${esc(top)}</b><small>${esc(sub)}</small></div>`
 const min=Math.min(...p),max=Math.max(...p),pp=x=>Math.round(x).toLocaleString('zh-CN');
 return `<section class="briefStats"><div class="stattiles">${tile('渠道记录',countries.length?countries.length+' 个国家或地区':'待核查',stores.length?'可定位门店 '+stores.length+' 家（样本）':rows.length+' 条依据，未统计店数')}${tile('标价样本 · 人民币',p.length?(min===max?pp(min):pp(min)+'–'+pp(max))+' 元':'暂无标价',p.length?p.length+' 条 · '+priceDateLabel(b):'尚无公开价格记录')}${tile('代表产品',b.products.length?b.products.length+' 款':'暂无样本','仅计已收录款式')}${tile('单品牌收入',f?money(f.rev[last]):single?single.value.split('（')[0]:'暂无单列数据',f?fiscalStamp(f,last):single?single.period:b.finance.length?'另有公司或集团报表':'可参考渠道和产品')}</div>${current?`<div class="cnpartner">中国　<b>${esc(current.operator)}</b> · ${esc(publicMode(current))} ${btn('看五地合作 →','detail','market','text')}</div>`:''}</section>`
}
let chFilter;
function channelZone(market){
 return marketTest(market,'欧洲')?'欧洲':mainMarkets.includes(market)?market:'all'
}
function rememberChannel(){
 const {view,market,zone,pin}=chFilter;
 // Only remember public brand IDs and a market, never the search text.
 const selected=view==='matrix'?zone:channelZone(market);
 if(L.channelView?.zone===selected&&L.channelView.pin===pin)return;
 L.channelView={zone:selected,pin};persist()
}
function routeChannel(s,back){
 const params=new URLSearchParams(s?.includes('=')?s:'');
 chLimit=back?.limit||defaultChLimit();chMoreOpen=back?.more||false;chFilter={zone:'',pin:'',cat:'',focus:'',sort:'',view:s&&(s.includes('=')&&!params.get('view')&&!['market','channel','op','state','rights','only'].some(k=>params.has(k)))?'matrix':s?'records':'matrix',geo:'',market:'',channel:'',op:'',q:'',state:'',rights:'',only:''};
 for(const key in chFilter)chFilter[key]=params.get(key)||chFilter[key];
 if(!s&&L.channelView){
  chFilter.zone=L.channelView.zone;
  chFilter.pin=typeof L.channelView.pin==='string'?L.channelView.pin:''
 }
 if(chFilter.view==='matrix'&&!['all',...mainMarkets].includes(chFilter.zone))chFilter.zone=matchMedia('(max-width: 820px)').matches?'中国':'all';
 chFilter.pin=pinnedBrands().join(',');
 if(s&&Object.hasOwn(byId,s))chFilter.only=s; if(!['matrix','records'].includes(chFilter.view))chFilter.view='records';if(chFilter.op==='unknown'&&!chFilter.market)chFilter.market='中国';
 if(s==='view=matrix'||s==='view=records')rememberChannel()
}
function chMatches(){
 const {geo,market,channel,op,q,state,rights,only}=chFilter;
 const word=norm(q),selected=pinnedBrands();
 const keep=b=>isProductBrand(b)&&(!geo||marketTest(b.origin,geo))&&(!only||only===b.id)&&(!selected.length||selected.includes(b.id));
 const live=D.relations.filter(r=>keep(byId[r.id])&&marketTest(r.market,market));
 if(op==='unknown'){
  const seen=new Set(live.filter(opCandidate).map(r=>r.id));
  return B.filter(b=>keep(b)&&!seen.has(b.id)&&(!word||productNameMatch(b,word))).map(b=>{
   const rs=live.filter(r=>r.id===b.id).sort((a,b)=>Number(opCandidate(b))-Number(opCandidate(a))||orderRel(b)-orderRel(a)||b.checkedAt.localeCompare(a.checkedAt)),example=rs[0];
   return {id:b.id,market,channel:rs.length?'已有渠道线索':'暂无渠道记录',operator:'',status:'尚未查明',note:rs.length?'有 '+rs.length+' 条相关记录，尚不能确认经营权。'+example.note:'本库还没有该市场的运营方依据。',url:example?.url,checkedAt:example?.checkedAt}
  })
 }
 return live.filter(r=>(!channel||channel==='distribution'&&['代理','经销'].includes(r.channel)||channel===r.channel)&&(!state||r.status===state)&&(!rights||r.exclusive===rights)&&(!op||opCandidate(r))&&(!word||productNameMatch(byId[r.id],word)||norm([r.operator,r.note,r.mode].join(' ')).includes(word)))
}
function channelList(){
 const rows=chMatches().sort((a,b)=>orderRel(b)-orderRel(a)||brand(a.id).localeCompare(brand(b.id),'en')),f=chFilter;
 return channelGap(rows,f)+`<div class="sectorline"><b>${all(rows.map(x=>x.id)).length} 个品牌</b>　${rows.length} 条结果<span class="sp"></span>${f.op==='unknown'?'未查明经营方，不等于可以取得代理权':'独家与有效期按来源分别核实'}</div>`+(rows.length?`<div class="chgrid panel"><div class="chrow chhead"><div>品牌 / 市场</div><div>运营方或合作方</div><div>合作方式及期限</div><div>范围、来源与核查日</div></div>${rows.slice(0,chLimit).map(r=>`<article class="chrow"><div>${linkB(r.id,'cname')}<small>${esc(r.market)}</small></div><div><strong>${esc(r.operator||'当地运营方未查明')}</strong><small>${esc(r.status)}</small></div><div><b>${esc(publicMode(r))}</b><small>${esc(ownershipDetails(r))}</small></div><div>${esc(r.note)}${r.url?relationSource(r):''}<a class="text" href="#brand/${r.id}/market">五地合作 →</a></div></article>`).join('')}</div>`+nextCh(rows.length):none('没有符合条件的记录','可以放宽地区或合作方式。'))
}
function channelsPage(){
 if(chFilter.view==='matrix')return channelMatrix();
 const rows=productRelations(),geo=all(['欧洲',...B.filter(isProductBrand).map(b=>b.origin).filter(Boolean).sort()]);
 const options=chSelect('geo','品牌起源地',geo)+chSelect('op','不限运营方',[['known','有具名运营或分销方'],['unknown','运营方待查']])+(chFilter.op==='unknown'?'':chSelect('channel','合作方式',[['distribution','代理或经销'],...all(rows.map(r=>r.channel))])+chSelect('rights','独家性',['独家','非独家','未披露','不适用'])+chSelect('state','关系状态',all(rows.map(r=>r.status))));
 return channelHeader(true,options,['geo','op','channel','rights','state'])+`<div id="channelResult">${channelList()}</div>`
}
function updateChannel(rerender=false,keepLimit=false){
 if(!keepLimit)chLimit=defaultChLimit();
 chMoreOpen=!!document.querySelector('.od-ch-more[open]');
 rememberChannel();
 const vals=new URLSearchParams(Object.entries(chFilter).filter(([k,v])=>v));
 history.replaceState(history.state,'','#channels/'+vals);
 if(rerender)render(true);
 else{
  document.querySelector('.chquick a').setAttribute('href',channelSwitchURL());
  $('channelResult').innerHTML=chFilter.view==='matrix'?matrixPanel():channelList()
 }
}
document.addEventListener('input',e=>{if(e.target.id==='chQ'){chFilter.q=e.target.value;if(chFilter.only){chFilter.only='';document.querySelector('.od-ch-tools .chip')?.remove()}updateChannel()}});
document.addEventListener('change',e=>{let k=e.target.dataset.ch;if(!k)return;k=k.slice(3);chFilter[k]=e.target.value;if(k==='op'&&chFilter.op==='unknown'){chFilter.channel=chFilter.rights=chFilter.state='';if(!chFilter.market)chFilter.market='中国'}if(k==='market'&&!chFilter.market&&chFilter.op==='unknown')chFilter.op='';updateChannel(true)});
document.addEventListener('click',e=>{if(e.target.closest('[data-chexport]'))csv('渠道关系_'+date,[['品牌','起源地','经营市场','合作方','合作类型','独家性','期限','状态','说明','核查日','来源','其他依据'],...chMatches().map(r=>[brand(r.id),byId[r.id].origin,r.market,r.operator||'未查明',partnerMode(r),r.exclusive,r.term,r.status,r.note,r.checkedAt,r.url,r.supplement?.map(t=>t.url).join(' ')])])});



;

/* ===== observatory.js ===== */
'use strict';
const signalOrder=['召回','代理权','经销争议','退出','开店','试销','调价','资本变动','新市场'];
function signals(e){return e.signals||[]}
function signalRank(e){const i=signalOrder.findIndex(k=>signals(e).includes(k));return i>=0?i:lensByEvent(e).length?signalOrder.length:-1}
function signalList(rows){
 const a=rows.filter(e=>signalRank(e)>=0).sort((x,y)=>signalRank(x)-signalRank(y)||y.date.localeCompare(x.date));
 return '<div class="dailyhint">按经营动作归类，筹备与已落地分开标记。</div>'+ (a.length?signalOrder.map((q,i)=>{
 const group=a.filter(e=>signalRank(e)===i);
 return group.length?`<div class="sec row"><h2>${q==='代理权'?'代理权与分销':q}</h2><small>${group.length} 条</small></div>`+(compact?ledger(group):group.map(e=>eventCard(e)).join('')):''
 }).join(''):none('当前条件没有信号','可调整类别或市场筛选。'))
}
function faceRows(rows){
 const items=B.filter(b=>!isStar(b.id)&&b.type==='品牌').map(b=>{
 const a=rows.filter(e=>e.ids.includes(b.id)),now=a.filter(e=>days(e.date)<90),m=now.find(e=>signals(e).includes('新市场')),c=a.find(e=>days(e.date)<180&&signals(e).includes('资本变动'));
 return {b,now,a:m||c||now[0],why:[m?'新市场线索':'',c?'资本变动':'',now.length>=3?'近 90 天 '+now.length+' 条':''].filter(Boolean)}
 }).filter(t=>t.why.length).sort((a,b)=>b.why.length-a.why.length||b.a.date.localeCompare(a.a.date));
 return items
}
function exportFaces(){
 csv('新面孔_'+date,[['品牌','筛选依据','参考消息','日期','来源'],...faceRows(feed()).map(({b,why,a})=>[b.name,why.join(' / '),a.title,a.date,a.links.join(' ')])])
}
function faces(rows){
 const items=faceRows(rows);
 return '<div class="dailyhint">排除已关注品牌，选取近 90 天有至少 3 条动态或新市场线索、近 180 天有资本变动的品牌。收录频率不能代表增长。</div>'+ (items.map(({b,why,a})=>`<article class="event"><div class="row wrap">${linkB(b.id,'cname')}<span class="badge green">${why.join(' · ')}</span><span class="sp"></span>${star(b.id)}</div><div>${dateHint(a)} ${a.date}　${btn(esc(a.title),'event',a.id,'text')}</div></article>`).join('')||none('没有符合条件的新面孔','可调整市场或消息类别。'))
}
const fieldsOfAction={material:'材料与技术',price:'发布价格',partner:'合作对象',channel:'渠道动作',content:'内容与推广'};
function actionNotes(e){
 const rows=Object.entries(fieldsOfAction).filter(([k])=>e.action?.[k]);
 return !rows.length?'':`<dl class="actionnotes">${rows.map(([k,n])=>'<dt>'+n+'</dt><dd>'+esc(e.action[k])+'</dd>').join('')}</dl>`
}
let monthYear='',monthPick='';
function brandMonths(list){
 const rows=list.filter(e=>['产品','联名','社群'].includes(e.kind)&&['公开日期','事件日'].includes(e.basis));
 if(!rows.length)return '';
 const yrs=all(rows.map(e=>e.date.slice(0,4))).sort().reverse(),yr=yrs.includes(monthYear)?monthYear:yrs[0];
 return `<details class="calendar" ${monthPick||monthYear?'open':''}><summary>品牌月历 · 新品、联名与社群</summary>
 <p>按公开日或明确事件日统计。一条消息计一次，空格表示暂无记录。未标明日期的简报不计入。</p>
 ${tabs('calYear',yrs.map(y=>[y,y]),yr)}<div class="months">${Array.from({length:12},(_,i)=>{
 const t=yr+'-'+String(i+1).padStart(2,'0'),events=rows.filter(e=>e.date.startsWith(t)),kinds=all(events.map(e=>e.kind));
 return btn((i+1)+' 月<b>'+(events.length||'—')+'</b><small>'+kinds.join(' / ')+'</small>','calMonth',t,monthPick===t?'active':'')
 }).join('')}</div>${monthPick?rows.filter(e=>e.date.startsWith(monthPick)).map(e=>`<div>${e.date} ${btn(esc(e.title),'event',e.id,'text')}</div>`).join('')||'<p>本月暂无可定位的记录。</p>':''}</details>`
}
function sectionTabs(tab){
 const choices=[['industry','行业统计'],['actions','品牌动作'],['prices','标价样本'],...(magazineEnabled()?[['goout','杂志选品']]:[])];
 return `<label class="dataJump">查资料<select id="deskSection" aria-label="切换资料">${choices.map(([id,t])=>`<option value="${id}" ${tab===id?'selected':''}>${t}</option>`).join('')}</select></label>`
}
document.addEventListener('change',e=>{if(e.target.id==='deskSection')location.hash='#industry/'+(e.target.value==='industry'?'all':e.target.value)});
function actionsPage(){
 return heading('品牌动作','可搜品牌别名、材料、联名对象和渠道。')+sectionTabs('actions')+
 `<div class="row wrap sectorcontrols"><input class="in" id="actionQ" type="search" value="${esc(actionTerm)}" placeholder="搜品牌、联名对象、材料或动作" aria-label="搜索品牌动作"><select id="actionK" aria-label="限定字段"><option value="">全部字段</option>${Object.entries(fieldsOfAction).map(([k,v])=>`<option value="${k}" ${k===actionField?"selected":""}>${v}</option>`).join('')}</select></div><div id="actionList">${actionResults(actionTerm,actionField)}</div>`
}
function actionResults(q,key){
 const words=q.trim().split(/\s+/).map(norm).filter(Boolean);
 const a=E.filter(e=>{
  if(!e.action||key&&!e.action[key])return false;
  const body=norm(key?e.action[key]:[e.title,e.summary,e.region,...e.ids.map(i=>[brand(i),byId[i]?.alias||'',i].join(' ')),...Object.values(e.action)].join(' '));
  return words.every(w=>body.includes(w))
 });
 return `<div class="sectorline"><b>匹配 ${a.length} 条</b>只列有公开依据的做法，实际效果另核</div><div class="actgrid">${a.map(e=>`<article class="panel statcard"><small>${esc(e.date)} · ${esc(e.region)} · ${esc(e.kind)}</small><h2>${btn(esc(e.title),'event',e.id,'titlelink')}</h2>${actionNotes(e)}<div class="row wrap">${e.ids.map(i=>linkB(i)).join('')}<span class="sp"></span>${e.links.map((u,i)=>ext(u,i?'来源 '+(i+1):e.by)).join(' ')}</div></article>`).join('')}</div>`
}
const cutoffs=[0,500,1000,1500,2000,3000,5000,Infinity];
let priceCat='',priceGeo='',priceMarket='',priceGeoType='market',priceHit=[],priceWord='',actionTerm='',actionField='';
function readObservationRoute(v,params){
 if(v==='prices'){
  priceWord=params.get('word')||'';priceGeoType=params.get('origin')?'origin':'market';
  priceGeo=params.get(priceGeoType)||'';priceCat=params.get('cat')||'';
  if(!productCategories.includes(priceCat))priceCat=''
 }
 if(v==='actions'){
  actionTerm=params.get('word')||'';actionField=Object.hasOwn(fieldsOfAction,params.get('key'))?params.get('key'):''
 }
}
function observationHash(){
 const tags=industryView==='prices'?{[priceGeoType]:priceGeo,cat:priceCat,word:priceWord}:{word:actionTerm,key:actionField};
 const qs=new URLSearchParams(Object.entries(tags).filter(([,v])=>v));
 history.replaceState(history.state,'','#industry/'+industryView+(qs.size?'?'+qs:''))
}
function priceDateLabel(b){
 const dates=all(b.prices.map(s=>s.priceDay).filter(Boolean));
 return dates.length>1?'分币种汇率见详情':dates.length?dates[0]+' 汇率':'人民币原价'
}
function quoteRate(p){
 const old=p.priceDay!==D.financeFx?.date;
 const origin=esc(p.priceOrigin||'商品页')+' · '+esc(p.date);
 const ccy=esc(p.currency);
 if(!p.priceDay||!num(p.priceRate))return origin;
 return `${origin}　1 ${ccy} ≈ ${p.priceRate.toFixed(6)} 元 · ${ext(old?D.fx:D.financeFx.source,p.priceDay+(old?' 备用汇率':' 汇率'))}`
}
function sampleQuote(p){
 if(!num(p.rmb))return `<div class="price">${esc(p.price)}</div><small>${esc(p.market)} · ${esc(p.date)}</small>`;
 const approx=p.currency==='CNY'?'':'约 ';
 const other=p.currency==='CNY'?'':' · '+esc(p.price);
 const promotion=num(p.campaign)?`<span class="observedOffer">${esc(p.campaignLabel||'活动展示价')} ${Math.round(p.campaign*p.priceRate).toLocaleString('zh-CN')} 元${approx?'（'+esc(p.campaign+' '+p.currency)+'）':''}</span>`:'';
 return `<div class="quoteMain">标价 ${approx}<b>${p.rmb.toLocaleString('zh-CN')} 元</b>${other} ${promotion}</div>`
}
function priceSamples(){
 return B.flatMap(b=>b.prices.filter(p=>num(p.rmb)).map(p=>({p,b,place:priceGeoType==='market'?p.market:b.origin||'起源待核',name:p.name||b.products.find(x=>x[2]===p.url)?.[0]||b.name})))
}
function quoteList(rows){
 return rows.map(({p,b,name})=>`<article class="sample quoteRow"><div class="quoteTop">${linkB(b.id)}<span>${esc(p.market)} · ${esc(p.date)}</span></div><h3>${esc(name)}</h3>${sampleQuote(p)}${p.note?'<p>'+esc(p.note)+'</p>':''}<small>${quoteRate(p)}　${ext(p.url,'查原文')}</small></article>`).join('')
}
function pricePage(){
 const places=all(priceSamples().map(x=>x.place)).sort();
 const options=(key,label,ls,v)=>opt(key,label,[['',label],...ls],v).replace('data-k','data-price');
 return heading('价格带','标价、活动价都不能当成实际成交价。')+sectionTabs('prices')+
 `<div class="row wrap sectorcontrols quoteControls">${tabs('pricePlace',[['market','标价市场'],['origin','品牌起源地']],priceGeoType)}${options('cat','所有主类',productCategories,priceCat)}${options('geo','全部地区',places,priceGeo)}
 <input class="in" id="quoteQ" placeholder="搜品牌、款号或品类" aria-label="搜索价格样本" type="search" value="${esc(priceWord)}"></div>
 <div id="pricesView">${quoteResults()}</div>`
}
function quoteResults(){
 const terms=priceWord.trim().split(/\s+/).map(norm).filter(Boolean);
 const sample=priceSamples().filter(({b,p,place,name})=>{
  if(priceCat&&b.category!==priceCat||priceGeo&&priceGeo!==place)return false;
  const body=norm([b.id,b.name,b.alias,p.market,p.price,name].join(' '));
  return terms.every(t=>body.includes(t))
 }).sort((a,b)=>b.p.date.localeCompare(a.p.date)||a.p.rmb-b.p.rmb);
 const data=new Map();priceHit=[];
 for(const row of sample){
  const k=row.place,i=cutoffs.findIndex(n=>n>row.p.rmb)-1;
  if(!data.has(k))data.set(k,Array.from({length:cutoffs.length-1},()=>[]));data.get(k)[i].push(row)
 }
 const band=i=>i===0?'低于 500':i===cutoffs.length-2?'≥ 5,000':cutoffs[i]+'–'+(cutoffs[i+1]-1);
 if(!sample.length)return none('没有符合条件的标价','可放宽地区、品类或搜索词。','<button class="soft" data-quote-clear>重置筛选</button>');
 const count=sample.length,unique=all(sample.map(x=>x.b.id)).length;
 const info=`<div class="sectorline quoteCount"><b>${count} 个标价样本 · ${unique} 个主体</b>　${(priceWord||priceGeo||priceCat)?'<button class="text" data-quote-clear>重置筛选</button>':''}</div>`;
 const bins=`<details class="quoteBins" ${!finCompact()&&!priceWord&&count>8?'open':''}><summary>按人民币标价看分布 · 点数字看款式</summary><div class="scroll panel"><table class="pricing"><thead><tr><th>${priceGeoType==='market'?'标价市场':'起源地'}</th>${cutoffs.slice(0,-1).map((_,i)=>'<th>'+band(i)+'</th>').join('')}</tr></thead>
 <tbody>${[...data].sort((a,b)=>b[1].flat().length-a[1].flat().length).map(([k,groups])=>`<tr><td>${esc(k)}</td>${groups.map((a,i)=>`<td>${a.length?btn(a.length,'priceHit',priceHit.push({title:k+' · '+band(i)+' 元',a})-1,'chip'):'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
 const fallback=sample.some(x=>x.p.priceDay&&x.p.priceDay!==D.financeFx?.date);
 const converted=sample.some(x=>x.p.currency!=='CNY');
 const scope=`<div class="quoteScope">按款式和配色计数，仅代表已收录样本。${converted?'外币按 '+ext(D.financeFx.source,D.financeFx.date+' 汇率')+' 折算后取整。':''}${fallback?'加元和韩元沿用 '+ext(D.fx,'2025 年末汇率')+'。':''}</div>`;
 const cap=finCompact()?8:12;
 const items=(rows)=>`<div class="quoteGrid">${quoteList(rows)}</div>`;
 return info+(finCompact()?'':scope+bins)+items(sample.slice(0,cap))+(count>cap?`<details class="quoteMore"><summary>其余 ${count-cap} 个标价</summary>${items(sample.slice(cap))}</details>`:'')+(finCompact()?bins+scope:'')
}
function priceDetails(i){
 const {title,a}=priceHit[i];
 dialog(title,quoteList(a.slice().sort((a,b)=>a.p.rmb-b.p.rmb)))
}
function updateActionList(){
 actionTerm=$('actionQ').value; actionField=$('actionK').value;
 $('actionList').innerHTML=actionResults(actionTerm,actionField);observationHash()
}
document.addEventListener('input',e=>{
 if(e.target.id==='actionQ')updateActionList();
 if(e.target.id==='quoteQ'){priceWord=e.target.value;$('pricesView').innerHTML=quoteResults();observationHash()}
});
document.addEventListener('change',e=>{
 if(e.target.id==='actionK')updateActionList();
 if(e.target.dataset.price){
  if(e.target.dataset.price==='cat')priceCat=e.target.value;else priceGeo=e.target.value;
  observationHash();$('pricesView').innerHTML=quoteResults()
 }
});
document.addEventListener('click',e=>{
 if(e.target.closest('[data-quote-clear]')){priceGeoType='market';priceCat=priceGeo=priceWord='';observationHash();render(true)}
 if(e.target.closest('[data-act="pricePlace"]'))queueMicrotask(observationHash)
});



;

/* ===== operators.js ===== */
'use strict';
// Analytical records share the article URL, version history, source list and watch state.
function opChecks(t){return (D.operatorStudies?.checks||[]).filter(r=>r.key===t.key)}
function opSchedule(t){
 const checks=opChecks(t).sort((a,b)=>a.due.localeCompare(b.due));
 if(!checks.length)return '';
 const next=checks[0];
 return (next.blocked?'待补核':next.due<=date?'已到核查日':'下次核查 '+next.due)+(checks.length>1?' · '+next.question:'')
}
function opRetail(){
 const rows=D.operatorStudies?.retail||[];
 return '<div class="opRetail">'+rows.map((v,i)=>'<details '+(i?'':'open')+'><summary><b>'+esc(v.title)+'</b><small>'+v.members.map(id=>esc(byId[id].name)).join('　/　')+'</small></summary><p>'+esc(v.finding).replace(/。(日本 Alpen|美国 REI|迪卡侬德国)/,'。</p><p>$1')+'</p><p class="opLimit">'+esc(v.limit)+'</p><p><strong>接着看　</strong>'+esc(v.next)+'</p><small>上次核实 '+esc(v.verified)+(v.blocked?' · 仍待核':v.due<=date?' · 到期待核':' · 下次核查 '+esc(v.due))+'</small><details class="opEvidence"><summary>核对 '+v.sources.length+' 份依据</summary>'+v.sources.map(s=>'<p>'+ext(s.url,s.label)+'<small>'+esc(s.locator)+'</small></p>').join('')+'</details>'+(v.prior?.length?'<details class="opEvidence"><summary>上次判断与本次变化</summary><p>'+esc(v.delta)+'</p>'+v.prior.map(x=>'<p>'+esc(x.checked+'　'+x.finding)+'</p>'+x.sources.map(y=>ext(y.url,y.label)).join(' ')).join('')+'</details>':'')+'</details>').join('')+'</div>'
}
function opTable(header,rows){
 const line=(values,tag)=>'<tr>'+values.map((v,i)=>i?'<'+tag+'>'+esc(String(v))+'</'+tag+'>':'<th scope="'+(tag==='th'?'col':'row')+'">'+esc(String(v))+'</th>').join('')+'</tr>';
 return '<table><thead>'+line(header,'th')+'</thead><tbody>'+rows.map(row=>line(row,'td')).join('')+'</tbody></table>'
}
function opCard(title,body,caption){
 return '<figure class="opVisual"><figcaption>'+esc(title)+'</figcaption>'+body+'<small>'+esc(caption)+'</small></figure>'
}
function opDtc(x,i=3){
 const pct=n=>(n>0?'+':'')+n.toFixed(1)+'%';
 const rows=x.rates[0].map((r,j)=>[j+1===x.rates[0].length?'累计':'Q'+(j+1),pct(r),pct(x.rates[i][j]),x.breadth[j]+'/4']);
 return opTable(['期间','全球','剔除后','增长区数'],rows)
}
document.addEventListener('change',e=>{
 if(e.target.id!=='opExclude')return;
 const x=D.operatorStudies.figures['columbia-dtc-regions'];
 document.getElementById('opDtcTable').innerHTML=opDtc(x,Number(e.target.value))
})
function opGraphic(t){
 const db=D.operatorStudies;if(!db||t.change==='推翻')return '';
 const x=db.figures[t.key];
 if(t.key==='europe-recovery'&&x){
  const f=x.firms.map(m=>'<a href="'+esc(D.fin[m.id].online)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(D.fin[m.id].entity)+'</span>'+m.signs.map(n=>n?'<span>盈</span>':'<span class="opMinus">亏</span>').join('')+'</a>').join('');
  return opCard('亏损的公司，哪些走了出来？',opTable(['年度','上年亏','新亏','扭亏','当年亏'],x.rows)+
  '<details class="opEvidence"><summary>逐家核对 '+x.firms.length+' 家公司</summary><div class="opMatrix"><div><span>点公司名查原文</span>'+[x.rows[0][0]-1,...x.rows.map(y=>y[0])].map(y=>'<span>'+y+'</span>').join('')+'</div>'+f+'</div></details>','单位为家。按同一批法人年末净利润配对。上年亏损加新转亏，减去扭亏，得到当年亏损。')
 }
 if(t.key==='columbia-dtc-regions'&&x){
  return opCard('换个地区，直销还增长吗？','<label class="opChoice">两年同期都去掉<select id="opExclude">'+['美国','拉美及亚太','欧洲、中东和非洲','加拿大'].map((q,i)=>'<option value="'+(i+1)+'" '+(i===2?'selected':'')+'>'+q+'</option>').join('')+'</select></label><div aria-live="polite" id="opDtcTable">'+opDtc(x)+'</div>','报告美元同比。增长区数始终按全部四区统计。累计按各期金额加总后重算。')
 }
 if(t.key==='511-q3-2026'&&x){
  const fx=D.financeFx,rate=fx.rates.USD,fmt=v=>(v*rate).toLocaleString('zh-CN',{maximumFractionDigits:1});
  const heading=['期间','美国减少','亚太增加','补回'];
  const rows=convert=>x.rows.map(([us,ap,v],i)=>[i?'三季度':'上半年',convert(us),convert(ap),v==null?'不适用':v+'%']);
  return opCard('亚太增量能补回多少美国的缺口？',opTable(heading,rows(fmt))+
   '<details class="opEvidence"><summary>核对美元原数与汇率</summary>'+opTable(heading,rows(String))+'<small>单位为万美元。'+esc(fxPair('USD',rate))+'　'+ext(fx.source,fx.date+' 欧洲央行')+'</small></details>','2026 年，人民币万元。上半年取前九个月减三季度。只比两区，亚太没有单列中国。')
 }
 if(t.key==='dod-store-depth'&&t.checked==='2026-12-22'&&!t.prior?.length){
  return opCard('参加快闪的店里，几家标明展示帐篷？','<div class="opDots" aria-hidden="true">'+'<i></i>'.repeat(46)+'</div><p><b>8</b> 家标两色　<b>13</b> 家只标红色　<b>25</b> 家未标</p>','每格一家店。未标展示的门店，仍要单独确认。')
 }
 if(t.key==='danner-repeat'){
  const pairs=db.pairs.find(v=>t.ids.every(id=>v.pair.includes(id)));
  if(!pairs)return '';
  return opCard('同一对搭档，历次联名改了什么',pairs.items.map(([period,id])=>'<a class="opItem" href="'+magazineURL({brand:'danner',item:id})+'"><span>'+esc(period.slice(3))+'</span><b>'+esc(D.goout.items.find(v=>v.id===id).name)+'</b> →</a>').join(''),'按刊期排列。点击款名核对刊页。刊载日期和上市时间可能不同。')
 }
 return ''
}
function opMore(t){
 const c=opChecks(t);if(!c.length||t.change==='推翻')return '';
 const others=D.operatorStudies.checks.filter(x=>x.key!==t.key&&c.some(r=>r.method===x.method));
 const related=readerNotes().filter(q=>others.some(r=>r.key===q.key)&&q.change!=='推翻');
 return '<section class="opMore"><h2>接下来核实什么</h2>'+c.map(v=>'<p><small>'+esc(v.due)+' · '+(v.blocked?'资料待补':v.due<=date?'到期待核':'计划核查')+(v.status==='维持'?' · '+esc(v.checked)+' 维持判断':'')+'</small><b>'+esc(v.question)+'</b>'+esc(v.probe)+'</p>').join('')+
 (related.length?'<details class="opEvidence"><summary>换个品牌，看同一个问题</summary>'+related.map(researchLink).join('')+'</details>':'')+'</section>'
}
function opRevisions(){
 const vs=readerNotes().flatMap(t=>{
  const v=[...(t.prior||[]),t].filter(q=>!q.internal&&q.state==='定稿').slice(1).filter(q=>['加强','修正','削弱','推翻'].includes(q.change));
  return v.length?[{t,v:v.at(-1)}]:[]
 }).sort((a,b)=>b.v.checked.localeCompare(a.v.checked)).slice(0,2);
 if(!vs.length)return '';
 return '<div class="opRevisions">'+vs.map(({t,v})=>'<a href="'+perm(t)+'"><span>'+esc(v.checked.slice(5))+' · '+esc(v.change)+'</span><b>'+esc(v.title)+'</b></a>').join('')+'</div>'
}
function opCatalog(){
 return '<a class="opReading" href="#research/retail"><b>六家海外零售商</b><span>开店、客数与复购 →</span></a>'
}
function opDiscovery(brandId){
 const db=D.operatorStudies;
 const matches=db?.pairs.filter(v=>!brandId||v.pair.includes(brandId));if(!matches?.length)return '';
 return '<details class="opEvidence opPairs"><summary>哪些联名搭档再次登刊？</summary><p>只计公开库中分属不同刊期、不同条目的联名。同款重复引用只取最早一期，不能推算补货次数。</p>'+matches.map(v=>'<details><summary>'+v.pair.map(id=>esc(byId[id].name)).join(' × ')+' · '+new Set(v.items.map(r=>r[0])).size+' 期</summary>'+v.items.map(([m,id])=>'<a class="opItem" href="'+magazineURL({brand:v.pair[0],item:id})+'"><span>'+esc(m.slice(3))+'</span>'+esc(D.goout.items.find(x=>x.id===id).name)+' →</a>').join('')+'</details>').join('')+'</details>'
}


;

/* ===== reading.js ===== */
'use strict';
// Every view links to one event, one profile or one versioned research record.
function topRoute(k){
 if(['research','compare','industry'].includes(k))return 'research';
 if(['find','channels','brand'].includes(k))return 'find';
 return k;
}
function primaryNav(k){
 return [['news','今日'],['research','研究'],['find','找品牌'],['fav','关注']].map(([id,label])=>
 `<a href="#${id}" ${topRoute(k)===id?'class="active" aria-current="page"':''}>${icon(id==='research'?'industry':id)}${label}</a>`).join('')
}
function innerNav(k){
 if(k==='research'&&location.hash.split('/')[1])return '';
 const links=topRoute(k)==='research'?[['research','研究判断'],['industry','行业数据'],['compare','财务对比']]:
 ['find','channels'].includes(k)?[['find','品牌与地图'],['channels','渠道关系']]:[];
 return !links.length?'':`<nav class="shelves" aria-label="栏目">${links.map(([id,title])=>`<a href="#${id}" ${k===id?'aria-current="page"':''}>${title}</a>`).join('')}</nav>`
}
function trust(t){return noteStatus(t)||({A:'高',B:'中',C:'待验证'})[t.level]}
function perm(t){return '#research/'+encodeURIComponent(t.key)}
function issueItems(){
 return (D.reading?.picks||[]).map(p=>({t:readerNotes().find(r=>r.key===p.key),event:E.find(e=>e.id===p.event),brief:p.brief})).filter(i=>i.t&&i.t.state==='定稿'&&i.t.change!=='推翻')
}
function weeklyList(){
 return (D.reading?.weekly||[]).map(w=>({...w,t:readerNotes().find(r=>r.key===w.key)})).filter(i=>i.t)
}
// Count distinct public judgments changed in this edition. Editing a draft, a first
// publication and a check that confirms the existing view are not a revision.
function editionRevisions(stamp,notes=readerNotes()){
 return notes.filter(t=>{
  let published=false;
  for(const v of [...(t.prior||[]),t]){
   if(v.internal||v.state==='试读')continue;
   if(published&&v.checked===stamp&&['加强','削弱','修正','推翻'].includes(v.change))return true;
   published=true
  }
  return false
 })
}
function editionChanges(){
 const stamp=D.reading?.date||D.time.slice(0,10),rows=editionRevisions(stamp);
 dialog('判断修订 · '+stamp,(rows.length?rows.map(t=>
   '<a class="paperLink" href="'+perm(t)+'"><div><strong>'+esc(t.title)+'</strong><span>'+esc(t.delta||t.change)+'</span></div> →</a>'
 ).join(''):'<p>本期暂无足以改变判断的新证据。</p>')+
 '<p class="hint">只计公开后发生实质变化的判断。首次发布和复核未变均不计入。</p><a class="text" href="#research">查看全部研究 →</a>')
}
function dailyOverview(stamp,today){
 const entries=E.filter(e=>e.added===stamp),fresh=entries.length;
 const sameDay=entries.filter(e=>e.date===stamp&&e.basis==='公开日期').length;
 const changed=editionRevisions(stamp).length;
 const opportunities=E.filter(e=>signalRank(e)>=0&&days(e.date)>=0&&days(e.date)<7).length;
 return `<div class="morningStats" role="group" aria-label="${today?'今日':'本期'}速览">
  <a href="#news/all?period=${today?'fresh':'edition'}"><span>${today?'今日':'本期'}收录</span><b>${fresh}<small>当日发布 ${sameDay}</small></b></a>
  ${changed?`<button data-act="editionChanges"><span>判断修订</span><b>${changed}</b></button>`:''}
  <a href="#news/signals?period=7"><span>经营变化</span><b>${opportunities}<small>近7天</small></b></a>
  ${changed?'':`<a href="#news/faces" title="不含已关注品牌，按近 90 天活动或近 180 天资本变化"><span>关注外活跃</span><b>${faceRows(E).length}<small>品牌</small></b></a>`}
 </div>`
}
function todayPanel(){
 const stamp=D.reading?.date||D.time.slice(0,10),today=stamp===date;
 const items=issueItems(),w=weeklyList()[0],cutoff=D.checks?.news?.until,clock=cutoff?.startsWith(stamp)?cutoff.slice(11,16):D.time.slice(11,16);
 const entry=({t,event,brief},i)=>{
  const label=event?(event.date===stamp&&today&&event.basis==='公开日期'?'今日发布':event.date.slice(5))+' · '+t.tag:(t.checked===stamp?(t.tag.includes('季度')?t.tag:'专题解读'):'持续跟踪');
  const related=event&&lensByEvent(event).find(x=>x.due&&days(x.due)>=-7&&x.status!=='已结束');
  const ref=event?`<a class="leadEvent" data-act="goEvent" data-v="${esc(event.id)}" href="#story/${esc(event.id)}">对应事件 ↓</a>`:'';
  return `<details class="leadRow" data-idea="${esc(t.key)}" ${i===0?'open':''}><summary>
    <span class="leadIndex">0${i+1}</span><span><span class="leadMeta">${esc(label)} <span>可信度${trust(t)}</span>${ref}</span>
    <strong>${esc(t.title)}</strong>${related?'<small class="nextHint"><a href="'+caseHref(related)+'">'+esc(checkpointText(related))+'</a></small>':''}</span><span class="turn"  aria-hidden="true">⌄</span>
   </summary><div class="leadBrief">
   <div class="leadFact">${proofMoney(brief||t.proof[0]?.text||t.why||t.reason)}</div>
   <details class="leadProof"><summary>查看依据 · ${t.proof.length} 条</summary>${noteDetail(t)}</details>
   <a class="leadRead" href="${perm(t)}">完整研究 →</a></div></details>`
 };
 const prev=items.length&&items.every(i=>i.t.checked!==stamp&&i.event?.date!==stamp);
 return `<section class="morning" aria-label="本期重点">
 <div class="briefHead"><h1>${today?'今日重点':'最近一期'}</h1><time datetime="${esc(stamp)}">${esc(stamp)} · ${cutoff?.startsWith(stamp)?'检索至 ':''}${esc(clock)} 北京时间</time></div>
 ${dailyOverview(stamp,today)}
 ${prev||!items.length?'<p class="oldBrief">本期暂无足以改变判断的新证据。'+(items.length?'以下事项仍在跟踪。':'')+'</p>':''}
 ${items.map(entry).join('')}
 <div class="briefBottom">${w?`<a href="${perm(w.t)}"><span>${days(w.published)<7?'本周研究':'往期研究'}</span>${esc(w.t.title)} →</a>`:''}<a href="#research">全部研究 →</a></div>
 </section>`
}
function latestShortcut(b){
 const e=recent(b.id)[0],prod=isProductBrand(b);
 return `<section class="fastInfo">${e?`<button class="lastChange" data-act="event" data-v="${esc(e.id)}"><span>最近动态 · ${esc(e.date)}</span><strong>${esc(e.title)} →</strong></button>`:`<span>${E.some(q=>q.impactIds?.includes(b.id))?'暂无品牌单独动态':'本版暂未收录相关动态'}</span>`}
 ${prod?`<div><a href="#brand/${esc(b.id)}/market/中国">中国市场 →</a></div>`:''}</section>${retailIssue(b)}`
}
function weeklyFigure(w){
 if(!w.chart)return '';
 const s=D.industry.filter(q=>q.series===w.chart).sort((a,b)=>a.period.localeCompare(b.period));
 if(s.length<2||!s.every(q=>q.unit===s[0].unit&&q.value>=0))return '';
 const max=Math.max(...s.map(q=>q.value));
 if(!max)return '';
 return `<figure class="weekFigure"><figcaption>${esc(s[0].region+' · '+s[0].metric)}<small>单位　${esc(s[0].unit)}</small></figcaption>
 ${s.map(q=>`<div><span>${esc(q.period)}</span><div><i style="width:${100*q.value/max}%"></i></div><b>${q.value.toLocaleString('zh-CN')}</b></div>`).join('')}
 <small>${esc(s.at(-1).scope)}　${ext(s.at(-1).url,'核对原文')}</small></figure>`
}
const researchTopics=['市场与品类','品牌与产品','渠道与零售','财务与风险'];
function researchTopic(t){
 return t.topic || (t.scope==='行业'?'市场与品类':t.scope==='跨品牌'?'渠道与零售':'品牌与产品');
}
function researchLink(t){
 const rating=noteStatus(t)||'可信度'+trust(t);
 return `<a class="paperLink" href="${perm(t)}"><div><strong>${esc(t.title)}</strong>
 <span>${esc(t.period||t.basis)}　<small class="paperTrust">· ${esc(rating)}</small></span></div><b aria-hidden="true">→</b></a>`;
}
function researchPage(){
 const slug=location.hash.split('/')[1]||'',list=readerNotes(),weeks=weeklyList(),w=weeks[0];
 if(slug==='retail')return `<article class="deepRead retailIndex"><div class="deepBar"><a href="#research">← 全部研究</a></div><h1>六家海外零售商，三道经营题</h1><p>同一个问题，换两家店看。各家报告期不同，先看做法和结果。</p>${opRetail()}<h2>逐家查经营数据</h2>${retailMonitor(true)}</article>`;
 if(slug.split('?')[0]==='cases')return caseShelf();
 if(slug==='case')return casePage(lensByKey(location.hash.split('/')[2]));
 if(slug){
  const t=list.find(x=>encodeURIComponent(x.key)===slug),sw=weeks.find(q=>q.key===t?.key);
  if(!t)return '<p class="section">本版未收录这条研究。<a href="#research">查看全部研究 →</a></p>';
  if(Object.hasOwn(L.researchReads,t.key)&&L.researchReads[t.key]!==researchStamp(t)){L.researchReads[t.key]=researchStamp(t);persist()}
  return `<article class="deepRead"><div class="deepBar"><a href="#research">← 全部研究</a><div class="od-share">${researchButton(t)}${btn('复制链接','copyNote',t.key,'text')}</div></div>
  <div class="byline">${esc(researchTopic(t))}　·　<span class="trustLevel">可信度${trust(t)}</span></div>
  <h1>${esc(t.title)}</h1><p class="research-period"><span>证据期　${esc(t.period||t.basis)}</span><span>最近核查　${esc(noteCheckDate(t))}</span></p>
  ${sw?weeklyFigure(sw):''}${t.key==='jp-outerwear-prices'&&D.outerwear?outerwearStudy(t):''}${opGraphic(t)}${trackFigure(t)}${noteDetail(t)}${opMore(t)}${t.key==='danner-repeat'?opDiscovery():''}${trackDetails(t)}${researchCases(t)}</article>`
 }
 const articles=list.filter(t=>t.change!=='推翻').sort((a,b)=>b.checked.localeCompare(a.checked));
 const highlights=(D.reading?.highlights||[]).map(key=>articles.find(t=>t.key===key)).filter(t=>t&&t.key!==w?.key);
 const groups=researchTopics.map(topic=>{
  const entries=articles.filter(t=>researchTopic(t)===topic);
  return entries.length?`<details class="research-topic"><summary><strong>${esc(topic)}</strong><small>${entries.length} 篇</small></summary>
   <div>${entries.map(researchLink).join('')}</div></details>`:'';
 }).join('');
 return `<div class="researchShelf">
 
 ${w?`<a class="weekly" href="${perm(w.t)}"><div class="byline">${days(w.published)<7?'每周一题':'最近专题'}　·　${esc(w.published)}</div><h1>${esc(w.t.title)}</h1><p>${esc(w.brief||w.t.why||w.t.reason)}</p><b>查看证据与图表　→</b></a>`:''}
 ${opRevisions()}
 ${highlights.length?`<section class="readGroup research-highlights"><h2>经营观察</h2>${highlights.map(t=>researchLink({...t,period:t.tag})).join('')}</section>`:''}
 ${opCatalog()}
 <details class="opFold"><summary>长期跟踪 <span>五个课题</span></summary>${trackShelf()}</details>
 <section class="research-catalog" aria-label="研究目录"><h2>按议题查研究</h2><div class="readColumns">${groups}</div></section>
 <div class="opLibrary"><a href="#research/cases">经营案例与机会 →</a>
 ${magazineEnabled()?' <p class="research-backup"><a href="'+magazineURL({mode:'studies'})+'">《GO OUT》历史选品案例 →</a></p>':''}
 </div>
 ${LIB&&window.localMagazine?'<a class="localMag" href="'+esc(window.localMagazine.url)+'">'+esc(window.localMagazine.title)+'　↗</a>':''}
 </div>`
}
function copyResearch(k){
 const link=new URL('#research/'+encodeURIComponent(k),location.href);
 if(location.protocol==='file:')return notice('本机版可在浏览器地址栏复制链接');
 link.search='';
 const fail=()=>notice('请复制地址栏中的固定链接');
 if(!navigator.clipboard)return fail();
 navigator.clipboard.writeText(link.href).then(()=>notice('已复制研究链接'),fail)
}
let globeLoad;
function requestGlobe(el,id){
 el.innerHTML='<div class="oldBrief" role="status">正在加载地球仪…</div>';
 if(!globeLoad)globeLoad=new Promise(resolve=>{
  const s=document.createElement('script');s.src='assets/three.min.js';
  s.onload=s.onerror=()=>resolve();document.head.appendChild(s)
 });
 globeLoad.then(()=>{if(el===$(id)&&cur==='find'&&mode==='globe')plot(id,false,true)})
}

// Keep excerpts auditable. Only convert explicitly qualified sums, with original sentences below.
function proofMoney(text){
 const used=new Set(),fx=D.financeFx;
 if(!fx)return esc(text);
 const rendered=text.replace(/(\d[\d,]*(?:\.\d+)?) *(亿|万)(美元|日元|欧元|挪威克朗|英镑|瑞典克朗|丹麦克朗|瑞士法郎)/g,(original,amount,unit,name)=>{
  const ccy=Object.keys(financeCurrency).find(k=>financeCurrency[k]===name);
  if(!ccy||!fx.rates[ccy])return original;
  const n=Number(amount.replaceAll(',',''))*(unit==='万'?1:10000)*fx.rates[ccy];
  if(!num(n))return original;
  used.add(ccy);return money(n)+'元'
 });
 return !used.size?esc(text):`${esc(rendered)}<details class="originalSum"><summary>人民币估算 · 核对原币</summary><p>${esc(text)}</p><small>${[...used].map(c=>esc(fxPair(c,fx.rates[c]))).join('，')}　${ext(fx.source,fx.date+' 欧洲央行')}</small></details>`
}

function localProductRefs(b){
 const ref=window.localMagazine;
 if(!LIB||!ref?.brands[b.id])return '';
 return '<div class="section"><a class="localMag" href="'+esc(ref.url)+'?brand='+encodeURIComponent(b.name)+'">'+esc(ref.title)+' · '+ref.brands[b.id]+' 款 ↗</a><p class="hint">可查中文摘要、刊载价格和原页。编辑选品不能代表销量。</p></div>'
}

function outerwearFor(id){return (D.outerwear?.series||[]).filter(x=>x.brand===id)}
function coatYen(x){return Number(x).toLocaleString('en-US')}
function coatPct(x){return (x>0?'+':'')+Number(x).toLocaleString('en-US',{maximumFractionDigits:1})+'%'}
function coatLine(r,compact=false){
 const o=D.outerwear,fx=D.financeFx?.rates?.JPY;
 const lbl=esc(r.name);
 return `<details class="coat-line">
  <summary><span>${compact?'':'<small>'+esc(brand(r.brand))+'</small>'}${lbl}</span><b>${coatPct(r.change)}</b></summary>
  <div class="coat-points">${r.prices.map((p,i)=>`<div>
    <span>${o.years[i]} 年</span><strong>${coatYen(p)} 日元</strong>${fx?'<small>约 '+coatYen(Math.round(p*fx))+' 元</small>':''}
    <small>${esc(r.skus[i]||'同名系列')}</small>${ext(o.sources[r.refs[i]].url,'原始标价')}</div>`).join('')}</div>
  <p>${esc(r.note)}</p>${compact?coatFx():''}
 </details>`
}
function coatFx(){
 const f=D.financeFx;
 return f?.rates?.JPY?`<small class="coat-fx">人民币仅供参考。按 ${esc(f.date)} 汇率，100 日元约合 ${(100*f.rates.JPY).toFixed(3)} 元，三季用同一汇率。${ext(f.source,'汇率来源')}</small>`:''
}
function outerwearProfile(b,overview){
 const rows=outerwearFor(b.id);
 if(!rows.length)return '';
 const url='#research/jp-outerwear-prices',y=D.outerwear.years;
 if(overview)return `<a class="coat-jump" href="#brand/${esc(b.id)}/products">日本外套 · ${rows.length} 个系列的三季标价 →</a>`;
 return `<section class="coat-study coat-profile"><h3>日本外套 · ${y[0]}–${y[2]} 年涨幅</h3>${rows.map(r=>coatLine(r,true)).join('')}<a class="coat-jump" href="${url}">与其他品牌对比 →</a></section>`
}
function outerwearStudy(t){
 const o=D.outerwear, last=o.bands.at(-1),fx=D.financeFx?.rates?.JPY, fmt=coatYen;
 const warm=o.series.filter(s=>s.cat==='保暖').sort((a,b)=>a.prices[2]-b.prices[2]);
 const shell=o.series.filter(s=>s.cat==='风雨');
 const idx=magazineIndex().byId;
 const center=warm.find(x=>x.key===o.center);
 const lo=Math.floor(Math.min(...o.bands.map(x=>x.low))/10000)*10000;
 const hi=Math.ceil(Math.max(...o.bands.map(x=>x.high))/10000)*10000;
 const pos=x=>100*(x-lo)/(hi-lo);
 const pm=(x,i)=>`<div class="coat-band">
  <div><b>${x.year}</b><span>${fmt(x.low)} – ${fmt(x.high)}</span><strong>${fmt(x.mid)}</strong></div>
  <div class="coat-track" aria-hidden="true"><span style="left:${pos(x.low)}%;width:${pos(x.high)-pos(x.low)}%"></span><i style="left:${pos(x.mid)}%"></i></div></div>`;
 const edition=e=>`<details class="coat-print"><summary><span>${e.year} · ${e.n} 款</span><b>${fmt(e.mid)}</b><b>${fmt(e.regular)}</b></summary>
 <p>常规款 ${e.standard} 件。点商品名查看刊载位置和商品说明。</p>${e.rows.map(x=>`<a href="${magazineURL({item:x.id})}"><span>${esc(idx.get(x.id).name)}<small>${esc(x.kind)} · PDF 第 ${x.page} 页</small></span><b>${fmt(x.price)} ↗</b></a>`).join('')}</details>`;
 return `<section class="coat-study" aria-label="日本外套三季对照">
  <p class="coat-lead">三季下来，${o.overall.up} 款涨、${o.overall.flat} 款持平${o.overall.down?'、'+o.overall.down+' 款降':''}。最近一年涨跌开始分化，${o.last.up} 款涨、${o.last.flat} 款持平、${o.last.down} 款降。基础款和升级款要分开看。</p>
  <figure class="coat-chart"><figcaption>9 个保暖系列的中间价带 <small>日本标价 · 日元</small></figcaption>
  <div class="coat-head"><span>秋冬季</span><span>中间一半的价位</span><span>中位价</span></div>
  ${o.bands.map(pm).join('')}
  <div class="coat-axis"><span>${fmt(lo)}</span><span>圆点为中位价</span><span>${fmt(hi)}</span></div>
  ${fx?`<p>${last.year} 年中间价带约合人民币 <b>${fmt(Math.round(last.low*fx))}–${fmt(Math.round(last.high*fx))} 元</b>。</p>`:''}
  </figure>
  <h3>中位价 ${coatPct(o.shelf)}，与逐款算出的 ${coatPct(o.overall.median)} 差在哪？</h3>
  <p>把每年的 9 款按标价排序，${center?'第 5 款连续三季都是 '+esc(brand(center.brand))+' 的 '+esc(center.name)+'。它涨了 '+o.shelf+'%。':'比较三季排在第 5 的价格。'}把 9 款各自的涨幅再排序，排在中间的涨幅是 ${o.overall.median}%。后者更能说明这批产品通常涨了多少。</p>
  <p>只看能确认最近两季货号没变的 ${o.strict.n} 款，涨幅中位数是 ${o.strict.median}%。其余系列涉及换款或缺少连续货号。</p>
  <details class="coat-group"><summary>查 9 个保暖系列的标价与货号</summary><small>右侧为首尾两季涨幅。点系列看三季原价和出处。</small>
  ${warm.map(x=>coatLine(x)).join('')}${coatFx()}</details>
  <details class="coat-group"><summary>另看 and wander 的 3 款风雨外套</summary><p>同一品牌的 3 款风雨衣，各自涨幅也不同。这组单独看，不计入保暖款。</p>${shell.map(x=>coatLine(x)).join('')}${coatFx()}</details>
  <h3>杂志里的外套，价格怎么变？</h3>
  <p>《GO OUT》三期 12 月号中，本站收录的保暖、羽绒和抓绒外套，刊价中位数累计上涨 ${o.cover}%。但只看最近一年，含联名时为 <b>${coatPct(o.inclYoy)}</b>，只留常规款却是 <b>${coatPct(o.regularYoy)}</b>。选了哪些款，足以改变结果的方向。</p>
  <div class="coat-issues"><div class="coat-head"><span>12 月号</span><span>全部 · 日元</span><span>常规 · 日元</span></div>${o.editions.map(edition).join('')}</div>
  <small>点年份查各款。两列都是中位刊价，样本限于本站已核记录。每年品牌和品类都会变，不能把差值都归因于联名。</small>
  <details class="coat-group"><summary>怎么选款、计算和复核</summary>
  <p>“山系”在这里指日本市场里兼顾城市穿搭和户外使用的外套，包含海外品牌在日本销售的款。优先选连续三季能核价的常规系列，包含轻量羽绒和合成棉服。这会漏掉短期流行款和已停产款。</p>
  <p>保暖组每系列权重相同，升序第 3 至第 7 个价格界定中间价带。涨幅按日元末期价除以首期价再减 1，跨两个年度间隔。以日本官网、目录、调价公告及零售商标价为准，排除促销价。刊例按期号和商品去重。</p>
  ${coatFx()}</details>
  <p class="coat-due">${esc(o.checked)} 核价 · ${o.due<=date?'本轮复核到期':'下次复核 '+esc(o.due)}。发现调价会提前查证。</p>
 </section>`
}

// Same stable note and follow state in dossiers, this index and the weekly edition.
function trackShelf(){
 const links=(D.tracks||[]).map(r=>{
  const t=readerNotes().find(q=>q.key===r.key);
  if(!t||t.change==='推翻')return '';
  const changed=['加强','削弱','修正'].includes(t.change)&&days(t.checked)<7;
  return `<a href="${perm(t)}"><span>${esc(r.label)}${noteStatus(t)?'<small>待复核</small>':changed?'<small>已修订</small>':''}</span><strong>${esc(t.title)}</strong><i aria-hidden="true">→</i></a>`
 }).join('');
 return links?`<section class="tracking" aria-label="海外跟踪"><h1>跟踪中的五个问题</h1>${links}</section>`:''
}
function trackFigure(t){
 const item=D.tracks?.find(x=>x.key===t.key);
 if(!item||t.change==='推翻')return '';
 if(item.panel){
  const {n,rows,members,years}=item.panel,last=years.at(-1);
  const line=r=>`<div class="cohort"><span>${r.year}</span><div class="cut" aria-hidden="true"><i style="width:${r.cut/n*100}%"></i><b style="width:${r.cutLoss/n*100}%"></b></div><strong>${r.cutLoss} / ${r.cut} 家</strong></div>`;
  const pctText=n=>(n>0?'+':'')+n.toFixed(1)+'%';
  return `<figure class="trackFig"><figcaption>库存下降的公司里，有多少家亏损？</figcaption>
  <div class="trackKey"><span>其中亏损</span><span>库存下降</span><small>固定样本 ${n} 家</small></div>
  ${rows.map(line).join('')}${lossBreakdown(members,last)}
  <details><summary>查 ${last} 年每家公司的账目</summary>
  <p>按公司原币同比。点公司名可看来源。存货按年末账面金额计算。</p>
  <div class="trackFirm"><span>经营公司</span><span>收入</span><span>存货</span><span>净利</span></div>
  ${[...members].sort((a,b)=>a.stock-b.stock).map(m=>`<div class="trackFirm">${ext(D.fin[m.id].online,m.name)}<span>${pctText(m.rev)}</span><span>${pctText(m.stock)}</span><span class="${m.loss?'isLoss':''}">${m.loss?profitDirection(m,last)||'亏损':'非负'}</span></div>`).join('')}</details></figure>`
 }
 return `<figure class="trackFig"><figcaption>${esc(item.caption)}</figcaption>${item.rows.map(x=>`<div class="trackPair"><span>${esc(x.label)}</span><strong>${esc(x.value)}</strong></div>`).join('')}${contributionReadout(item)}</figure>`
}
function trackDetails(t){
 const item=D.tracks?.find(x=>x.key===t.key);
 if(!item)return '';
 const open=item.milestones.filter(m=>!m.result),closed=item.milestones.filter(m=>m.result);
 const next=item.due;
 const byDate=m=>{
  const src=D.research.sources[m.ref],prior=m.result;
  const link=prior?ext(m.resultUrl,m.resultBy):m.case?`<a href="#research/case/${esc(m.case)}">看原始依据 →</a>`:ext(src.url,src.by);
  return `<div class="trackCheck"><time>${esc(m.due)} · ${prior?'已回查':m.due<=date?'待核实':'计划复核'}</time>
  <strong>${esc(m.title)}${m.months?' · 满 '+m.months+' 个月':''}</strong>
  <p>${esc(prior||m.task)}</p>${prior?'<small>核对日 '+esc(m.checked)+' </small>':''}${link}</div>`
 };
 const related=item.related.map(key=>readerNotes().find(x=>x.key===key&&x.change!=='推翻')).filter(Boolean);
 return `${t.key==='global-channel-mix'?retailMonitor():''}<section class="trackingMore">
 <h2>跟踪进度</h2><p>${item.blocked?'资料待补核。':next<=date?'已到复核日。':'专题下次复核 '+esc(next)+'。'}每 ${item.days} 天复查，重要变化随时更新。</p>
 ${open.length||closed.length?`<details><summary>${open.length?esc(open[0].due)+' · '+esc(open[0].title):'回访记录'} · 共 ${item.milestones.length} 项</summary>
 <p>以下是本站核查日期。到期后须有原文才能确认结果。</p>${closed.map(byDate).join('')}${open.map(byDate).join('')}</details>`:''}
 ${related.length?'<h2>对照阅读</h2>'+related.map(researchLink).join(''):''}
 <a class="text" href="#research">返回研究 ↑</a></section>`
}

// Specific promises have independent dates. A calendar reminder never confirms an outcome.
function caseSteps(key){
 return (D.tracks||[]).flatMap(t=>t.milestones).filter(m=>m.case===key).sort((a,b)=>a.due.localeCompare(b.due))
}
function milestonesForCase(x){
 const steps=caseSteps(x.key),open=steps.filter(m=>!m.result),next=open[0];
 if(!steps.length)return '';
 const caption=next?(next.due<=date?'到期待核':'下次核对')+' · '+next.due:'已回查 '+steps.length+' 次';
 return `<details class="promise"><summary>${caption}</summary>${steps.map(m=>`<p><strong>${esc(m.due)}</strong> ${esc(m.result||m.task)} ${m.result&&m.resultUrl?ext(m.resultUrl,m.resultBy||'核对原文'):''}</p>`).join('')}</details>`
}
function attentionRows(limit){
 const tasks=new Map();
 function add(due,title,href){
  if(!due||!title)return;
  const prev=tasks.get(href);
  if(!prev||prev.due>due)tasks.set(href,{due,title,href})
 }
 const isPicked=key=>Object.hasOwn(L.researchReads,key);
 const cases=new Set(lensItems().filter(x=>L.lenses.includes(x.key)||x.ids.some(isStar)||x.events.some(i=>E.some(e=>e.id===i&&L.questions.includes(track(e))))).map(x=>x.key));
 for(const key of cases){
  const item=lensByKey(key);
  if(item.status!=='已结束')add(item.due,item.title,caseHref(item))
 }
 for(const t of D.tracks||[]){
  const picked=isPicked(t.key);
  if(picked)add(t.due,t.label+' · 专题复核','#research/'+t.key);
  for(const m of t.milestones){
   if(m.result||!(picked||cases.has(m.case)))continue;
   const c=m.case&&lensByKey(m.case);
   add(m.due,m.title,c?caseHref(c):'#research/'+t.key)
  }
  for(const r of t.retail||[])if(isStar(r.id))add(r.due,brand(r.id)+' · 经营复核','#brand/'+r.id)
 }
 const due=[...tasks.values()].sort((a,b)=>a.due.localeCompare(b.due));
 if(!due.length)return '';
 const row=r=>`<a href="${esc(r.href)}"><time>${r.due<=date?'待核 · ':''}${esc(r.due)}</time><span>${esc(r.title)}</span></a>`;
 return `<section class="nextSteps">${limit>2?'<h2>核对日程</h2>':''}${due.slice(0,limit).map(row).join('')}${limit>2&&due.length>limit?'<details><summary>其余 '+(due.length-limit)+' 项</summary>'+due.slice(limit).map(row).join('')+'</details>':''}</section>`
}
function retailFact(r){
 const notes=r.notes,now=notes?.at(-1);
 if(!now)return '';
 const card=n=>`<div class="retailFact"><small>${esc(n.period)}　${ext(n.url,'核对原文')}</small><p>${esc(n.fact)}</p><p class="retailLimit">${esc(n.limit)}</p></div>`;
 const history=(notes.length>1?`<details><summary>上次怎么看</summary>${notes.slice(0,-1).reverse().map(card).join('')}</details>`:'');
 return card(now)+history
}
function retailMonitor(full=false){
 const rows=(D.tracks||[]).flatMap(t=>t.retail||[]);
 if(!rows.length)return '';
 const head=full?'':`<a class="retailPerm" href="#research/retail">打开完整对照 →</a>`;
 const line=r=>`<div><b>${linkB(r.id)}</b>${retailFact(r)}<p><b>下次看</b>　${esc(r.question)}</p><small>${esc(r.checked)} 已核 · ${r.due?esc(r.due)+(r.due<=date?' 待核':' 复核'):''}</small></div>`;
 const body=rows.map(line).join('');
 return full?`<section class="retailGuide">${body}</section>`:`<details class="retailGuide"><summary>海外零售跟踪 <span>${rows.length} 家</span></summary>${head}${body}</details>`
}
function retailIssue(b){
 const item=(D.tracks||[]).flatMap(t=>t.retail||[]).find(r=>r.id===b.id);
 return item?`<section class="retailIssue"><b>经营跟踪</b>${retailFact(item)}<p><b>下次看</b>　${esc(item.question)}</p><small>${item.due?esc(item.due)+(item.due<=date?' 待核':' 复核')+'　':''}<a href="#research/retail">看六家零售商 →</a></small></section>`:''
}
function weekReview(){
 const changed=readerNotes().filter(t=>days(t.checked)>=0&&days(t.checked)<7&&editionRevisions(t.checked,[t]).length);
 if(!changed.length)return '';
 return '<details class="retailGuide"><summary>近 7 天有 '+changed.length+' 项判断改变</summary>'+changed.map(t=>'<div>'+researchLink(t)+'<p>'+esc(t.delta||t.reason)+'</p></div>').join('')+'</details>'
}
function profitDirection(m,year){
 const f=D.fin[m.id],j=f?.ends?.findIndex(d=>d?.startsWith(String(year)+'-'));
 if(!(j>0)||!f.native?.net)return '';
 const [prev,now]=f.native.net.slice(j-1,j+1);
 if(!num(prev)||!num(now)||now>=0)return '';
 return prev>=0?'转亏':now>prev?'减亏':now<prev?'亏损扩大':'持平'
}
function lossBreakdown(members,last){
 const losses=members.filter(m=>m.stock<0&&m.loss);
 const grouped=['减亏','亏损扩大','转亏','持平'].map(label=>({label,firms:losses.filter(m=>profitDirection(m,last)===label)})).filter(g=>g.firms.length);
 if(!losses.length||grouped.reduce((sum,g)=>sum+g.firms.length,0)!==losses.length)return '';
 return `<div class="cohortNote"><b>${last} 年降库存又亏损的 ${losses.length} 家</b><div>${grouped.map(g=>`<span>${g.firms.length} 家${g.label}</span>`).join('')}</div><small>按原币净利润与上年比较。下方可逐家核对。</small></div>`
}
function contributionReadout(item){
 const items=item.rows?.filter(r=>num(r.contribution))||[];
 if(!items.length)return '';
 const above=items.filter(r=>r.contribution>100).map(x=>esc(x.label));
 const lead=above.length?above.join('、')+' 的批发增量抵消了其他渠道的下滑，还带动总销售额增长。':'对照批发与公司整体增长。';
 return `<div class="cohortNote"><b>${lead}</b><details><summary>批发贡献了多少销售增量？</summary>${items.map(r=>`<div class="trackPair"><span>${esc(r.label)}</span><strong>${r.contribution}%</strong></div>`).join('')}<p>批发销售增量 ÷ 公司销售净增量，只算整体增加且口径可比的期间。超过 100% 表示其他渠道合计减少。批发出货量不能代替门店实际售出量。</p></details></div>`
}



;

/* ===== context.js ===== */
'use strict';
// No inference from a matching company name, financial filing or store.
// Only confirmed ownership can lead to another brand. Rights always keep their territory.
let relationshipCache;
function relationsIndex(){
 if(relationshipCache)return relationshipCache;
 const nodes=new Map((D.lineage?.nodes||[]).map(n=>[n.id,n])),by=new Map(),owned=new Map(),owners=new Map();
 function push(m,k,v){if(!m.has(k))m.set(k,[]);m.get(k).push(v)}
 for(const r of D.lineage?.edges||[]){
   push(by,r.from,r);push(by,r.to,r);
   if(r.state==='现行'&&['旗下品牌','控股'].includes(r.kind)){
     push(owned,r.from,r.to);push(owners,r.to,r.from)
   }
 }
 const name=id=>byId[id]?.name||nodes.get(id)?.name||id;
 function walk(index,key){
   const found=new Set([key]),q=[key];
   for(const n of q)for(const id of index.get(n)||[])if(!found.has(id)){found.add(id);q.push(id)}
   return q.slice(1)
 }
 return relationshipCache={nodes,by,owned,owners,name,up:i=>walk(owners,i),down:i=>walk(owned,i)}
}
function kinKeys(id){
 const g=relationsIndex();
 return all([...(g.by.get(id)||[]).map(e=>e.from===id?e.to:e.from),...g.up(id),...g.down(id)])
}
function kinTerms(id){
 const g=relationsIndex();
 return kinKeys(id).flatMap(i=>[g.name(i),g.nodes.get(i)?.alias,byId[i]?.alias]).filter(Boolean)
}
function kinLabel(i){
 const g=relationsIndex();
 return byId[i]?linkB(i):btn(esc(g.name(i)),'entity',i,'text')
}
function relationLines(edges){
 return edges.map(e=>`<section class="od-line">
 <div><b>${esc(e.market)} · ${esc(e.kind)}</b><small>${esc(e.state)} · ${esc(e.checked)} 核对</small></div>
 <div class="od-pair">${kinLabel(e.from)} <span>→</span> ${kinLabel(e.to)}</div>
 <p>${esc(all([e.scope,e.note].filter(Boolean)).join('。').replaceAll('。。','。'))}</p>
 <div>${e.start||e.end?'<small>记录期间　'+esc(e.start||'起始待核')+' 至 '+esc(e.end||'末期待核')+'</small>':''}${ext(e.url,'核对原文')}</div></section>`).join('')
}
function entityPanel(id){
 const g=relationsIndex(),rows=g.by.get(id)||[];
 if(!rows.length)return;
 dialog(g.name(id),'<p class="hint">仅列有来源的关系。各市场的代理、商标和股权分别核对。</p>'+relationLines(rows))
}
function profileContext(b){
 const g=relationsIndex(),id=b.id,rows=g.by.get(id)||[],parents=g.up(id),top=parents.at(-1),children=g.down(id).filter(i=>byId[i]);
 const siblings=top?g.down(top).filter(i=>i!==id&&isProductBrand(byId[i])&&!parents.includes(i)):[];
 const summary=parents.length?'所属企业　'+parents.map(kinLabel).join('　·　'):children.length?'旗下与控股　'+children.slice(0,3).map(kinLabel).join('、')+(children.length>3?' 等':''):'';
 const sib=siblings.length?'同集团　'+siblings.slice(0,3).map(kinLabel).join('、')+(siblings.length>3?' 等':''):'';
 const more=all(parents.flatMap(i=>g.by.get(i)||[]).filter(e=>parents.includes(e.from)&&(parents.includes(e.to)||siblings.includes(e.to))&&!rows.includes(e)));
 
 const rowlist=rows.concat(more).sort((a,b)=>Number(a.state!=='现行')-Number(b.state!=='现行'));
 const light=summary||'查看关联企业与经营关系';
 return (!rows.length?'':`<section class="od-family"><div class="od-fact">${light}${sib?'<span>'+sib+'</span>':''}</div>
 <details><summary>关系与依据 <span>${rowlist.length}</span></summary><div class="od-lines">${relationLines(rowlist)}</div></details></section>`)
 +groupContext(id)
}
function groupContext(id){
 const related=E.filter(e=>e.impactIds?.includes(id)&&!e.ids.includes(id));
 return (!related.length?'':`<details class="od-related"><summary>集团与分部动态　${related.length} <span>单独列示</span></summary>${related.map(e=>`<div class="od-cross"><small>${esc(e.date)} · ${esc(e.reach)}</small>${btn(esc(e.title),'event',e.id,'text')}</div>`).join('')}</details>`)
}
function eventMatch(e){
 if(e.ids.some(isStar)||L.questions.includes(track(e)))return true;
 // Subscriptions do not flow between siblings. Only explicitly reviewed impacts travel.
 return (e.impactIds||[]).some(isStar)||selectedLenses().some(x=>x.events.includes(e.id))
}
function originLine(e){
 if(!e.impactIds?.length)return '';
 const linked=e.impactIds.filter(i=>byId[i]);
 const hint=e.reach==='控制权'?'提议涉及母公司，尚不能据此认定品牌转手。':e.reach==='分部'?'分部口径，未单列品牌数字。':'集团披露日程，品牌业绩需另核。';
 return `<div class="od-origin">${esc(hint)} <span>涉及　${linked.map(i=>linkB(i)).join('、')}</span></div>`
}
function observationsFor(id){
 return (D.observations||[]).filter(x=>x.brand===id).map(x=>{
  const ev=E.find(e=>e.id===x.reference);
  return `<section class="od-origin"><b>业内人士透露 · ${esc(x.market)} · ${esc(x.period)}</b><p>${esc(x.scope)} · ${esc(x.metric)}　${esc(x.text)}</p>
   ${ev?`<p>公开资料　${esc(ev.summary)} ${ext(ev.links[0],'原文')}</p><p>差异　${esc(x.difference)}</p>`:''}<small>${esc(x.checked)} 核对 · 未计入正式报表</small></section>`
 }).join('')
}
function channelGap(rows,f){
 if(f.op!=='unknown')return '';
 const count=rows.filter(r=>r.channel==='已有渠道线索').length;
 return `<div class="od-gap"><strong>${esc(f.market||'中国')} · ${count} 家已有线索，${rows.length-count} 家暂无记录</strong><p>有门店记录，先查进货渠道。没有记录，先查品牌官网和当地公司。两种情况都不能认定代理权开放。</p></div>`
}
const lensItems=()=>D.lens?.items||[],lensByKey=k=>lensItems().find(x=>x.key===k),
 caseHref=x=>'#research/case/'+encodeURIComponent(x.key),
 versionsKey=x=>[x.checked,x.status,x.delta,x.due].join('|'),
 selectedLenses=()=>lensItems().filter(x=>(L.lenses||[]).includes(x.key));
function lensByEvent(e){return lensItems().filter(x=>x.events.includes(e.id))}
function followLens(x){
 const on=(L.lenses||[]).includes(x.key);
 return `<button class="od-track" data-act="followLens" data-v="${esc(x.key)}" aria-pressed="${on}">${icon("bell",15)}${on?'已跟踪':'跟踪进展'}</button>`
}
function lensRefs(x){
 return x.sources.map(s=>ext(s.url,s.label)).join(' ')
}
function checkpointText(x){
 if(!x.due||x.status==='已结束')return x.status;
 const time=x.due.slice(0,4)===date.slice(0,4)?short(x.due):dated(x.due);
 return x.due<date?'已到核查日 · 结果待核':x.due===date?'今天核对':time+'核对'
}
function lensLink(x,style=''){
 return `<a href="${caseHref(x)}" class="od-case-link ${style}"><span><small>${esc(x.kind)}　·　${esc(x.markets.join(' / '))}${x.due?'　·　'+esc(checkpointText(x)):''}</small>
 <b>${esc(x.title)}</b></span><span aria-hidden="true">→</span></a>`
}
function lensSummary(x,related=[]){
 const links=related.map(e=>`<a class="signalSource" data-act="event" data-v="${e.id}" href="#story/${e.id}">${esc(e.region)} · ${esc(e.actionStage||e.kind)}　${esc(excerpt(e)[0])} →</a>`).join('');
 return `<details class="od-idea" data-decision="${esc(x.decision)}"><summary><span class="od-caption"><b>${esc(x.decision)}</b>${esc(x.kind)} · ${esc(x.markets.join(' / '))}</span><strong>${esc(x.title)}</strong><span class="od-nudge">⌄</span></summary>
 <div class="od-short">${links}<p>${esc(x.fact)}</p><p><b>下一步　</b>${esc(x.next)}</p>
 <div class="od-sourceline">${ext(x.sources[0].url,'查看原文')}<a class="text" href="${caseHref(x)}">验证办法 →</a>${followLens(x)}</div></div></details>`
}
function lensTeasers(list,title='值得查的事'){
 if(!list.length)return '';
 return `<section class="od-casegroup"><h2>${esc(title)}</h2>${list.map(x=>lensLink(x)).join('')}</section>`
}
function researchCases(t){
 return lensTeasers(lensItems().filter(x=>x.research.includes(t.key)),'继续验证')
}
function followedChecks(full=false){
 const sel=selectedLenses(),follow=x=>sel.includes(x)||x.ids.some(isStar)||x.events.some(i=>E.some(e=>e.id===i&&L.questions.includes(track(e))));
 const allRows=lensItems().filter(x=>x.due&&days(x.due)>=-7&&!['已结束'].includes(x.status)).sort((a,b)=>a.due.localeCompare(b.due));
 const changed=sel.filter(x=>L.lensRead?.[x.key]&&L.lensRead[x.key]!==versionsKey(x));
 if(full){
  const sub=lensItems().filter(follow).sort((a,b)=>Number(changed.includes(b))-Number(changed.includes(a))||(a.due||'9999').localeCompare(b.due||'9999'));
  if(!sub.length)return '';
  return `<div class="od-checks"><h2>跟踪中的判断 <small>${sub.length}</small></h2>${sub.map(x=>`<div class="od-check"><a href="${caseHref(x)}"><small>${changed.includes(x)?'有更新 · ':''}${esc(checkpointText(x))}${!sel.includes(x)?' · 关注关联':''}</small><b>${esc(x.title)}</b></a>${followLens(x)}</div>`).join('')}</div>`
 }
 const picked=new Set(issueItems().filter(p=>p.event).map(p=>p.event.id));
 const shortlist=all([...changed,...allRows.filter(x=>!x.events.some(id=>picked.has(id)))]);
 const newNotes=changedResearch();
 if(newNotes.length)return `<a href="#fav" class="od-notify">${newNotes.length} 条关注的研究已修订　查看变化 →</a>`;
 if(!shortlist.length)return '';
 return `<details class="od-calendar"><summary>${icon('bell',16)} <b>${changed.length?changed.length+' 条跟踪有更新':esc(checkpointText(shortlist[0]))}</b><span>${esc(shortlist[0].title)}</span><i>⌄</i></summary>
 ${shortlist.map(x=>`<div class="od-check"><a href="${caseHref(x)}"><small>${esc(checkpointText(x))}</small><b>${esc(x.dueText||x.next)}</b></a>${followLens(x)}</div>`).join('')}</details>`
}
function workbench(){
 return `<aside class="od-desk"><div><b>经营案例与机会</b><a href="#research/cases">查看全部 →</a></div>${lensItems().filter(x=>['trail-first','shanghai-climb'].includes(x.key)).map(x=>lensLink(x)).join('')}</aside>`
}

function casePage(x){
 if(!x)return none('未找到这条记录','请查看本期可用的案例。','<a href="#research/cases" class="text">全部案例 →</a>');
 if((L.lenses||[]).includes(x.key)){L.lensRead={...L.lensRead,[x.key]:versionsKey(x)};persist()}
 const slot=(a,v)=>v?`<div class="od-point"><h3>${esc(a)}</h3><p>${esc(v)}</p></div>`:'';
 const active=x.due||x.delta||x.prior?.length;
 return `<article class="deepRead od-view"><div class="deepBar"><a href="#research/cases">← 经营案例与机会</a>${followLens(x)}</div>
 <div class="byline">${esc(x.markets.join(' / '))}　·　${esc(x.kind)}　·　${esc(x.roles.join(' / '))}</div>
 <h1>${esc(x.title)}</h1>
 <div class="od-verdict"><b>${x.decision==='立即核对'?'安全提醒':'建议'}　${esc(x.decision)}</b><p>${esc(x.next)}</p></div>
 ${active?`<div class="od-update"><b>${esc(checkpointText(x))}</b> ${esc(x.delta||x.dueText||'')}${x.delta&&x.dueText?'<p>'+esc(x.dueText)+'</p>':''}</div>`:''}
 ${milestonesForCase(x)}${slot('已确认的事实',x.fact)}
 <div class="od-reason">事实依据 · ${esc(x.level)}　${esc(x.reason)}<div class="od-sourceline">${lensRefs(x)}</div></div>
 ${x.key==='trail-first'?'<p><a class="text" href="#industry/prices?market=中国&word=越野跑鞋">核对中国越野跑鞋标价和活动价 →</a></p>':''}
 ${slot('需要具备什么条件',x.condition)}${slot('要算哪些成本',x.cost)}${slot('怎么判断有效',x.metric)}${slot('什么情况要改判断',x.stop)}
 <div class="od-reason">${esc(x.checked)} 核查　·　试点方法为建议，未披露的经营结果仍待核实。</div>
 ${x.prior?.length?`<details class="od-older"><summary>历次核查</summary>${x.prior.map(v=>`<p>${esc(v.checked)} · ${esc(v.status)}　${esc(v.delta||v.fact||v.title)}</p>${v.sources?lensRefs(v):''}`).join('')}</details>`:''}
 <div class="od-nav">${x.ids.filter(i=>byId[i]).map(i=>linkB(i,'soft')).join('')}${x.research.map(k=>readerNotes().find(z=>z.key===k)).filter(Boolean).map(t=>`<a class="text" href="${perm(t)}">${esc(t.title)} →</a>`).join('')}</div>
 </article>`
}
function caseShelf(){
 const rows=lensItems(), params=new URLSearchParams((location.hash.split('?')[1]||'')),q=params.get('q')||'',f=params.get('role')||'',k=params.get('type')||'';
 const sel=(key,label,arr,active)=>`<select data-case-filter="${key}" aria-label="${label}">${['',...all(arr)].map(t=>`<option value="${esc(t)}" ${t===active?'selected':''}>${esc(t||label)}</option>`).join('')}</select>`;
 return `<div class="deepRead od-view"><div class="deepBar"><a href="#research">← 研究</a></div><h1>经营案例与机会</h1>
 <div class="od-query"><input data-case-filter="q" type="search" placeholder="搜问题、品牌或做法" aria-label="搜案例" value="${esc(q)}">${sel('role','全部岗位',rows.flatMap(x=>x.roles),f)}${sel('type','全部类型',rows.map(x=>x.kind),k)}</div>
 <div id="caseList">${caseRows(q,f,k)}</div></div>`
}
function caseRows(q,role,kind){
 const choices=lensItems().filter(x=>(!role||x.roles.includes(role))&&(!kind||kind===x.kind)&&norm([x.title,x.fact,x.next,x.condition,x.metric,x.cost,...x.markets,...x.ids.map(i=>brand(i)+' '+(byId[i]?.alias||''))].join(' ')).includes(norm(q)));
 return choices.map(x=>lensLink(x)).join('')||none('暂时没有匹配的案例','换个关键词或放宽筛选条件。')
}
function caseFilter(e){
 if(!e.target.dataset.caseFilter || location.hash.split('?')[0]!=='#research/cases' || !e.target.isConnected)return;
 const query=Object.fromEntries([...document.querySelectorAll('[data-case-filter]')].map(el=>[el.dataset.caseFilter,el.value]));
 $('caseList').innerHTML=caseRows(query.q,query.role,query.type);
 history.replaceState(history.state,'','#research/cases?'+new URLSearchParams(query))
}
document.addEventListener('input',caseFilter);
document.addEventListener('change',caseFilter);
function newsIntro(){
 if(area||newsState||kind||kw||dateMode!=='all'||newsMode!=='all'||!['7','since'].includes(range)){
   const title=[area,newsMode==='signals'?'经营变化':newsMode==='watched'?'我的关注':newsMode==='faces'?'关注外的活跃品牌':'动态',newsDates().find(t=>t[0]===range)?.[1]].filter(Boolean).join(' · ');
   return `<div class="od-scope"><h1>${esc(title)}</h1><a data-act="homeEdition" href="#news">回到今日</a></div>`
 }
 return todayPanel()+followedChecks()
}
function opportunityFeed(rows){
 const lookups=new Set(rows.map(e=>e.id)), allTopics=lensItems();
 const ideas=allTopics.filter(x=>x.events.some(i=>lookups.has(i)));
 const matching=rows.filter(e=>!ideas.some(x=>x.events.includes(e.id)));
 const topics=ideas.sort((a,b)=>Number(b.decision==='立即核对')-Number(a.decision==='立即核对')).map(x=>lensSummary(x,rows.filter(e=>x.events.includes(e.id)))).join('');
 const manual=allTopics.filter(x=>!x.events.length&&(!area||x.markets.some(m=>marketTest(m,area))));
 const open=manual.length&&!kw&&!kind&&!newsState?`<div class="od-topics"><small>专题 · 不限发布时间</small>${manual.map(x=>lensLink(x)).join('')}</div>`:'';
 return `<div class="od-deckhead"><b>${kind.startsWith('signal:')?esc(kind.slice(7))+' · ':''}${rows.length} 条动态</b><a href="#research/cases">全部经营案例 →</a></div>`+
 (topics?`<div class="signalCount">${rows.length-matching.length} 条收进 ${ideas.length} 个案例${matching.length?'，另有 '+matching.length+' 条独立动态':''}</div><section class="od-ideas">${topics}</section>`:'')+(matching.length?signalList(matching):'')+
 (!rows.length?none('这组条件下暂无经营变化','只统计已收录、已分类的动态。可以扩大日期范围。'):'')+open
}
function trackLensAction(v){
 const x=lensByKey(v);if(!x)return;
 L.lenses=toggle(L.lenses||[],v);L.lensRead={...L.lensRead,[v]:versionsKey(x)};persist();
 if(cur==='fav')render(true);
 else document.querySelectorAll('[data-act="followLens"]').forEach(el=>{if(el.dataset.v===v)el.outerHTML=followLens(x)});
 notice(L.lenses.includes(v)?'已加入关注，核查后可在关注页看结果':'已取消单独跟踪')
}

function researchButton(t){
 const on=Object.hasOwn(L.researchReads,t.key);
 return `<button class="od-track" data-act="watchResearch" data-v="${esc(t.key)}" aria-pressed="${on}">${icon('book',15,on)}${on?'已关注':'关注研究'}</button>`
}
function changedResearch(){
 return readerNotes().filter(t=>Object.hasOwn(L.researchReads,t.key)&&L.researchReads[t.key]!==researchStamp(t));
}
function researchUpdates(){
 const items=readerNotes().filter(x=>Object.hasOwn(L.researchReads,x.key)),changed=changedResearch();
 if(!items.length)return '';
 return `<section class="od-checks"><h2>关注的研究 <small>${items.length} 篇</small></h2>${all([...changed,...items]).map(x=>`<div class="od-check"><a href="${perm(x)}"><small>${changed.includes(x)?'新进展 · ':''}${esc(x.checked)} · ${esc(opSchedule(x)||x.change)}</small><b>${esc(x.title)}</b>${changed.includes(x)?'<p>'+esc(x.delta||x.reason)+'</p>':''}</a>${researchButton(x)}</div>`).join('')}</section>`
}
function watchResearch(k){
 const t=readerNotes().find(x=>x.key===k);if(!t)return;
 if(Object.hasOwn(L.researchReads,k))delete L.researchReads[k];else L.researchReads[k]=researchStamp(t);
 persist();render(true);notice(Object.hasOwn(L.researchReads,k)?'已关注这篇研究，修订后可在这里查看':'已取消关注研究')
}



;

/* ===== goout.js ===== */
'use strict';
// Product data has one record for all participants. Views share the same observations.
let gooutIndex;
let gooutFilters = {};
let gooutLimit = 16;
const gooutKinds = ['联名', '渠道别注', 'IP 合作', '常规'];
const magazinePartyName = party => party.id ? brand(party.id) : party.label;
const magazineGroupKey = item => item.parties.map(p=>p.id||p.label).sort().join('\x1f');

function magazineData() {
 return D.goout || {};
}
function magazineIndex() {
 if (gooutIndex) return gooutIndex;
 const bundle = magazineData();
 const items = bundle.items || [];
 const byBrand = new Map();
 for (const item of items) {
  for (const party of item.parties) {
   if (!party.id) continue;
   if (!byBrand.has(party.id)) byBrand.set(party.id, []);
   byBrand.get(party.id).push(item);
  }
 }
 const issues = new Map((bundle.issues || []).map(issue => [issue.id, issue]));
 const latest = item => item.refs.reduce((a,b) => a.issue > b.issue ? a : b);
 for (const row of byBrand.values()) row.sort((a,b) => latest(b).issue.localeCompare(latest(a).issue));
 const byId = new Map(items.map(item => [item.id,item]));
 const partnerships = new Map((bundle.partnerships || []).map(row=>[magazineGroupKey(byId.get(row.items[0])),row]));
 const comparisons = new Map();
 for (const pair of bundle.comparisons || []) {
  for (const id of [pair.special,pair.standard]) {
   if (!comparisons.has(id)) comparisons.set(id,[]);
   comparisons.get(id).push(pair);
  }
 }
 gooutIndex = {items, byBrand, issues, latest, byId, partnerships, comparisons};
 return gooutIndex;
}
function magazineItems(id) {
 return magazineIndex().byBrand.get(id) || [];
}
function magazineEditorial(id) {
 return (magazineData().editorial || []).filter(row => row.brand === id)
  .sort((a,b) => b.ref.issue.localeCompare(a.ref.issue));
}
function magazineEnabled() {
 return D.magazineCount!=null ? D.magazineCount>0 : magazineIndex().items.length>0;
}
function magazineURL(args = {}) {
 const values = new URLSearchParams();
 for (const [key,value] of Object.entries(args)) {
  if (value !== '' && value != null) values.set(key, String(value));
 }
 return '#industry/goout' + (values.size ? '?' + values.toString() : '');
}
function magazineBrandURL(id, args = {}) {
 return magazineURL({brand:id, ...args});
}
function showMagazineBrand(id) {
 return Boolean(magazineItems(id).length || magazineEditorial(id).length);
}
function magazineMonth(ref) {
 return (magazineIndex().issues.get(ref.issue)?.month || '').replace('-', ' 年 ') + ' 月号';
}
function magazinePeriod(ref) {
 return magazineMonth(ref).replace(/ 年 0/, ' 年 ');
}
function magazineRefText(ref) {
 return '《GO OUT》' + magazinePeriod(ref) + (ref.print ? ' · 第 ' + ref.print + ' 页' : ' · PDF 第 ' + ref.pdf + ' 页');
}
function magazineRef(ref) {
 const issue = magazineIndex().issues.get(ref.issue);
 const links = [ref.url ? ext(ref.url, '补充出处') : '', issue?.url ? ext(issue.url, '出版方刊期页') : ''].filter(Boolean);
 return '<div class="mag-source"><strong>' + esc(magazineRefText(ref)) + '</strong><span>' +
  esc([issue?.vol ? 'Vol.' + issue.vol : '', ref.print ? 'PDF 第 ' + ref.pdf + ' 页' : '', ref.spot].filter(Boolean).join(' · ')) +
  '</span>' + (links.length ? '<div class="mag-links">' + links.join('') + '</div>' : '') + '</div>';
}
function magazinePrice(jpy) {
 const rate = D.financeFx?.rates?.JPY;
 const jpn = jpy.toLocaleString('zh-CN') + ' 日元';
 return '<b>' + esc(jpn) + '</b>' + (rate ? '<span>约 ¥' + Math.round(jpy*rate).toLocaleString('zh-CN') + '</span>' : '');
}
function magazinePriceNote() {
 const fx = D.financeFx;
 return '<details class="mag-method"><summary>价格与来源说明</summary><p>价格取《GO OUT》当期日本刊载值，税别以原刊为准。样本来自杂志选品。功能描述出自刊文。</p>' +
  (fx?.rates?.JPY ? '<p>人民币仅作换算。1 日元约合 ' + fx.rates.JPY.toFixed(6) +
   ' 元，采用 ' + esc(fx.date) + ' 报价。' + ext(fx.source,'欧洲央行') + '</p>' : '') + '</details>';
}
function magazineParties(item) {
 return item.parties.map(p => p.id ? linkB(p.id,'text') : '<span>' + esc(p.label) + '</span>').join('<span class="mag-mult"> × </span>');
}
function magazineTag(item) {
 return item.kind === '常规' ? item.cat : item.kind + ' · ' + item.cat;
}
function magazineMini(item, args = {}) {
 const ref = (args.issue && item.refs.find(r=>r.issue===args.issue && (!args.page || r.pdf===Number(args.page)))) || magazineIndex().latest(item);
 const names = item.parties.map(p=>p.id?brand(p.id):p.label).join(' × ');
 return '<a class="mag-mini" href="' + magazineURL({...args,item:item.id}) + '">' +
  '<div><small>' + esc(magazinePeriod(ref) + ' · ' + magazineTag(item)) + '</small><strong>' + esc(item.name) +
  '</strong><small class="mag-mini-brand">' + esc(names) + '</small></div><div class="mag-value">' + magazinePrice(ref.jpy) + '</div></a>';
}
function magazineProfile(b, overview) {
 if (!showMagazineBrand(b.id)) return '';
 const rows = magazineItems(b.id);
 const quotes = magazineEditorial(b.id);
 const brandQuote = quotes.find(q => q.scope === '品牌') || (overview ? null : quotes[0]);
 const selected = [];
 if (rows.length) {
  const priorities = [rows.find(x => x.kind === '常规'), rows.find(x => x.kind !== '常规'), ...rows];
  const limit = overview ? 1 : 3;
  for (const item of priorities) {
   if (item && !selected.includes(item)) selected.push(item);
   if (selected.length >= limit) break;
  }
 }
 const heading = overview ? '日本媒体怎么看' : '日本杂志选品';
 const quotesView = q => '<details class="mag-quote"><summary><span>' + esc(q.zh) + '</span><small>' +
  esc(q.credit + ' · ' + magazinePeriod(q.ref)) + '</small></summary>' +
  (q.ja ? '<p lang="ja">' + esc(q.ja) + '</p>' : '') + magazineRef(q.ref) + '</details>';
 const visible = brandQuote ? quotesView(brandQuote) :
  overview && selected.length ? '<p class="mag-overview-note">可查日本刊载款式、合作方和当期标价。</p>' : '';
 const archive = rows.some(item=>item.kind!=='常规') ? '<a class="mag-more mag-archive-link" href="' +
  magazineBrandURL(b.id,{mode:'partners'}) + '">查合作历程 →</a>' : '';
 const prices = rows.some(item=>item.kind==='常规') && !overview ? '<a class="mag-more" href="' +
  magazineBrandURL(b.id,{mode:'prices'}) + '">看常规刊价 →</a>' : '';
 return '<section class="mag-profile"><div class="mag-headline"><h2>' + (overview && !brandQuote ? '《GO OUT》刊载' : heading) +
  '</h2>' + (rows.length ? '<a href="' + magazineBrandURL(b.id) + '">查看 ' + rows.length + ' 款 →</a>' : '') +
  '</div>' + visible + (archive||prices?'<div class="mag-profile-links">'+archive+prices+'</div>':'') +
  (overview && brandQuote ? '' : selected.map(x => magazineMini(x,{brand:b.id})).join('')) +
  (!overview ? magazinePriceNote()+opDiscovery(b.id) : '') + '</section>';
}
function magazineMatches(item, f) {
 const partners = item.parties.filter(p => p.id);
 if (f.brand && !partners.some(p => p.id === f.brand)) return false;
 if (f.partner && !partners.some(p => p.id === f.partner)) return false;
 if (f.brand && f.brand === f.partner) return false;
 if (f.partner && item.kind === '常规') return false;
 if (f.kind && (f.kind === '合作' ? item.kind === '常规' : item.kind !== f.kind)) return false;
 if (f.cat && item.cat !== f.cat) return false;
 if (!magazineRefs(item,f).length) return false;
 const needle = norm(f.q || '');
 if (!needle) return true;
 return norm([item.name,item.note,item.line,item.cat,item.kind, ...item.parties.map(p => p.id ? brand(p.id) + ' ' + byId[p.id]?.alias : p.label)].join(' ')).includes(needle);
}
function magazineRefs(item, f) {
 return item.refs.filter(r => (!f.year || r.issue.slice(3,7) === f.year) &&
  (!f.issue || r.issue === f.issue) && (!f.page || String(r.pdf) === f.page) &&
  (!f.min || r.jpy >= Number(f.min)) && (!f.max || r.jpy <= Number(f.max)));
}
function magazineRows(f) {
 return magazineIndex().items.filter(item => magazineMatches(item, f || {}));
}
const magazineFilterKeys = ['brand','partner','cat','kind','year','min','max','q','issue','page','sort','item','study','mode'];
function readMagazineRoute(part, params) {
 gooutFilters = {};
 gooutLimit = 16;
 if (part !== 'goout') return;
 for (const key of magazineFilterKeys) {
  const value = params.get(key) || '';
  if (key==='min'||key==='max'||key==='page') {
   if (/^[0-9]{1,8}$/.test(value) && Number(value)>0) gooutFilters[key]=value;
  } else if (value) gooutFilters[key]=value.slice(0,120);
 }
}
function magazineOptions(key,label,values,active) {
 return '<select data-goout="' + key + '" aria-label="' + label + '">' +
  [['',label],...values].map(([v,t]) => '<option value="' + esc(v) + '"' + (v===active?' selected':'') + '>' + esc(t) + '</option>').join('') + '</select>';
}
function magazineFields(f) {
 const {items,byBrand,issues}=magazineIndex();
 const pairs = [...byBrand.keys()].sort((a,b) => brand(a).localeCompare(brand(b))).map(id => [id,brand(id)]);
 const suppliers = new Set(items.filter(x => x.kind !== '常规')
  .flatMap(x => x.parties.map(p => p.id).filter(Boolean)));
 const strings = arr => all(arr).sort().map(x => [x,x]);
 const active = Object.keys(f).filter(k => ['cat','kind','partner','year','min','max','sort'].includes(k)).length;
 const timeline = f.mode==='partners';
 const specialView = timeline || f.mode==='prices';
 return '<div class="mag-form"><div class="mag-top-inputs"><input data-goout="q" class="in" type="search" value="' +
  esc(f.q||'') + '" placeholder="'+(timeline?'搜合作方、款式或改动':'搜款式、品牌或合作方')+'" aria-label="搜索刊载商品">' + magazineOptions('brand','全部品牌',pairs,f.brand) + '</div>' +
  '<details class="mag-filter"><summary>筛选<span id="magActive">' + (active?' · '+active+' 项':'') + '</span></summary><div class="mag-fields">' +
  magazineOptions('cat','全部细品类',strings(items.map(x => x.cat)),f.cat) +
  (f.mode==='prices'?'':magazineOptions('partner','选择合作方',pairs.filter(([id]) => suppliers.has(id)),f.partner)) +
  (specialView?'':magazineOptions('kind','所有款式',[['合作','联名与别注'],...gooutKinds.map(k=>[k,k])],f.kind)) +
  magazineOptions('year','所有刊年',strings([...issues.values()].map(r=>r.month.slice(0,4))).reverse(),f.year) +
  (specialView?'':magazineOptions('sort','最近刊期',[['low','刊载价从低到高'],['high','刊载价从高到低']],f.sort)) +
  '<div class="mag-range"><span>日元价格</span><input data-goout="min" class="in" type="number" inputmode="numeric" min="1" max="999999" value="' +
  esc(f.min||'') + '" placeholder="最低价" aria-label="最低刊载价（日元）"><input data-goout="max" class="in" type="number" inputmode="numeric" min="1" max="999999" value="' +
  esc(f.max||'') + '" placeholder="最高价" aria-label="最高刊载价（日元）"></div></div></details></div>';
}
function magazinePriceBand(entries,f) {
 if (!(f.brand && f.cat && (f.year || f.issue) && f.kind==='常规') || entries.length<10) return '';
 const issues = new Set(entries.flatMap(r=>magazineRefs(r.item,f).map(x=>x.issue)));
 if (issues.size<3) return '';
 const prices = entries.map(r=>r.ref.jpy).sort((a,b)=>a-b);
 const quantile = v => {
  const i=(prices.length-1)*v, a=Math.floor(i);
  return Math.round(prices[a]+(i-a)*((prices[a+1]||prices[a])-prices[a]));
 };
 return '<p class="mag-band"><strong>' + esc(brand(f.brand)+' · '+f.cat) + '</strong>　' + prices.length + ' 款常规商品。刊价中位数 ' +
  quantile(.5).toLocaleString('zh-CN') + ' 日元，中间一半 ' + quantile(.25).toLocaleString('zh-CN') + '–' +
  quantile(.75).toLocaleString('zh-CN') + ' 日元。</p>';
}
function magazinePriceComparison(pair, f) {
 const special = magazineIndex().byId.get(pair.special);
 const standard = magazineIndex().byId.get(pair.standard);
 const getRef = item => item.refs.find(r=>r.issue===pair.issue);
 const delta = getRef(special).jpy-getRef(standard).jpy;
 const pct = (Math.abs(delta)/getRef(standard).jpy*100).toFixed(1);
 const label = delta ? (delta>0?'贵 ':'便宜 ') + Math.abs(delta).toLocaleString('zh-CN') + ' 日元 · ' + pct + '%' : '两款同价';
 const prices = [[special,special.kind+'款'],[standard,'常规款']].map(([item,kind]) => {
  const ref = getRef(item);
  return '<div class="mag-compare-side"><small>' + esc(kind) + '</small><a href="' +
   magazineURL({brand:f.brand,mode:f.mode,issue:pair.issue,item:item.id}) + '">' + esc(item.name) + '</a>' +
   '<div class="mag-value">' + magazinePrice(ref.jpy) + '</div><small>' + esc(magazineRefText(ref)) + '</small></div>';
 });
 return '<div class="mag-pair"><div class="mag-pair-top"><span>' + esc(pair.scope) + '参照</span><strong>' +
  esc(label) + '</strong></div><div class="mag-compare-sides">' + prices.join('') + '</div><p>' + esc(pair.note) + '</p></div>';
}
function magazinePartnerGroups(f) {
 const {byId,partnerships,comparisons,latest} = magazineIndex();
 const grouped = new Map();
 const selected = magazineRows({...f,kind:'合作'});
 for (const item of selected) {
  const key = magazineGroupKey(item);
  if (!grouped.has(key)) grouped.set(key,[]);
  grouped.get(key).push(item);
 }
 const archive = [...grouped].map(([key,items]) => {
  items.sort((a,b)=>latest(b).issue.localeCompare(latest(a).issue)||a.name.localeCompare(b.name));
  const periods = all(items.flatMap(item=>magazineRefs(item,f).map(ref=>ref.issue))).sort();
  return {items,periods,verified:partnerships.get(key)};
 });
 archive.sort((a,b)=>Number(Boolean(b.verified))-Number(Boolean(a.verified)) ||
  b.periods.length-a.periods.length || b.periods.at(-1).localeCompare(a.periods.at(-1)));
 if (!archive.length) return '<p class="empty panel" role="status">当前条件下暂无已核对的合作款。</p>';
 const section = archive.slice(0,gooutLimit).map(({items,periods,verified})=>{
  const partners = items[0].parties.filter(p=>p.id!==f.brand || !f.brand);
  const title = partners.map(magazinePartyName).join(' × ');
  const dates = periods.length>1 ? periods[0].slice(3).replace('-','.') + '–' + periods.at(-1).slice(3).replace('-','.') : magazinePeriod({issue:periods[0]});
  const proof = verified ? '<div class="mag-continuity"><p>' + esc(verified.summary) + '</p><div class="mag-links">' +
   (verified.sources||[]).map(s=>ext(s.url,s.text)).join('') +
   verified.items.slice(0,3).map(id=>'<a href="'+magazineURL({brand:f.brand,mode:'partners',item:id})+'">'+
    esc(magazinePeriod(latest(byId.get(id))))+'刊例</a>').join('') + '</div></div>' : '';
  const records = items.map(item=>{
   const refs = magazineRefs(item,f).slice().sort((a,b)=>b.issue.localeCompare(a.issue));
   const r = refs[0];
   return '<div class="mag-history-item">' + magazineMini(item,{...f,issue:r.issue}) +
    '<p>' + esc(item.note) + '</p><div class="mag-links">' +
    (refs.length>1?'<small>'+refs.length+' 处刊载</small>':'') +
    (comparisons.has(item.id) ? '<a href="'+magazineURL({...f,item:item.id})+'">查常规款价差 →</a>' : '') +
    '</div></div>';
  }).join('');
  const partnerLinks = partners.filter(p=>p.id).map(p=>linkB(p.id,'text')).join('');
  return '<details class="mag-partner"><summary><strong>' + esc(title) + '</strong><span>' + esc(dates) +
   ' · '+items.length+' 款' + (verified?.label?' · '+esc(verified.label):'') + '</span></summary><div class="mag-partner-body">' +
   proof + (partnerLinks?'<div class="mag-links mag-partner-links">'+partnerLinks+'</div>':'') + records + '</div></details>';
 });
 return '<p class="mag-results-label" role="status">' + archive.length + ' 组合作 · ' + selected.length + ' 款</p>' + section.join('') +
  (archive.length>gooutLimit?'<button type="button" class="soft mag-load" data-mag-more>再显示 '+Math.min(16,archive.length-gooutLimit)+' 组</button>':'');
}
function magazinePrices(f) {
 const filters = {...f,kind:'常规',partner:''};
 const selected = magazineRows(filters);
 const buckets = new Map();
 for (const item of selected) {
  if (!buckets.has(item.cat)) buckets.set(item.cat,[]);
  buckets.get(item.cat).push(item);
 }
 if (!selected.length) return '<p class="empty panel" role="status">当前条件下暂无已核对的常规款。</p>';
 const groups = [...buckets].map(([cat,items]) => {
  const refs = items.map(item=>magazineRefs(item,filters).reduce((a,b)=>a.issue>b.issue?a:b));
  const prices = refs.map(ref=>ref.jpy).sort((a,b)=>a-b);
  const issues = new Set(items.flatMap(item=>magazineRefs(item,filters).map(ref=>ref.issue)));
  const quantile = p => {
   const i = (prices.length-1)*p, a = Math.floor(i);
   return Math.round(prices[a] + (i-a)*((prices[a+1]??prices[a])-prices[a]));
  };
  return {cat,items,issues:issues.size,mid:quantile(.5),low:quantile(.25),high:quantile(.75)};
 }).sort((a,b)=>b.items.length-a.items.length || a.cat.localeCompare(b.cat));
 const ranges = groups.filter(g=>g.items.length>=10 && g.issues>=3 && (f.brand || f.cat));
 const maximum = Math.max(1,...ranges.map(g=>g.high));
 const label = '<p class="mag-results-label" role="status">'+selected.length+' 款常规商品 · '+groups.length+' 类 · '+esc(f.year||'全部刊年')+'</p>';
 return label + (ranges.length?'':'<p class="mag-results-label">选品牌或细品类查价格带。适用样本至少 10 款、跨 3 期。</p>') +
  '<div class="mag-price-groups">'+groups.slice(0,gooutLimit).map(g=>{
   const name = esc(g.cat);
   const range = ranges.includes(g) ? '<div class="mag-range-plot" aria-hidden="true"><i style="left:'+g.low/maximum*100+
    '%;width:'+(g.high-g.low)/maximum*100+'%"></i><b style="left:'+g.mid/maximum*100+'%"></b></div><div class="mag-range-values">中间一半 '+
    g.low.toLocaleString('zh-CN')+'–'+g.high.toLocaleString('zh-CN')+' 日元 <strong>中位 '+g.mid.toLocaleString('zh-CN')+' 日元</strong></div>' : '';
   const href = magazineURL({brand:f.brand,cat:g.cat,kind:'常规',year:f.year});
   return '<article class="mag-entry mag-category-price"><h2><a href="'+href+'">'+name+'</a></h2><p class="mag-meta">'+
    g.items.length+' 款 · '+g.issues+' 期</p>'+range+'<a class="mag-evidence-link" href="'+href+'">查刊价和出处 →</a></article>';
  }).join('')+'</div>'+(groups.length>gooutLimit?'<button type="button" class="soft mag-load" data-mag-more>再显示 '+Math.min(16,groups.length-gooutLimit)+' 类</button>':'');
}
function magazineResults(f) {
 if (f.mode==='partners') return magazinePartnerGroups(f);
 if (f.mode==='prices') return magazinePrices(f);
 const selected = magazineRows(f).map(item => ({item,ref:magazineRefs(item,f).reduce((a,b)=>a.issue>b.issue?a:b)}));
 selected.sort((a,b) => (f.sort==='low'?a.ref.jpy-b.ref.jpy:f.sort==='high'?b.ref.jpy-a.ref.jpy:0) ||
  b.ref.issue.localeCompare(a.ref.issue) || a.ref.pdf-b.ref.pdf || a.item.name.localeCompare(b.item.name));
 const status = '<p class="mag-results-label" role="status">' + selected.length + ' 款已核对商品' +
  ((f.issue||f.page)?' · '+esc(magazinePeriod({issue:f.issue})) + (f.page?' · PDF 第 '+esc(f.page)+' 页':''):'') + '</p>';
 if (!selected.length) return status + '<div class="empty panel"><h3>这些条件下暂无刊载样本</h3><p>可调整品牌、刊期或价格范围。</p><a href="#industry/goout">清除条件 →</a></div>';
 return status + magazinePriceBand(selected,f) + '<div class="mag-grid">' +
  selected.slice(0,gooutLimit).map(({item,ref}) => '<article class="mag-entry"><p class="mag-meta">' +
  esc(magazinePeriod(ref) + ' · ' + magazineTag(item)) + '</p><h2><a href="' + magazineURL({...f,item:item.id}) +
  '">' + esc(item.name) + '</a></h2><p class="mag-parts">' + magazineParties(item) + '</p><div class="mag-value">' +
  magazinePrice(ref.jpy) + '</div><a class="mag-evidence-link" href="' + magazineURL({...f,item:item.id}) + '">' +
  esc(ref.print?'查第 '+ref.print+' 页':'查刊载出处') + ' →</a></article>').join('') + '</div>' +
  (selected.length>gooutLimit?'<button type="button" class="soft mag-load" data-mag-more>再显示 '+Math.min(16,selected.length-gooutLimit)+' 款</button>':'');
}
function magazineProduct(item,f) {
 const {items,comparisons}=magazineIndex();
 const args = {...f};
 delete args.item;
 const latest = magazineIndex().latest(item);
 const comp = items.filter(x => x.id!==item.id && x.cat===item.cat &&
   x.refs.some(r => r.issue===latest.issue && r.pdf===latest.pdf));
 const series = item.batch ? items.filter(x=>x.id!==item.id && x.batch===item.batch) : [];
 const partners = item.parties.filter(p=>p.id);
 const roles = item.kind === '常规' || item.parties.every(p=>p.role==='联名方') ? '' : '<p class="mag-roles">' + item.parties.map(p => esc((p.id?brand(p.id):p.label) +
  (p.role==='联名方'?'':' · '+p.role))).join('　/　') + '</p>';
 const pairs = comparisons.get(item.id) || [];
 if (args.mode==='partners') delete args.issue;
 return '<article class="deepRead mag-detail"><div class="deepBar"><a href="' + magazineURL(args) +
  '">' + (args.mode==='partners'?'← 返回合作历程':'← 返回选品') + '</a></div><div class="byline">' + esc(magazineTag(item)) + '</div><h1>' + esc(item.name) + '</h1>' +
  '<p class="mag-parts">' + magazineParties(item) + '</p>' + roles +
  (item.line ? '<p class="mag-line">' + esc(item.line) + '</p>' : '') +
  '<p class="mag-noted">' + esc(item.note) + '</p><div class="mag-records">' +
  item.refs.slice().sort((a,b)=>b.issue.localeCompare(a.issue)).map(ref => '<section><div class="mag-value">' +
  magazinePrice(ref.jpy) + '</div>' + magazineRef(ref) + '</section>').join('') + '</div>' +
  (item.kind!=='常规' ? '<div class="mag-related-links">' + partners.map(p=>'<a class="soft" href="' + magazineBrandURL(p.id,{mode:'partners'}) +
  '">查 ' + esc(brand(p.id)) + ' 的合作历程</a>').join('') + '</div>' : '') +
  (pairs.length ? '<section class="mag-compare mag-price-comparison" id="mag-price-comparison"><h2>同期常规款价差</h2>' +
   pairs.map(pair=>magazinePriceComparison(pair,f)).join('') + '<p class="mag-compare-note">差幅以常规款刊价为基数。材料、结构和渠道也会影响定价。</p></section>' : '') +
  (comp.length ? '<section class="mag-compare"><h2>同期同页的' + esc(item.cat) + '</h2>' +
  comp.map(x=>magazineMini(x,{issue:latest.issue,page:latest.pdf,cat:item.cat})).join('') +
  '<p><a href="' + magazineURL({issue:latest.issue,page:latest.pdf,cat:item.cat}) + '">查看这一页的同类款 →</a></p></section>' : '') +
  (series.length ? '<section class="mag-compare"><h2>同一合作系列</h2>' + series.map(x=>magazineMini(x)).join('') + '</section>' : '') +
  magazinePriceNote() + '</article>';
}
function magazineStudyPeriod(study) {
 const issues=all(study.sections.flatMap(s=>s.items).flatMap(id=>magazineIndex().byId.get(id).refs.map(ref=>ref.issue))).sort();
 const label=issue=>magazinePeriod({issue});
 return issues.length===1?label(issues[0]):label(issues[0])+' 至 '+label(issues.at(-1));
}
function magazineStudy(study) {
 return '<article class="deepRead mag-detail mag-study"><div class="deepBar"><a href="' + magazineURL({mode:'studies'}) + '">← 历史选品案例</a><a href="#industry/goout">查刊载商品</a></div>' +
  '<div class="byline">日本历史选品案例 · ' + esc(magazineStudyPeriod(study)) + '</div><h1>' + esc(study.title) +
  '</h1><p class="mag-study-intro">' + esc(study.intro) + '</p>' +
  study.sections.map(s => '<section><h2>' + esc(s.title) + '</h2><p>' + esc(s.text) + '</p>' +
   '<details class="mag-proof"><summary>查件号与出处 · ' + s.items.length + ' 款</summary>' +
   s.items.map(id=>magazineMini(magazineIndex().byId.get(id))).join('') +
   (s.sources?.length?'<div class="mag-links">' + s.sources.map(x=>ext(x.url,x.text)).join('') + '</div>':'') + '</details></section>').join('') +
  '<p class="mag-meta">资料最近核查于 ' + esc(study.checked) + '</p>' + magazinePriceNote() + '</article>';
}
function magazineResearchLinks() {
 if (!(magazineData().studies || []).length) return '';
 return '<section class="mag-study-links">' + magazineData().studies.map(t => '<a class="paperLink" href="' +
  magazineURL({study:t.id}) + '"><div><span>刊例 · ' + esc(magazineStudyPeriod(t)) + '</span><strong>' + esc(t.title) +
  '</strong></div><b>→</b></a>').join('') + '</section>';
}
function magazinePage() {
 const f=gooutFilters;
 const study = (magazineData().studies||[]).find(s=>s.id===f.study);
 if (study) return magazineStudy(study);
 if (f.item && magazineIndex().byId.has(f.item)) return magazineProduct(magazineIndex().byId.get(f.item),f);
 if (f.mode==='studies') return heading('日本杂志历史选品案例','用当期刊价和版面，回看商品定价、搭档合作和编辑写法。') + sectionTabs('goout') +
  '<p class="mag-backlink"><a href="#industry/goout">← 刊载商品</a></p>' + magazineResearchLinks();
 const partners=f.mode==='partners';
 const prices=f.mode==='prices';
 const tabs = [['','刊载商品'],['partners','合作历程'],['prices','常规款价格']].map(([mode,word])=>'<a href="' +
  magazineURL({brand:f.brand,mode}) + '"'+(mode===(f.mode||'')?' aria-current="page"':'')+'>'+word+'</a>').join('');
 const title = partners?'合作历程':prices?'常规款价格':'日本杂志选品';
 const intro=partners?'按合作方查款式改动、刊载时间和已核实的合作轮次。':
  prices?'按品牌、品类和刊年看日本刊价。价格带只统计已经核对的常规商品。':'按品牌、品类和合作方查《GO OUT》刊载款与原价。';
 return heading((partners||prices)&&f.brand?brand(f.brand)+' '+title:title,intro) + sectionTabs('goout') +
  '<div class="mag-view-tabs">'+tabs+'</div>' +
  '<a class="mag-evidence-link mag-history-link" href="'+magazineURL({mode:'studies'})+'">历史案例 →</a>' +
  (f.brand ? '<div class="mag-backlink">'+linkB(f.brand)+'</div>' : '') +
  magazineFields(f) +
  (partners?'<p class="mag-results-label">时间范围为已核对的刊期。合作季数以公告或刊文明确说明为准。</p>':
   prices?'<p class="mag-results-label">按款计数，同款取所选期间最后一次的刊价。价格带反映收录的样本。</p>':'') +
  '<div id="magResults">' + magazineResults(f) + '</div>' + magazinePriceNote();
}
function magazineFinderEnabled(f) {
 return magazineEnabled() && (f.collection==='goout' || f.magCat || f.magPartner || f.magYear || f.magMin || f.magMax);
}
function magazineFinderFilter(b,f) {
 if (!magazineFinderEnabled(f)) return true;
 return magazineItems(b.id).some(item => magazineMatches(item,{
  brand:b.id,cat:f.magCat,partner:f.magPartner,year:f.magYear,min:f.magMin,max:f.magMax
 })) || (f.collection==='goout' && ![f.magCat,f.magPartner,f.magYear,f.magMin,f.magMax].some(Boolean) && magazineEditorial(b.id).length>0);
}
function magazineLastIssue(id) {
 const row=magazineItems(id)[0];
 return row ? magazineIndex().latest(row).issue : '';
}
function magazineFinderPanel(f) {
 if (!magazineFinderEnabled(f)) return '';
 const {items,issues}=magazineIndex();
 const names=all(items.filter(x=>x.kind!=='常规').flatMap(x=>x.parties.map(p=>p.id).filter(Boolean)))
  .sort((a,b)=>brand(a).localeCompare(brand(b))).map(k=>[k,brand(k)]);
 const keys=(arr)=>all(arr).sort().map(k=>[k,k]);
 const open=!!(f.magCat||f.magPartner||f.magYear||f.magMin||f.magMax);
 return '<details class="mag-filter mag-finder"'+(open?' open':'')+'><summary>刊载筛选</summary><div class="mag-fields">' +
  opt('magCat','全部细品类',[['','全部细品类'],...keys(items.map(x=>x.cat))],f.magCat) +
  opt('magPartner','合作方',[['','选择合作方'],...names],f.magPartner) +
  opt('magYear','刊年',[['','所有刊年'],...keys([...issues.values()].map(i=>i.month.slice(0,4))).reverse()],f.magYear) +
  '<div class="mag-range"><span>日元价格</span><input data-k="magMin" type="number" class="in" inputmode="numeric" min="1" value="' +
   esc(f.magMin) + '" aria-label="最低刊载价（日元）" placeholder="最低价">' +
   '<input data-k="magMax" type="number" class="in" inputmode="numeric" min="1" value="'+esc(f.magMax)+'" aria-label="最高刊载价（日元）" placeholder="最高价"></div>' +
  '<a href="'+magazineURL({cat:f.magCat,partner:f.magPartner,year:f.magYear,min:f.magMin,max:f.magMax})+'">按单品查看 →</a></div></details>';
}
function updateMagazine(event) {
 const el = event.target;
 const key = el.dataset.goout;
 if (!key || cur!=='industry' || industryView!=='goout' || !el.isConnected || !location.hash.startsWith('#industry/goout')) return;
 const liveParams = new URLSearchParams(location.hash.split('?')[1] || '');
 if (liveParams.has('item') || liveParams.has('study')) return;
 const expectedEvent = el.tagName==='SELECT'?'change':'input';
 if (event.type!==expectedEvent) return;
 const value = el.value;
 if (key==='partner' && value===gooutFilters.brand) { el.value=''; return; }
 if (value && !((key==='min'||key==='max') && !(Number.isInteger(Number(value)) && Number(value)>0))) gooutFilters[key]=value;
 else delete gooutFilters[key];
 if (key==='brand') {
  const options=doc.querySelector('[data-goout="partner"]');
  if (options) {
   for (const option of options.options) option.disabled=option.value && option.value===value;
   if (gooutFilters.partner===value) {
    delete gooutFilters.partner;
    options.value='';
   }
  }
  if (['partners','prices'].includes(gooutFilters.mode)) {
   location.hash=magazineURL(gooutFilters);
   return;
  }
 }
 gooutLimit=16;
 history.replaceState(history.state,'',magazineURL(gooutFilters));
 const count = ['cat','kind','partner','year','min','max','sort'].filter(k=>gooutFilters[k]).length;
 if ($('magActive')) $('magActive').textContent=count?' · '+count+' 项':'';
 const entries=$('magResults');
 if (entries) entries.innerHTML=magazineResults(gooutFilters);
}
document.addEventListener('input',updateMagazine);
document.addEventListener('change',updateMagazine);
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-mag-more]');
 if (!btn || !$('magResults')) return;
 const prev=gooutLimit;
 gooutLimit+=16;
 $('magResults').innerHTML=magazineResults(gooutFilters);
 const firstAdded=$('magResults').querySelectorAll(gooutFilters.mode==='partners'?'.mag-partner summary':'.mag-entry h2 a')[prev];
 if (firstAdded) firstAdded.focus({preventScroll:true});
});



;

/* ===== site.js ===== */
'use strict';
const $=id=>document.getElementById(id),doc=document,D=window.INTEL,B=D.brands,E=D.events,F=D.fin,byId=Object.fromEntries(B.map(v=>[v.id,v])),all=arr=>[...new Set(arr)],esc=v=>String(v??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t])),norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ø/g,'o').replace(/[^\p{L}\d]/gu,''),brand=id=>byId[id]?.name||'',short=d=>d?.slice(5)?.replace('-','月')+'日',dated=d=>d.slice(0,4)+' 年 '+short(d),date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date()),day=86400000,days=(d,base=date)=>Math.floor((Date.parse(base)-Date.parse(d))/day),picto={
channels:'<path d="M3 21V9l2-6h14l2 6v12M2 21h20M8 21v-8h8v8M3 9h18"/>',industry:'<path d="M3 3v18h18M7 16v-4m5 4V6m5 10V9"/>',search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h4M7 16h4M15 12h2v4h-2z"/>',
find:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.5" ry="9"/><path d="M3 12h18"/>',compare:'<path d="M4 20V10M11 20V4M18 20V8M2 20h20"/>',fav:'<path d="M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z"/>',
status:'<path d="M3 12a9 9 0 1 0 3-6L3 9m0-5v5h5m4-2v5l3 2"/>',out:'<path d="M14 4h6v6M20 4 10 14M9 5H4v15h15v-5"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
close:'<path d="M6 6l12 12M6 18 18 6"/>',bell:'<path d="M12 3a6 6 0 0 1 6 6c0 6 3 7 3 8H3c0-1 3-2 3-8a6 6 0 0 1 6-6m-2 17q2 3 4 0"/>',download:'<path d="M12 3v12l-5-5m5 5 5-5M4 15v5h16v-5"/>',book:'<path d="M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z"/>',check:'<path d="m4 12 5 5 11-11"/>',pin:'<path d="M20 10C20 16 12 22 12 22S4 16 4 10a8 8 0 1 1 16 0"/><circle cx="12" cy="10" r="2.5"/>'};
function icon(k,size=17,fill=false){return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${picto[k]}</svg>`}
const btn=(s,a,v='',c='soft',tit='')=>`<button class="${c}" data-act="${a}" data-v="${esc(v)}" ${tit?'title="'+esc(tit)+'" aria-label="'+esc(tit)+'"':''}>${s}</button>`,
ext=(u,t)=>`<a class="source" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ${icon('out',13)}</a>`,
opt=(k,lab,ls,pick)=>`<select aria-label="${lab}" data-k="${k}">${ls.map(u=>{const [v,t]=Array.isArray(u)?u:[u,u];return `<option value="${esc(v)}" ${String(pick)===String(v)?'selected':''}>${esc(t)}</option>`}).join('')}</select>`,
tabs=(k,ls,cur)=>`<div class="switch">${ls.map(x=>btn(x[1],k,x[0],String(cur)===String(x[0])?'on':'')).join('')}</div>`,
types={news:'今日动态',research:'研究',find:'找品牌',channels:'渠道关系',industry:'行业数据',compare:'财务对比',fav:'我的关注'},defaults=()=>({geo:'origin',country:'',cat:'',sport:'',join:'any',legacy:'',fin:'',type:'',sort:'date',collection:'all',channel:'',only:'',word:'',omit:'',magCat:'',magPartner:'',magYear:'',magMin:'',magMax:''}),
storage='od.intel.1',blank=()=>({stars:[],read:[],questions:[],researchReads:{},lenses:[],lensRead:{},saved:[],cmp:[],seen:''});
let L=blank();try{L={...L,...JSON.parse(localStorage.getItem(storage)||'{}')}}catch{}
if(!L.researchReads||typeof L.researchReads!=='object')L.researchReads={};
if(!Array.isArray(L.lenses))L.lenses=[];
if(LIB){
 L.stars=L.stars.filter(k=>byId[k]);
 L.saved=L.saved.filter(z=>z.f&&(!z.f.collection||['full','all','study','events','cohort','goout'].includes(z.f.collection)));
 try{localStorage.setItem(storage,JSON.stringify(L))}catch{}
}
const num=x=>Number.isFinite(x),money=x=>!num(x)?'—':Math.abs(x)>=1e4?(x/1e4).toFixed(2)+' 亿':x&&Math.abs(x)<1?(x<0?'−':'')+'不足 1 万':Math.round(x).toLocaleString('zh-CN')+' 万',
pct=x=>num(x)?(x>0?'+':'')+(100*x).toFixed(1)+'%':'—',cls=x=>!num(x)||!x?'':x<0?'neg':'pos',
yoy=(z,i)=>i>0&&z.rev[i-1]>0&&num(z.rev[i])&&!z.skip?.includes(i)?z.rev[i]/z.rev[i-1]-1:null,
toggle=(arr,id)=>arr.includes(id)?arr.filter(k=>k!==id):[...arr,id],
isStar=id=>L.stars.includes(id), track=e=>e.thread||e.ids[0]+' · '+e.title,hit=e=>eventMatch(e),
recent=(i,n=0)=>(subjects.get(i)||[]).filter(e=>!n||days(e.date)<n),allKinds=all(E.map(e=>e.kind)),
linkB=(i,c='text')=>`<a class="${c}" href="#brand/${i}">${esc(brand(i))}</a>`,star=i=>btn(icon('book',18,isStar(i)),'star',i,'ic '+(isStar(i)?'mint':''),isStar(i)?'取消关注':'关注 '+brand(i)),
qBtn=e=>btn(icon('bell',15)+(L.questions.includes(track(e))?'已跟踪':'跟踪此事'),'watch',e.id,'text'),none=(head,sub,action='')=>`<div class="empty"><h3>${head}</h3><p>${sub}</p>${action}</div>`;
let M=$('modal'),range=L.snapshot?'since':'7',kind='',kw='',area='',nextN=15,flt=defaults(),mode='flat',wide=false,loc='',cur='news',detail='overview',period='30',subkind='',metric='rev',cmpYear=4,pageScroll={},toastId,mapMobile=false;
function notice(s){const el=$('toast');el.textContent=s;el.hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>el.hidden=true,2300)}
function persist(){try{localStorage.setItem(storage,JSON.stringify(L))}catch{notice('当前浏览器不允许保存，关闭页面后选择会丢失。')}}
function dialog(title,body,cls=''){M.className=cls;M.innerHTML=`<div class="dlgHead"><h2>${esc(title)}</h2>${btn(icon('close',21),'close','','ic','关闭')}</div><div class="dlgBody">${body}</div>`;if(!M.open)M.showModal();M.scrollTop=0}
function eventCard(e,featured=false){
 let [head,body]=excerpt(e);let past=L.read.includes(e.id),urgent=e.kind==='召回';
 return `<article class="event ${featured?'lead':''} ${past?'read':''}">
 <div class="row meta"><span class="badge ${urgent?'warn':featured?'green':''}">${cur==='news'&&newsMode==='signals'&&signalRank(e)>=0?signalOrder[signalRank(e)]||esc(e.kind):esc(e.kind)}</span>${e.ids.map(i=>linkB(i,'ename')).join(e.kind==='联名'?' × ':' · ')}<span class="right">${e.stage==='update'?'<em>'+(e.steps>1?'进展 '+e.step:'后续报道')+'</em> ':range==='fresh'&&e.added>e.date?'<em>补录</em> ':''}${e.actionStage?'<em>'+esc(e.actionStage)+'</em> ':''}${esc(e.region)}　${dateHint(e)} ${e.date.slice(5).replace('-',' / ')}</span></div>
 <h3>${btn(esc(head),'event',e.id,'titlelink')}</h3>
 <p>${esc(body)}</p>${originLine(e)}${eventReading(e.id)}<div class="row actions">${e.links.length?ext(e.links[0],e.by):'<small>原报未附链接</small>'}${e.refs?.length?btn('查简报 '+e.refs.length,'event',e.id,'text'):''}${e.links.length>1?btn('另 '+(e.links.length-1)+' 个来源','event',e.id,'text'):''}<span class="sp"></span>${qBtn(e)}${btn(icon('check',15)+(past?'已读':'标为已读'),'read',e.id,'text')}</div></article>`
}
function eventPanel(id){
 let e=E.find(v=>v.id===id);if(!e)return;
 let chain=e.thread?E.filter(o=>o.thread===e.thread):[e];
 dialog(e.kind+' · '+e.ids.map(brand).join(' / '),`<div class="sub">${e.date} · ${esc(e.basis||'日期待核')}　　${esc(e.region)}</div><h2 class="et">${esc(excerpt(e)[0])}</h2><p>${esc(excerpt(e)[1])}</p>${originLine(e)}${eventReading(e.id,true)}${lensTeasers(lensByEvent(e))}
 <div class="row wrap">${e.ids.map(i=>'<span class="roleLink">'+linkB(i,'soft')+(e.roles?.[i]?'<small>'+esc(e.roles[i])+'</small>':'')+'</span>').join('')}${!LIB?btn('复制链接','copyStory',e.id,'text'):''}${qBtn(e)}</div>
 <h3>原文与证据 · ${esc(evidenceLabel[e.confidence]||e.by)}</h3>${!e.links.length?"原报告未附外链，可核对下方简报。":""}${e.links.map((u,i)=>'<p>'+ext(u,e.linkNames?.[i]||new URL(u).hostname)+'</p>').join('')}
 ${actionNotes(e)}${journal(e)}${e.stage==='update'&&e.steps===1?'<p class="hint">原资料标为后续报道，前一阶段尚未关联。</p>':''}${chain.length>1?`<h3>${esc(track(e))} · ${chain.length} 条记录</h3>${chain.map(a=>`<div class="point"><time>${a.date}</time>${a===e?'<b>'+esc(a.title)+'</b>':btn(esc(a.title),'event',a.id,'text')}</div>`).join('')}`:''}<small>${e.refs?.length?'索引登记':'资料核对'} ${e.checked}${e.added>e.date?' · 补录于 '+e.added:''}${LIB?' · 简报日可晚于事件发生日。':''}</small>`)
}
let newsMode='all',newsState='',newsFiltersOpen=false;
function newsDates(){
 const edition=D.reading?.date||D.time.slice(0,10);
 return [['7','近 7 天'],['30','近 30 天'],['90','近 90 天'],['all','全部时间'],['today','原文今天发布'],['fresh','今日收录'],...(date===edition?[]:[['edition',edition+' 入库']]),...(L.snapshot?[['since','上次以来']]:[]),...(briefDate?[['brief','晨报 '+briefDate.slice(5).replace('-','/')]]:[])]
}
function newsRegions(region){
 const label=(region||'').trim();
 const entries=all(label.split(/\s*(?:及|、|和|[/／,，;；])\s*/).filter(Boolean));
 const tags=entries.filter(r=>r!=='海外');
 if(tags.some(m=>marketTest(m,'欧洲')))tags.push('欧洲');
 if(entries.length>1)tags.push('多地');
 return all(tags)
}
function syncNewsRoute(){
 if(cur!=='news')return;
 const params=new URLSearchParams();
 if(range!=='7'||L.snapshot&&range==='7')params.set('period',range);
 if(newsState)params.set('state',newsState);
 if(kind)params.set('category',kind);
 if(area)params.set('market',area);
 if(dateMode!=='all')params.set('basis',dateMode);
 const key=newsMode==='all'&&!params.size?'':('/'+newsMode);
 const path='#news'+key+(params.size?'?'+params:'');
 if(location.hash!==path)history.replaceState(history.state,'',path)
}
function applyNewsRoute(id){
 const [entry,query='']=(id||'').split('?'),q=new URLSearchParams(query);
 newsMode=['signals','watched','faces'].includes(entry)?entry:'all';
 newsState=entry==='updates'?'updates':['unread','updates'].includes(q.get('state'))?q.get('state'):'';
 const backDate=entry==='updates'?'30':entry==='faces'?'all':['today','fresh'].includes(entry)?entry:!entry&&L.snapshot?'since':'7';
 const period=q.get('period');
 range=newsDates().some(([k])=>k===period)?period:backDate;
 kind=q.get('category')||'';if(kind.startsWith('signal:')&&(newsMode!=='signals'||!signalOrder.includes(kind.slice(7))))kind='';area=q.get('market')||'';dateMode=LIB?q.get('basis')||'all':'all';
 kw='';nextN=15;newsFiltersOpen=false
}
function feed(){
 const terms=tokens(searchIntent(kw)),n=Number(range);
 const out=E.filter(e=>{
  if(newsMode==='watched'&&!hit(e)||newsMode==='signals'&&signalRank(e)<0)return false;
  if(newsState==='updates'&&e.stage!=='update'||newsState==='unread'&&L.read.includes(e.id))return false;
  if(!(dateMode==='all'||dateMode==='dated'&&e.basis!=='报告日期'||e.basis===dateMode))return false;
  if(n&&!(days(e.date)>=0&&days(e.date)<n))return false;
  if(range==='today'&&(e.basis!=='公开日期'||e.date!==date))return false;
  if(range==='edition'&&e.added!==(D.reading?.date||D.time.slice(0,10)))return false;
  if(range==='fresh'&&e.added!==date||range==='since'&&L.snapshot?.includes(e.id))return false;
  if(range==='brief'&&!e.refs?.some(r=>r.date===briefDate))return false;
  if(!inGroup(e,kind)||area&&e.region!==area&&!newsRegions(e.region).includes(area))return false;
  if(!terms.length)return true;
  const owners=[...e.ids,...(e.impactIds||[])].flatMap(id=>[brand(id),byId[id]?.alias]);
  const words=[e.title,e.summary,e.kind,...newsRegions(e.region),...Object.values(e.action||{}),...owners].filter(Boolean).map(norm);
  return terms.every(t=>words.some(x=>x.includes(t)))
 });
 return newsMode==='signals'?out.sort((a,b)=>signalRank(a)-signalRank(b)||b.date.localeCompare(a.date)):out
}
function newsControls(){
 const places=all(E.flatMap(e=>newsRegions(e.region)));
 const countries=all([...mainMarkets.filter(m=>places.includes(m)),...places]);
 const filters=[kind,area,kw,newsState,dateMode!=='all'].filter(Boolean).length;
 const streams=[['all','动态'],['signals','经营变化'],['watched','关注']];
 const choices=newsMode==='signals'?[['','全部经营动作'],...signalOrder.map(label=>['signal:'+label,label==='代理权'?'代理权与分销':label]),...(kind&&!kind.startsWith('signal:')?[[kind,groupChoices.find(r=>r[0]===kind)?.[1]||kind]]:[])]:[['','所有类别'],...groupChoices,...allKinds];
 const menu=streams.map(([id,title])=>`<button data-act="newsMode" data-v="${id}" aria-pressed="${id===newsMode}">${title}</button>`).join('');
 const filterToggle=`<button class="filterNews" data-act="newsFilters" aria-controls="newsFilterBox" aria-expanded="${newsFiltersOpen}">筛选与时间<span id="activeNewsFilters">${filters?' · '+filters:''}</span> <span aria-hidden="true">${newsFiltersOpen?'⌃':'⌄'}</span></button>`;
 const tools=(LIB?btn(icon('book')+' 研究库','papers'):'')+(localPdfs.length?btn('历史简报','archive'):'')+btn(icon('download')+' 导出','exportNews')+btn(L.snapshot?'更新阅读起点':'记下阅读起点','readall','','soft','下次直接看新增，不改变已读状态。');
 return `<section class="newsControls" aria-label="动态筛选">
 <div class="newsEntry"><small>${newsMode==='faces'?'关注外的活跃品牌':esc(newsDates().find(x=>x[0]===range)?.[1])}</small>${filterToggle}</div>
 <div id="newsFilterBox" ${newsFiltersOpen?'':'hidden'}>
 <div class="newsTop"><div class="streams" role="group" aria-label="动态类型">${menu}</div><div class="newsOptions">${newsMode==='faces'?btn('关注外的活跃品牌 ×','newsMode','all','soft'):opt('range','时间范围',newsDates(),range)}</div></div>
 <div class="newsInputs">${opt('kind','消息类别',choices,kind)}${opt('area','新闻市场',[['','全部市场'],...countries],area)}
 ${opt('newsState','阅读与事件状态',[['','全部状态'],['unread','仅看未读'],['updates','事件有进展']],newsState)}
 ${LIB?opt('dateMode','日期依据',[['all','全部日期依据'],['dated','排除仅有简报日'],['公开日期','仅公开日期'],['报告日期','仅简报日']],dateMode):''}
 <input id="kw" class="in" type="search" value="${esc(kw)}" placeholder="搜品牌或动态正文" aria-label="搜动态正文"></div>
 <div class="row wrap newsViews">${tabs('compact',[['cards','重点阅读'],['grid','简报列表']],compact?'grid':'cards')}${btn('关注外的活跃品牌','newsMode','faces',newsMode==='faces'?'solid':'soft')}${btn('清空筛选','clearNews','','text')}</div>
 <div class="row wrap newsTools">${tools}</div></div></section>`
}

function cards(){
 if(newsMode==='signals')return opportunityFeed(feed());
 if(newsMode==='faces')return faces(feed());
 if(newsMode==='watched'&&!L.questions.length&&!L.stars.length&&!L.lenses.length)return none('还没有关注的品牌或事件','在新闻下点“跟踪此事”，或在品牌档案里点关注。','<a class="soft" href="#find">选择品牌</a>');
 let a=feed(),top=a.filter(e=>e.level===1||e.level===2&&(days(e.date)===0||hit(e)&&!L.read.includes(e.id))).sort((x,y)=>Number(y.kind==='召回')-Number(x.kind==='召回')||Number(y.date===date)-Number(x.date===date)||x.level-y.level),rest=a.filter(e=>!top.includes(e)),no=range==='fresh'?'今天还没有新收录的消息':range==='today'?'暂未收录今天发布的原文':range==='since'?'从阅读起点至今，没有新增记录':'这里暂时没有匹配的动态';
 const reason=['edition','fresh'].includes(range)?'按本站收录日筛选，原文可能更早发布。':newsState==='updates'?'这里是所选时段有进展的事件。点标题查看前面的报道。':'';
 const lead=reason?'<div class="dailyhint">'+reason+'</div>':'';
 if(compact&&a.length)return lead+ledger(a);


 const phone=innerWidth<=820,limit=phone?Math.max(5,nextN-10):Infinity;
 const showTop=top.slice(0,limit),showRest=rest.slice(0,phone?Math.max(0,limit-top.length):nextN);
 const remain=top.length+rest.length-showTop.length-showRest.length;
 const n=top.length||!showRest.length?0:1;
 return lead+`<div class="sec row"><h2>${top.length?(range==='7'&&top.some(e=>e.date===date)?'今日与近期重点':'重点变化'):'最新收录'}</h2><small>${top.length?'召回优先':'按日期排列'}</small><span class="sp"></span><small>共 ${a.length} 条</small></div>`+
 (!a.length?none(no,range==='today'?'这里按原文发布时间筛选。今天补录的早期消息可在「今日收录」查看。':'可放宽时间和类别，或查看检索缺口。',['today','since'].includes(range)?'<a href="#news/all?period=fresh" class="soft">今日收录</a> <a href="#news/all?period=7" class="soft">近 7 天</a>':btn('清除筛选并看全部时间','resetNews')):'')+
 showTop.map(e=>eventCard(e,true)).join('')+(n?eventCard(showRest[0]):'')+(showRest.length&&top.length?'<div class="sec row more"><h2>更多动态</h2><small>按标注日期排列</small></div>':'')+showRest.slice(n).map(e=>eventCard(e)).join('')+(remain>0?btn('再看 '+Math.min(15,remain)+' 条','more','','soft block'):'')
}
function heading(t,s,actions=''){return `<div class="heading"><div><h1>${t}</h1><p>${s}</p></div><div class="row wrap">${actions}</div></div>`}
function news(){
return `<div class="homeGrid newsHome ${compact?'listView':''}"><div><div id="newsIntro">${newsIntro()}</div>${newsBand()}${newsControls()}<div class="panel" id="feed">${cards()}</div>${editionInfo()}</div>
<aside><div class="teaser"><div class="teaseTop"><h2>从地图发现品牌</h2><a href="#find">打开地图 ${icon('arrow')}</a></div><div id="glimpse"></div><div class="row teaseFoot"><span>${all(mapBrands.map(b=>b.origin)).length} 个起源地　·　${mapBrands.length} 个可定位品牌</span><button data-act="orb">3D 地球 ${icon('arrow',14)}</button></div></div>
<div class="panel side myWatch"><div class="row"><h2>我的跟踪</h2><span class="sp"></span><a href="#fav">查看全部 →</a></div>
${attentionRows(2)}${selectedLenses().slice(0,2).map(x=>lensLink(x)).join('')}${L.questions.slice(0,3).map(t=>btn(esc(t),'event',E.find(e=>track(e)===t)?.id,'watchRow')).join('')}
<div class="row wrap">${L.stars.slice(0,5).map(i=>linkB(i,'soft')).join('')||'<a href="#find" class="soft">＋ 选择关注品牌</a>'}</div></div>
<a class="panel side extcard" href="./europeandata/index.html"><b>欧洲财务地图 ${icon('out')}</b><p>按国家查看五年收入和利润</p></a></aside></div>`}

// Move the same nodes at the breakpoint so keyboard order follows reading order.
function placeHome(){
 const root=doc.querySelector('.newsHome');if(!root)return;
 const aside=root.querySelector('aside'),watch=root.querySelector('.myWatch');
 const map=root.querySelector('.teaser'),eu=root.querySelector('.extcard'),more=root.querySelector('.moreDiscovery');
 if(innerWidth<=820&&!more){
  $('newsIntro').after(watch);
  const d=doc.createElement('details');d.className='moreDiscovery panel';
  d.innerHTML='<summary>更多发现 <small>品牌地图 · 欧洲财务地图</small></summary>';
  d.append(map,eu);aside.append(d);
  d.addEventListener('toggle',()=>{if(d.open)plot('glimpse',true)});
 }else if(innerWidth>820&&more){
  aside.append(map,watch,eu);more.remove()
 }
 if(innerWidth>820&&(L.stars.length||L.lenses.length||L.questions.length||Object.keys(L.researchReads).length))aside.prepend(watch);
 if(!map.closest('details:not([open])'))plot('glimpse',true)
}
function jumpToEvent(id){
 const e=E.find(x=>x.id===id),box=$('feed');
 if(!box||!e)return;
 box.querySelector('.linkedEvent')?.remove();
 box.querySelector('.eventFocus')?.classList.remove('eventFocus');
 const locate=()=>[...box.querySelectorAll('.titlelink')].find(b=>b.dataset.v===id);
 let target=locate();
 if(!target){
  // A lead can precede the reader's saved start or lie outside the seven-day window.
  // Show it separately without changing the current filters or their totals.
  const at=feed().indexOf(e);
  if(at<0)box.insertAdjacentHTML('afterbegin','<div class="linkedEvent"><div class="dailyhint">本期重点的对应事件 · 在当前时段之外</div>'+eventCard(e)+'</div>');
  else {nextN=Math.max(nextN,at+1);if(innerWidth<=820)nextN=Math.max(nextN,feed().length+10);box.innerHTML=cards()}
  target=locate()
 }
 if(!target)return eventPanel(id);
 const row=target.closest('.event,.lrow');
 row.classList.add('eventFocus');target.focus({preventScroll:true});row.scrollIntoView({block:'start'})
}

let compact=false;
function ledger(a,slim=false){return `<div class="ledger ${slim?'slim':''}"><div class="lrow lhead"><div>序号</div><div>品牌名</div><div>新闻内容简介</div><div>页面相关链接</div></div>${a.map((e,i)=>`<div class="lrow"><div class="num">${String(i+1).padStart(2,'0')}</div><div class="lbrand">${e.ids.map(j=>linkB(j,'ename')).join(' / ')}</div><div><div class="sub">${esc(e.kind)}　·　${dateHint(e)} ${e.date}　${esc(e.region)}</div>${btn(esc(excerpt(e)[0]),'event',e.id,'titlelink')}<p>${esc(excerpt(e)[1])}</p></div><div class="refs">${e.refs?.length?btn("查简报","event",e.id,"text"):""}${e.links.map((u,j)=>ext(u,j?new URL(u).hostname.replace('www.',''):e.by)).join('')}</div></div>`).join('')}</div>`}
const categories=D.classification.categories,sports=D.classification.scenes,countries=window.COORD.map(v=>v[1]),predicate=(k,b)=>{
let fs=b.finance.map(i=>F[i]);
return !k||({clues:()=>financeCount(b.id)>0,any:()=>fs.length,brand:()=>fs.some(z=>z.scope==='单品牌'&&num(z.rev[4]))||!!brandSale(b.id),net:()=>fs.some(z=>z.scope==='单品牌'&&num(z.net[4])),company:()=>fs.some(z=>z.scope!=='单品牌'),down:()=>fs.some(z=>yoy(z,4)<0),loss:()=>fs.some(z=>z.net[4]<0),turn:()=>fs.some(z=>z.net[4]<0&&z.net[3]>0&&!z.skip?.includes(4)),up:()=>fs.some(z=>yoy(z,4)>0),profit:()=>fs.some(z=>z.net[4]>0)})[k]?.()};
// Category is exclusive. Scene membership is a set, independent of product tags.
const sceneLabel=s=>({'跑步越野':'跑步 / 越野跑','登山徒步':'登山 / 徒步'}[s]||s);
function scenes(f=flt){return f.sport?f.sport.split('|').filter(t=>sports.includes(t)):[]}
function sceneFilter(){
 const pick=scenes();
 return opt('sport','使用场景',[['',pick.length?'再选场景':'使用场景'],...sports.filter(t=>!pick.includes(t)).map(t=>[t,sceneLabel(t)])],'')
}
function sceneChips(){
 const pick=scenes();
 if(!pick.length&&!flt.legacy)return '';
 return '<div class="scenes row wrap">'+(flt.legacy?btn('原产品筛选 · '+esc(flt.legacy)+' ×','clearLegacy','','chip'):'')+
 pick.map(t=>btn(sceneLabel(t)+' ×','removeScene',t,'chip','移除 '+sceneLabel(t))).join('')+
 (pick.length>1?tabs('join',[['any','符合任一'],['all','同时符合']],flt.join)+btn('清空场景','clearScenes','','text'):'')+'</div>';
}
function restoreSelection(v){
 const f={...defaults(),...v},old={徒步:'登山徒步',登山:'登山徒步',越野:'跑步越野',跑步:'跑步越野',越野跑:'跑步越野',水上:'水上运动',日常:'日常休闲',航海:'水上运动'};
 if(f.cat&&!categories.includes(f.cat)){f.legacy=f.cat;f.cat=''}
 f.sport=all(f.sport.split('|').map(k=>old[k]||k).filter(s=>sports.includes(s))).join('|');
 return f;
}
function subjectIDs(b,country=flt.country){
 return b.finance.filter(i=>(flt.collection!=='cohort'||F[i].sample43)&&(flt.geo!=='filing'||!country||marketTest(F[i].country,country)))
}
function matchesScenes(b){
 const pick=scenes();
 return !pick.length||pick[flt.join==='all'?'every':'some'](s=>b.sport.includes(s))
}
function finderMarket(b,c){
 return uniqueChannels(b).some(r=>marketTest(r.country,c))
}
let lastWord='',cachedSet;
function matches(b,ignoreCountry=false){
 // Preserve company searches, disclosures, original financial cohorts and saved research.
 if(b.type!=='品牌'&&!isBrandGroup(b)&&!flt.word&&flt.collection==='all'&&flt.geo!=='filing'&&!flt.fin&&!flt.only&&!flt.type)return false;
 if(!magazineFinderFilter(b,flt))return false;
 if(flt.word!==lastWord){lastWord=flt.word;cachedSet=new Set(search(flt.word).map(z=>z.id))}
 return b.id!==flt.omit&&(flt.word?cachedSet.has(b.id):directData(b))&&(!flt.cat||b.category===flt.cat)&&(!flt.legacy||b.lines.includes(flt.legacy)||Object.values(b.features||{}).flat().includes(flt.legacy))&&matchesScenes(b)&&(!flt.type||recent(b.id,90).some(e=>e.kind===flt.type))&&predicate(flt.fin,{id:b.id,finance:subjectIDs(b,ignoreCountry?'':flt.country)})&&(!flt.only||(flt.only==='yes'?isStar(b.id):!isStar(b.id)))&&(flt.geo==='origin'||(flt.geo==='filing'?b.finance.length>0:uniqueChannels(b).length>0))&&(ignoreCountry||!flt.country||(flt.geo==='origin'?marketTest(b.origin,flt.country):flt.geo==='filing'?subjectIDs(b).length>0:finderMarket(b,flt.country)))
}
function totals(a,mode='origin',choices){
 // Count each matching profile once, including groups when they appear
 // in the selector. Geographic markers retain the brand-only convention.
 return Object.fromEntries((choices||countries).map(c=>[c,a.filter(b=>{
  if(!choices&&b.type!=='品牌'&&!(flt.cat==='多品牌集团'&&isBrandGroup(b)))return false;
  if(mode==='origin')return marketTest(b.origin,c);
  if(mode==='filing'){
   const ids=subjectIDs(b,c);
   return ids.length&&predicate(flt.fin,{id:b.id,finance:ids})
  }
  return finderMarket(b,c)
 }).length]))
}
let keepExtra=false;
function finder(){
 // Region and unplotted countries are available in the list, without
 // fabricating a point on the map or summing overlapping markets.
 const places=all(['欧洲',...countries,...(D.zones||D.relations).map(r=>r.market),...Object.values(F).map(f=>f.country),...B.map(b=>b.origin)].filter(Boolean));
 let partial=B.filter(b=>matches(b,true)),counts=totals(partial,flt.geo,places),res=B.filter(b=>matches(b));
 let items=res.filter(b=>b.type==='品牌'),groups=res.filter(b=>b.type!=='品牌');
 const sorter=(a,b)=>a.name.localeCompare(b.name,'en');
 items.sort((a,b)=>(flt.sort==='magdate'?magazineLastIssue(b.id).localeCompare(magazineLastIssue(a.id)):flt.sort==='date'?(recent(b.id)[0]?.date||'').localeCompare(recent(a.id)[0]?.date||''):flt.sort==='fav'?+isStar(b.id)-isStar(a.id):0)||sorter(a,b));
 const results=flt.word?[...res].sort((a,b)=>rankedResults(flt.word).order.get(a.id)-rankedResults(flt.word).order.get(b.id)):items.concat(groups);
 const shops=items.filter(isRetailer).length, holdings=groups.filter(isBrandGroup).length;
 let title=(flt.country?flt.country+' · ':'')+[
  items.length>shops?(items.length-shops)+' 个品牌':'',shops?shops+' 家多品渠道店':'',holdings?holdings+' 家多品牌集团':'',groups.length>holdings?(groups.length-holdings)+' 个其他主体':''
 ].filter(Boolean).join('　/　');
 if(!res.length)title='没有匹配结果';
 const extraCount=[flt.fin,flt.only,flt.type,flt.channel,flt.collection!=='all',flt.geo!=='origin'].filter(Boolean).length;
 const hasSelection=!!(extraCount||flt.word||flt.country||flt.sport||flt.cat||flt.omit||flt.legacy);
 const scopeName={origin:'起源地',market:'经营市场',filing:'报表地区'}[flt.geo];
 const counter=flt.country||flt.cat||flt.word?title:res.length+' 份档案';
 return `<div class="panel filter directoryFilter"><h1 class="visuallyHidden">找品牌</h1>
 <div class="quickPick">${opt('country','国家或地区',[['',scopeName],...places.filter(c=>counts[c]||flt.country===c).map(c=>[c,c+'　'+counts[c]])],flt.country)}
 ${opt('cat','主营品类',[['','全部品类'],...categories],flt.cat)}
 ${sceneFilter()}
 </div>
 <details id="advanceFind" ${keepExtra?'open':''}><summary>${flt.country?scopeName+' · ':''}更多筛选${extraCount?' ('+extraCount+')':''}</summary>
 <div class="row wrap extraFind">${tabs('geo',[['origin','品牌起源地'],['market','经营市场'],['filing','报表所在地']],flt.geo)}
 ${(!flt.word||magazineEnabled())?opt('collection','资料范围',[['all','全部档案'],['full','完整专题'],['cohort','欧洲可比样本'],...(LIB?[['study','有研究报告']]:[]),['events','有动态'],...(magazineEnabled()?[['goout','有杂志记录']]:[])],flt.collection):''}
 ${flt.geo==='market'?opt('channel','渠道依据',[['','所有当地资料'],...all((D.zones||D.relations).map(r=>r.channel))],flt.channel):''}
 ${opt('fin','财务条件',[['','财务条件'],['any','有可比报表'],['clues','有财务或经营补充资料'],['brand','有品牌收入 · 全库 '+B.filter(b=>predicate('brand',b)).length+' 家'],...(B.some(b=>predicate('net',b))?[['net','有品牌利润 · 全库 '+B.filter(b=>predicate('net',b)).length+' 家']]:[]),['company','有相关公司报表'],['down','收入下降'],['up','收入增长'],['loss','净亏损'],['profit','盈利'],['turn','刚转亏']],flt.fin)}
 ${opt('type','近期动态',[['','90 天动态'],...allKinds],flt.type)}
 ${opt('only','关注筛选',[['','全部关注状态'],['yes','已关注'],['no','未关注']],flt.only)}
 </div>${magazineFinderPanel(flt)}
 <div class="row wrap">${btn('保存筛选','save','','soft')}${btn('导出结果','exportList','','text')}<a class="text" href="#news/faces">关注外的活跃品牌</a></div></details>
 ${hasSelection?btn('重置','reset','','text clearFind'):''}
 <div class="row wrap picked">${flt.omit?btn('不含 '+esc(brand(flt.omit))+' ×','clearOmit','','chip'):''}${flt.word?btn(esc(flt.word)+' ×','clearword','','chip'):''}
${sceneChips()}</div>${flt.fin==='clues'?'<p class="hint">包含公司披露、采访、行业样本和预测。仅统计当前资料范围中的档案。</p>':flt.fin?'<p class="hint">按原表 2025 栏筛选，结账月份可能不同。集团或经营公司表现不能直接归于单品牌。</p>':''}${flt.cat&&flt.geo==='market'?'<p class="hint">按品牌品类和当地渠道分别筛选。点开当地资料可核实具体在售商品。</p>':''}</div>
 <div class="finder ${wide?'wide':''} ${mapMobile?'mopen':''}"><section class="panel mapbox"><div class="row sec">${tabs('mapmode',[['flat','2D 世界地图'],['globe','3D 地球'],['list','国家列表']],mode)}<span class="sp"></span>${btn('收起','togglemap','','text')}</div>
 <div id="regionMap"></div><div class="mapTags" ${mode!=="flat"||innerWidth>890?"hidden":""}>${Object.entries(counts).filter(z=>z[1]&&countries.includes(z[0])).sort((a,b)=>b[1]-a[1]).map(([v,n])=>btn(v+' '+n,'country',v,v===flt.country?'chip':'tag')).join('')||'<small>当前筛选下暂无可标记的品牌</small>'}</div>
 <div class="hint">${flt.geo==='market'?'当地资料可包括配送或商品页面。选“直营店”或“经销或代理”缩小范围。':flt.geo==='filing'?'按报表主体所在地区查关联品牌。多品牌集团只算一份报表。':'只标注已有起源依据的品牌。缺少起源信息的档案仍可用名称查找。'}　·　Natural Earth</div></section>
 <section class="panel listpanel"><div class="sec row wrap sampleHead"><h2 title="${esc(title)}">${esc(counter)}</h2><span class="sp"></span>${btn(icon('find',15)+' 地图','togglemap','','text '+(!wide?'onlyM':''))}${flt.word?'<small>按相关度</small>':opt('sort','品牌排序',[['name','按名称'],['date','最近动态'],['fav','关注优先'],...(magazineFinderEnabled(flt)?[['magdate','最近刊期']]:[])],flt.sort)}</div>
 <div class="brands">${!res.length?none('没有符合条件的品牌','可减少一个条件，或通过顶栏跨地区搜索。',btn('清空筛选','reset')):''}${results.slice(0,maxVisible).map(b=>brandRow(b)).join('')}${res.length>maxVisible?btn(innerWidth<=820?'再看 '+Math.min(24,res.length-maxVisible)+' 条 · 共 '+res.length+' 条':'查看全部 '+res.length+' 个结果','expand','','soft block'):''}</div>
 </section></div>`
}
function brandRow(b){
 let last=recent(b.id)[0],k=b.id,m=flt.country&&flt.geo==='market'?uniqueChannels(b).find(r=>marketTest(r.country,flt.country)):null;
 return `<article class="br"><div class="row"><button class="brandname" data-act="peek" data-v="${k}">${esc(b.name)}</button><span class="tiny">${esc(b.origin||b.type)}　/　${esc(b.category||b.tier||b.type)}</span><span class="sp"></span>${star(k)}</div>
 ${resultSource(b)}${flt.fin?'<a class="matched" href="#brand/'+k+'/finance">'+esc(hitReports(b))+'</a>':''}${b.sport.length?'<div class="scopeline">'+b.sport.map(s=>scenes().includes(s)?'<b>'+sceneLabel(s)+'</b>':sceneLabel(s)).join(' · ')+'</div>':''}<button class="readB" data-act="peek"  data-v="${k}">${esc(m?m.country+' · '+m.note:b.intro)}</button><div class="row"><span class="clip">${last?esc(last.date.slice(5)+'　'+excerpt(last)[0]):''}</span><span class="sp"></span>${linkB(k,'detailGo').replace('>'+esc(brand(k))+'<','>查看档案 ↗<')}</div></article>`}
function plot(id,mini=false,attempted=false){
 let el=$(id);if(!el||!el.clientWidth)return;
 if(window.odHas&&!window.odHas('atlas')){
  el.textContent='地图正在加载…';
  window.odPart('atlas').then(()=>{if(el.isConnected&&el===$(id))plot(id,mini,attempted)},()=>{
   if(!el.isConnected)return;
   el.innerHTML='<button type="button" class="soft">重新加载地图</button>';
   el.firstChild.onclick=()=>plot(id,mini,attempted);
  });return
 }
 const tab=mini?'origin':flt.geo,counts=totals(mini?mapBrands:B.filter(b=>matches(b,true)),tab),m=mini?'flat':mode;
 if(mini&&AtlasMap.mini){AtlasMap.mini(el,counts,n=>act('jump',n));return}
 if(m==='globe'){if(!window.THREE&&!attempted)return requestGlobe(el,id);AtlasMap.mount(el,m,flt.country?[flt.country]:[],counts,v=>act('country',v));return}
 let pts=COORD.filter(([,n])=>counts[n]);
 if(m==='list'){el.innerHTML='<div class="cgrid">'+pts.sort((a,b)=>counts[b[1]]-counts[a[1]]).map(([,c])=>btn(c+'　'+counts[c],'country',c,c===flt.country?'chip':'soft')).join('')+'</div>';return}
 let w=el.clientWidth,h=el.clientHeight,dpr=Math.min(devicePixelRatio||1,2),c=document.createElement('canvas');
 c.width=w*dpr;c.height=h*dpr;c.style.width=w+'px';c.style.height=h+'px';let ctx=c.getContext('2d');ctx.scale(dpr,dpr);el.replaceChildren(c);
 const xy=(x,y)=>[w*(x+164)/348,h*(82-y)/(mini?111:146)],coords=Object.fromEntries(COORD.map(q=>[q[0],q[1]]));
 ctx.strokeStyle='#214b50';ctx.lineWidth=.6;
 for(let x=-180;x<=180;x+=20){let [l]=xy(x,0);ctx.beginPath();ctx.moveTo(l,0);ctx.lineTo(l,h);ctx.stroke()}
 for(let y=-80;y<=80;y+=20){let [,t]=xy(0,y);ctx.beginPath();ctx.moveTo(0,t);ctx.lineTo(w,t);ctx.stroke()}
 let shapes=[];
 for(let [key,line] of ATLAS_GEO){
  let n=coords[key],p=new Path2D;
  for(let i=0;i<line.length;i+=2){let q=xy(line[i]/100,line[i+1]/100);i?p.lineTo(...q):p.moveTo(...q)}
  p.closePath();ctx.fillStyle=n&&counts[n]?(!mini&&n===flt.country?'#f1c273':'#42ac98'):'#245257';ctx.strokeStyle='#0c353b';ctx.fill(p);ctx.stroke(p);if(counts[n])shapes.push([p,n])
 }
 const pick=e=>{let r=c.getBoundingClientRect();return shapes.find(([p])=>ctx.isPointInPath(p,(e.clientX-r.left)*dpr,(e.clientY-r.top)*dpr))?.[1]};
 c.onmousemove=e=>c.style.cursor=pick(e)?'pointer':'default';c.onclick=e=>{let n=pick(e);if(n)act(mini?'jump':'country',n)};
 const pin=(x,y,X,Y,s,v,selected)=>{
  X=Math.max(32,Math.min(w-32,X));Y=Math.max(16,Math.min(h-16,Y));
  ctx.strokeStyle='#b9d8cc';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();ctx.fillStyle='#e2fff1';ctx.beginPath();ctx.arc(x,y,2.5,0,7);ctx.fill();
  let b=document.createElement('button');b.className='marker'+(selected?' selected':'');b.dataset.act=mini?'jump':'country';b.dataset.v=v;b.style.left=X+'px';b.style.top=Y+'px';b.innerHTML=s;el.append(b)
 }
 const pos={'美国':[.12,.45],'加拿大':[.115,.09],'挪威':[.34,.056],'瑞典':[.63,.057],'英国':[.31,.19],'法国':[.314,.31],'西班牙':[.31,.455],'德国':[.655,.203],'奥地利':[.645,.33],'意大利':[.585,.48],'瑞士':[.455,.48],'韩国':[.88,.117],'中国':[.76,.35],'日本':[.901,.458],'印度':[.72,.591]};
 for(let [k,n,lon,lat] of pts){let [x,y]=xy(lon,lat),q=pos[n]||[x/w,y/h];if(mini||w<415){if(!['美国','日本','意大利','中国'].includes(n))continue; q=({'美国':[.165,.61],'日本':[.88,.61],'意大利':[.46,.625],'中国':[.695,.13]})[n]}
 pin(x,y,q[0]*w,q[1]*h,n+' <b>'+counts[n]+'</b>',n,!mini&&flt.country===n)}
}


function peek(id){let b=byId[id];if(b.lite){return dialog(b.name,`<div class="row wrap"><span class="badge green">${esc(b.category||b.tier)}</span>${star(id)}</div><p>${esc(b.intro)}</p><a class="solid block" href="#brand/${id}">打开档案 →</a>${associations(b)}${researchBox(id,'overview',2)}${recent(id).slice(0,2).map(v=>eventCard(v)).join('')}`,'drawer')}let m=b.market.map(q=>q[0]);dialog(b.name,`<div class="row wrap"><span class="badge green">${b.origin}</span><span>${esc(b.year)}　${b.cat.join(' · ')}</span><span class="sp"></span>${star(b.id)}</div><p class="brief">${esc(b.intro)}</p>${associations(b)}<a class="solid block" href="#brand/${id}">完整档案 ${icon('arrow')}</a><h3>${isBrandGroup(b)?'品牌与业务':'代表系列'}</h3>${b.products.map(r=>'<p>'+ext(r[2],r[0])+'</p>').join('')}<h3>渠道资料</h3><p>${all(m).join('　·　')||'暂无当地资料'}</p><h3>最近收录</h3>${recent(id).slice(0,3).map(e=>`<div class="point"><time>${e.date}</time>${btn(esc(e.title),'event',e.id,'text')}</div>`).join('')||'<small>已收录的动态中暂无该品牌的记录。</small>'}`,'drawer')}
let productMarket="";
function products(b){
 const areas=all(b.prices.map(r=>r.market)),active=areas.includes(productMarket)?productMarket:"";
 const select=areas.length>1?tabs('productMarket',[['','全部市场'],...areas.map(v=>[v,v])],active):'';
 return select+`<div class="prods">${b.products.filter(r=>!active||b.prices.some(p=>p.url===r[2]&&p.market===active)).map(r=>{ 
 let z=b.prices.find(p=>p.url===r[2]&&(!active||active===p.market)),thumb=D.photos?.[r[2]];
 return `<section class="product"><h3>${esc(r[0])}</h3><p>${esc(r[1])}</p>${b.features[r[2]]?.length?'<small>'+esc(b.features[r[2]].join(' / '))+'</small>':''}${z?sampleQuote(z)+'<small>'+esc(z.market)+' · '+quoteRate(z)+'</small>':''}<div class="row">${ext(r[2],isBrandGroup(b)?'业务来源':'查看原页与图片')}${thumb?btn('预览官网图','photo',b.id+','+b.products.indexOf(r),'text'):''}</div></section>`}).join('')}</div>`}
function issuerLinks(b){
 const s=D.evidence.facts.find(f=>f.ids.includes(b.id)&&f.metric==='销售额'&&f.scope===(b.monitorAs?'集团合并':'单品牌'));
 const company=B.find(g=>g.monitorAs===b.id),label=b.monitorAs?byId[b.monitorAs]:null;
 if(!label&&!company)return '';
 const peer=company||label;
 const scope=company?'同名鞋服品牌':'集团合并';
 const next=company?'查看集团财务':'查看同名品牌';
 return `<div class="issuerBox"><div><strong>${scope}</strong>${s?' · '+esc(s.period)+'<b>'+esc(s.value)+'</b>'+ext(s.url,s.source):''}</div>
 <a href="#brand/${peer.id}${company?'/finance':''}">${next} →</a></div>`
}
function profile(b){
 detail=profilePane(b,detail);
 const e=recent(b.id),data=b.finance.map(k=>F[k]),aff=B.filter(v=>b.id!==v.id&&v.finance.length&&v.finance.some(k=>b.finance.includes(k)));
 const papers=studyRows(b.id),hasPaper=k=>papers.some(p=>p.cat===k);
 const hasProducts=b.products.length||showMagazineBrand(b.id)||outerwearFor(b.id).length||hasPaper('products');
 const hasHistory=b.history.length||hasPaper('history');
 const hasFinance=!b.lite||data.length||financeCount(b.id)||evidenceFor(b.id).routes.length||evidenceFor(b.id).issues.length||hasPaper('finance');
 const menu=[['overview','概览']];
 if(hasProducts)menu.push(['products',isBrandGroup(b)?'业务':'产品']);
 if(isProductBrand(b))menu.push(['market','市场']);
 if(hasFinance)menu.push(['finance','财务']);
 let main='';
 if(detail==='overview'){
  main+=observationsFor(b.id)+researchProfile(b.id)+marketDigest(e)+lensTeasers(lensItems().filter(x=>x.ids.includes(b.id)));
  main+=issuerLinks(b)+retailNotes(b)+brandStats(b)+associations(b)+extraPanels(b);
  main+=outerwearProfile(b,true)+magazineProfile(b,true);
  if(!isProductBrand(b))main+=researchBox(b.id,'market',3);
  if(LIB&&D.checks?.news?.partialIds?.includes(b.monitorAs||b.id))main+='<div class="modstatus">本轮检索覆盖有限</div>';
 }
 if(detail==='events')main+=profileEventFeed(b,e);
 if(detail==='study')main+=researchBox(b.id,'study',999);
 if(!b.lite&&['products','history','finance'].includes(detail))main+='<div class="modstatus">档案核对 '+esc(b.modules[detail].checkedAt)+'　·　'+({products:isBrandGroup(b)?'区分自有品牌与地区业务':'产品标签依据具体款式',history:'仅列已核对节点',finance:'按报表披露主体列示'})[detail]+'</div>';
 if(detail==='products'){
  if(b.products.length)main+=`<div class="sec row"><h2>${isRetailer(b)?'商品资料':isBrandGroup(b)?'品牌与业务':'代表产品'}</h2>${b.prices.length?'<small>当地标价，非成交价</small>':''}</div>`+products(b);
  main+=outerwearProfile(b,false)+magazineProfile(b,false)+localProductRefs(b)
 }
 if(detail==='history'&&b.history.length)main+=`<section class="section"><h2>重要节点</h2>${b.history.map(r=>`<div class="point"><time>${esc(r[0])}</time><p>${esc(r[1])}</p></div>`).join('')}</section>`;
 if(detail==='market'&&isProductBrand(b))main+=marketOverview(b);
 if(detail==='finance'){
  const extra=evidenceRows(b);main+=issuerLinks(b);
  if(data.length)main+=data.map(z=>financePanel(z)).join('');
  else main+='<div class="eventmix">暂未收录可比的年度报表。'+(financeCount(b.id)?'单年披露及补充资料另列。':'')+'</div>';
  main+=extra+observationsFor(b.id)+researchProfile(b.id)
 }
 main+=relatedNews(b,detail);
 if(detail!=='study')main+=researchBox(b.id,detail,detail==='overview'?2:8);
 if(!main&&detail!=='overview')main='<p class="section">该栏目没有已核对的资料。</p>';
 const brief=detail==='overview';
 const profileHead=`<div class="row back">${btn('← 返回','back','','text')}<span class="sp"></span>${btn(icon('book',16,isStar(b.id))+(isStar(b.id)?'已关注':'关注'+(isRetailer(b)?'渠道店':isBrandGroup(b)?'集团':b.type)),'star',b.id,isStar(b.id)?'chip':'solid')}</div>
 <div class="identity od-identity ${brief?'':'od-subhead'}"><p>${esc([b.origin,b.place,b.year,isRetailer(b)?'渠道档案':isBrandGroup(b)?'集团档案':b.tier].filter(Boolean).join(' · '))}</p><h1>${esc(b.name)}</h1>${brief?'<p class="desc">'+esc(b.intro)+'</p>':''}</div>`;
 const edition=`<div class="edcount"><strong>${editionCount(b.id)}</strong>${btn('收录说明','scope','','text')}</div>`;
 const tabbar=`<div class="profiletabs od-archive-tabs">${menu.length>1||!brief?tabs('detail',menu,detail):''}${detail==='events'?edition:''}</div>`;
 const tags=`<div class="od-subject-info"><span>${LIB?'本地工作台':'公开精选'}</span>${forReaders(b)}${[...b.cat,...b.sport.map(sceneLabel)].map(k=>'<span>'+esc(k)+'</span>').join('')}</div>`;
 const sources=b.sources.map(s=>'<p>'+ext(s[1],s[0])+'</p>').join('');
 const company=b.lite?
  `<p>${esc(isRetailer(b)?'渠道档案':isBrandGroup(b)?'集团档案':b.tier)}。${data.length?'报表所在地可能与起源地不同。':''}</p>${LIB?btn('查所有报告','papers'):''}`:
  `<h3>${esc(b.company||'暂未确认')}</h3><p>${esc(b.relation)}</p>${aff.length?'<h4>共用披露报表</h4><div class="row wrap">'+aff.map(v=>linkB(v.id,'tag')).join('')+'</div>':''}${data.map(z=>`<div class="summary"><small>${esc(z.label)} · ${esc(z.scope)}</small>${latestRevenue(z)}　${btn('查看财务','detail','finance','text')}</div>`).join('')}`;
 const aside=`<aside>${parallelBrands(b)}<section class="panel side od-archive-info">${tags}${company}${sources?`<details><summary>档案来源 · ${b.sources.length}</summary>${sources}${b.asof?'<small>档案核查　'+esc(b.asof)+'</small>':''}</details>`:''}</section></aside>`;
 return profileHead+(brief?profileShortcuts(b,e,hasHistory,papers)+profileContext(b):'')+`<div class="profgrid od-archive"><div class="panel">${tabbar}${main}${brief?edition:''}</div>${aside}</div>`
}
const years=[2021,2022,2023,2024,2025],metrics={rev:'营业收入',net:'净利润',yoy:'收入增速',margin:'净利率',inventory:'期末库存'},colors=['#007c6a','#3166a5','#bc552c','#8356a4'];
function val(z,k,j){if(k==='margin')return z.id!=='blackdiamond'&&num(z.net[j])&&z.rev[j]>0?z.net[j]/z.rev[j]:null;return k==='yoy'?yoy(z.native?{rev:z.native.rev,skip:z.skip}:z,j):z[k]?.[j]??null}
const fmt=(v,k)=>['yoy','margin'].includes(k)?pct(v):money(v);
function fiscalLabel(z,j){return z.fiscalLabels?.[j]||''}
function hasPeriod(z,j){return ['rev','net','inventory','grossProfit','ebit'].some(q=>num(z[q]?.[j]))}
function endLabel(z,j){
 const v=z.ends?.[j];
 return v?(v.length===7?v+'（月）':v):hasPeriod(z,j)?'截止日待核':'未收录'
}
function fiscalStamp(z,j){
 return [fiscalLabel(z,j)||('原表 '+years[j]),endLabel(z,j)].join(' · ')
}

const financeCurrency={EUR:'欧元',USD:'美元',JPY:'日元',GBP:'英镑',NOK:'挪威克朗',SEK:'瑞典克朗',DKK:'丹麦克朗',CHF:'瑞士法郎',ISK:'冰岛克朗',CNY:'人民币'},
 financeValueKeys={rev:'营业收入',net:'净利润',inventory:'期末库存',ebit:'营业利润',grossProfit:'毛利额'},
 finCompact=()=>matchMedia('(max-width: 820px)').matches;
function finNative(z,k,j){
 const v=z.native?.[k]?.[j];
 return num(v)?v.toLocaleString('zh-CN',{maximumFractionDigits:9}):'—'
}
function fxPair(ccy,rate){
 return `1 ${financeCurrency[ccy]||ccy}（${ccy}）≈ ${rate.toFixed(6)} 元`
}
function finDataStamp(z,j){
 return [fiscalLabel(z,j)||(!z.ends[j]?'原表 '+years[j]:''),z.ends[j]?'截至 '+endLabel(z,j):endLabel(z,j)].filter(Boolean).join(' · ')
}
function latestPeriod(z){
 for(let j=years.length-1;j>=0;j--)if(hasPeriod(z,j))return j;
 return -1
}
// Latest audited/disclosed annual observation and the fixed trend window are
// different views. Never align an undated statement by assuming a December end.
let selectedEnd='';
function restoreCompare(query=''){
 selectedEnd='';
 const params=new URLSearchParams(query||''),incoming=params.get('ids');
 if(incoming){
  const selection=all(incoming.split(',')).filter(k=>Object.hasOwn(F,k)).slice(0,4);
  L.cmp=selection;persist()
 }
 const end=params.get('end');
 if(end&&/^\d{4}-(0[1-9]|1[012])$/.test(end))selectedEnd=end;
 if(Object.hasOwn(metrics,params.get('metric')))metric=params.get('metric')
}
function syncCompareState(arr){
 const route=new URLSearchParams();
 if(arr.length){
  route.set('ids',arr.map(v=>v.id).join(','));
  if(selectedEnd)route.set('end',selectedEnd);
  route.set('metric',metric)
 }
 const target='#compare'+(route.size?'/'+route.toString().replaceAll('%2C',','):'');
 if(location.hash!==target)history.replaceState(history.state,'',target)
}
function newerYear(z){
 const extra=z.recentYear;
 if(!extra||extra.end<=z.ends.filter(Boolean).sort().at(-1))return null;
 const priorIndex=z.ends.indexOf(extra.prior);
 const values=Object.fromEntries(Object.entries(extra.native).map(([k,v])=>[k,num(v)?v*z.fxRate*100:null]));
 const prior=priorIndex>=0?z.native?.rev[priorIndex]:null;
 return {end:extra.end,stamp:extra.label+' · 截至 '+extra.end,url:extra.url,native:extra.native,supplement:true,...values,
  yoy:prior>0&&num(extra.native.rev)?extra.native.rev/prior-1:null,
  margin:values.rev>0&&num(values.net)?values.net/values.rev:null}
}
function annualRows(z){
 const rows=years.flatMap((year,j)=>{
  if(!hasPeriod(z,j))return [];
  const values=Object.fromEntries(['rev','net','inventory','yoy','margin','grossProfit','ebit'].map(k=>[k,val(z,k,j)]));
  return [{end:z.ends[j],stamp:finDataStamp(z,j),j,estimate:z.estimateYears?.includes(j),...values}]
 });
 const extra=newerYear(z);if(extra)rows.push(extra);
 return rows
}
function latestRevenue(z){
 const entry=annualRows(z).at(-1);
 return !entry?'暂无可用财年':`<b>${entry.estimate&&num(entry.rev)?'约 ':''}${money(entry.rev)}</b>${esc(entry.stamp)} 收入 · 人民币`
}
function endingPicker(arr){
 const counts=new Map();
 for(const z of arr){
  const months=all(annualRows(z).map(r=>r.end?.slice(0,7)).filter(Boolean));
  months.forEach(m=>counts.set(m,(counts.get(m)||0)+1))
 }
 if(!arr.length)selectedEnd='';
 else if(selectedEnd&&!counts.has(selectedEnd))counts.set(selectedEnd,0);
 syncCompareState(arr);
 const opts=[...counts.keys()].sort().reverse().map(m=>`<option value="${m}" ${selectedEnd===m?'selected':''}>${m} · ${counts.get(m)}/${arr.length} 家</option>`).join('');
 return `<div class="periodSelector"><label for="periodSelect">年报截止月</label><select id="periodSelect"><option value="">各自最新收录</option>${opts}</select></div>`
}
doc.addEventListener('change',e=>{
 if(e.target.id==='periodSelect'&&cur==='compare'){selectedEnd=e.target.value;render(true)}
});
function latestStatements(arr,solo=false){
 const selected=solo?'':selectedEnd,dates=new Set();
 let missing=0;
 const rows=arr.map((z,i)=>{
  const entries=annualRows(z),group=selected?entries.filter(v=>v.end?.slice(0,7)===selected):entries.slice(-1);
  const entry=group.length===1?group[0]:null;
  if(!entry)missing++;
  else dates.add(entry.end||null);
  const stamp=entry?entry.stamp:group.length>1?'本月有多份记录，需核对期间':'无匹配年报';
  const line=['rev','yoy','net'].map(k=>{
   const v=entry?.[k],flag=entry?.estimate&&num(v)?'约 ':'';
   return `<div class="finValue"><small>${k==='yoy'?'收入同比':metrics[k]}</small><b class="${k==='rev'?'':cls(v)}">${flag}${fmt(v,k)}</b></div>`
  }).join('');
  const link=entry?.supplement?'　'+ext(entry.url,'决算原文'):'';
  return `<article class="finLine"><div class="finName">${solo?'':`<div><i style="background:${colors[i]}"></i>${btn(esc(z.label),'statement',z.id,'text')}${z.label.endsWith(z.scope)?'':'<small>'+esc(z.scope)+'</small>'}${btn(icon('close',15),'fin',z.id,'finRemove','移出对比 '+z.label)}</div>`}<small>${esc(stamp)}${link}</small></div>${line}</article>`
 }).join('');
 const warning=[
  missing?'所选月份缺报表的主体留空。':'',
  dates.has(null)?'有年报缺少准确截止日，不参加按月筛选。':'',
  dates.size>1?'结账时间不同，需核对实际覆盖期间。':arr.length>1&&!missing?'同月结账仍应核对财年长度。':''
 ].filter(Boolean).join('');
 return `<div class="finLatest${solo?' oneIssuer':''}">${rows}${!solo&&warning?'<small class="finWarn">'+warning+'</small>':''}</div>`
}

function fxInfo(arr){
 const fx=D.financeFx;
 if(!fx)return `<p class="hint">金额按 2025 年末汇率折合人民币。${ext(D.fx,'汇率出处')}</p>`;
 const currencies=all(arr.map(z=>z.ccy)).filter(c=>num(fx.rates[c]));
 return `<details class="finBasis"><summary>人民币折算依据 · ${esc(fx.date)} 汇率</summary>
 <div>${currencies.map(c=>`<div>${esc(fxPair(c,fx.rates[c]))}</div>`).join('')}
 <p>北京时间 ${esc(fx.fetchedAt.slice(0,16).replace('T',' '))} 取数，使用当时已公布的最近一期参考汇率。每个财年用同一汇率，增速按原币计算。</p>
 ${ext(fx.source,'欧洲央行当日原始报价')}<p>每单位外币折合人民币的金额，等于每欧元兑人民币数除以每欧元兑该外币数。</p></div></details>`
}
function finHistory(arr,k=''){
 const hasNative=arr.some(z=>z.native);
 return `<details class="finHistory" ${finCompact()?'':'open'}><summary>原表 2021–2025 · 人民币明细</summary>${numTable(arr,k)}</details>`+
 (hasNative?`<details class="finHistory"><summary>原币金额 · ${esc(all(arr.map(z=>z.ccy)).join(' / '))}</summary>
 ${arr.map(z=>!z.native?'':`<div class="finNative"><b>${esc(z.label)} · 单位为百万${esc(financeCurrency[z.ccy]||z.ccy)}</b>
 <small>${esc(fxPair(z.ccy,z.fxRate))}　${ext(z.online,'原始资料')}</small>${numTable([z],'',true)}${newerYear(z)?'<p>'+esc(z.recentYear.label)+'　'+Object.entries(z.recentYear.native).map(([k,v])=>esc(financeValueKeys[k])+' '+v.toLocaleString('zh-CN')).join(' · ')+'　'+ext(z.recentYear.url,'决算原文')+'</p>':''}</div>`).join('')}</details>`:'')
}
function exportStatements(){
 const fields=Object.keys(financeValueKeys);
 const headers=['报表名称','披露主体','范围','原表年度','公司财年','截止日或月','截止日依据','收入(万元)','收入同比(%)','净利润(万元)','净利率(%)','库存(万元)','营业利润(万元)','毛利额(万元)','原币代码','币种',...fields.map(k=>financeValueKeys[k]+'(原币百万)'),'折人民币汇率(元/原币)','汇率日','取数时间(北京时间)','汇率来源','原文','说明','约数标记'];
 const data=L.cmp.filter(k=>F[k]).flatMap(i=>years.map((year,j)=>{
  const z=F[i],v=['rev','yoy','net','margin','inventory','ebit','grossProfit'].map(k=>{
   const x=val(z,k,j);
   return num(x)?(x*(['margin','yoy'].includes(k)?100:1)).toFixed(6):''
  });
  return [z.label,z.entity,z.scope,year,fiscalLabel(z,j),endLabel(z,j),z.endRefs.join(' '),...v,z.ccy,financeCurrency[z.ccy],...fields.map(k=>z.native?.[k]?.[j]??''),z.fxRate,z.fxDate,z.fxFetchedAt,z.fxSource,z.online,z.sco,z.estimateYears?.includes(j)?'约':'']
 }));
 for(const id of L.cmp){
  const z=F[id];if(!z)continue;
  const latest=newerYear(z);
  if(!latest)continue;
  const values=['rev','yoy','net','margin','inventory','ebit','grossProfit'].map(k=>num(latest[k])?(latest[k]*(['margin','yoy'].includes(k)?100:1)).toFixed(6):'');
  data.push([z.label,z.entity,z.scope,'对比期外',z.recentYear.label,latest.end,latest.url,...values,z.ccy,financeCurrency[z.ccy],...fields.map(k=>latest.native[k]??''),z.fxRate,z.fxDate,z.fxFetchedAt,z.fxSource,latest.url,z.sco,''])
 }
 return csv('财务对比_人民币万元_'+(D.financeFx?.date||date),[headers,...data])
}
function chartSeries(arr,k,mode='auto'){
 const data=arr.flatMap(z=>years.map((_,j)=>({v:val(z,k,j),d:z.ends[j]}))).filter(a=>num(a.v));
 if(!data.length)return none('这项指标未收录','换一个指标查看。');
 const dated=data.filter(a=>a.d?.length===10).map(a=>Date.parse(a.d)),missing=data.length-dated.length;
 const exact=dated.length>0&&mode!=='labels';
 const note=exact?(missing?'仅绘制已核到日的记录，另 '+missing+' 个数值见下表。':'横轴按实际截止日排列。'):(missing?missing+' 个点未核到日，按原表年度展示。':'原表同一栏可能对应不同结账日。');
 return `<div class="timechart" data-ids="${arr.map(z=>z.id).join(',')}" data-measure="${k}"><div class="axisrow">${dated.length?tabs('timeAxis',[['dates','按截止日'],['labels','按原表年度']],exact?'dates':'labels'):''}<small>${note}</small></div>${plotFinancial(arr,k,exact,dated)}</div>`
}
function plotFinancial(arr,k,exact,dated){
 const shown=(z,j)=>j>=0&&num(val(z,k,j))&&(!exact||z.ends[j]?.length===10);
 const vals=arr.flatMap(z=>years.map((_,j)=>shown(z,j)?val(z,k,j):null)).filter(num);
 const perc=['yoy','margin'].includes(k),unit=perc?.01:Math.max(...vals.map(v=>Math.abs(v)))>=10000?10000:1;
 let max=Math.max(0,...vals),min=Math.min(0,...vals);
 let span=(max-min||unit)/4,mag=Math.pow(10,Math.floor(Math.log10(span))),inc=mag*[1,1.5,2,2.5,3,4,5,6,8,10].find(i=>mag*i>=span);
 max=Math.ceil(max/inc)*inc;min=Math.floor(min/inc)*inc;if(max===min)max+=inc;
 const w=innerWidth<650?342:680,h=250,l=56,r=w-34,y=n=>h-36-181*(n-min)/(max-min);
 const first=Math.min(...dated),last=Math.max(...dated);
 const xx=t=>first===last?(l+r)/2:l+(r-l)*(t-first)/(last-first);
 const x=(z,j)=>exact?xx(Date.parse(z.ends[j])):l+(r-l)*j/4;
 const grid=(a,v)=>`<text x="${a}" y="238" text-anchor="middle">${v}</text>`;
 let svg=`<div class="graph"><small>${metrics[k]}　·　${perc?'百分比':unit===1?'人民币万元':'人民币亿元'}</small><svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${metrics[k]}，下表有完整日期和数值">`;
 for(let n=min;n<=max+.000001*inc;n+=inc)svg+=`<path d="M${l} ${y(n)}H${r}" stroke="${Math.abs(n)<.0001?'#82a6a1':'#e1e9e8'}"/><text x="${l-8}" y="${y(n)+4}" text-anchor="end">${+(n/unit).toFixed(2)}${perc?'%':''}</text>`;
 if(exact){
  const ticks=[...new Set(dated)].sort((a,b)=>a-b);
  let prior=-999;
  for(const t of ticks){
   const a=xx(t);
   if(t!==last&&(a-prior<55||xx(last)-a<55))continue;
   const dateText=new Date(t).toISOString().slice(0,7).replace('-','.');
   svg+=grid(a,dateText);prior=a
  }
 }else years.forEach((v,j)=>svg+=grid(x(null,j),v));
 arr.forEach((z,i)=>years.forEach((yr,j)=>{
   if(!shown(z,j))return;
   const v=val(z,k,j),desc=esc(z.label+' · '+fiscalStamp(z,j)+' · '+(z.estimateYears?.includes(j)?'约 ':'')+fmt(v,k)+(num(z.native?.[k]?.[j])?' · '+finNative(z,k,j)+' 百万 '+z.ccy:''));
   if(shown(z,j-1)&&!z.skip?.includes(j))svg+=`<path d="M${x(z,j-1)} ${y(val(z,k,j-1))}L${x(z,j)} ${y(v)}" stroke="${colors[i]}" stroke-width="2.5" fill="none"/>`;
   svg+=`<circle tabindex="0" aria-label="${desc}" cx="${x(z,j)}" cy="${y(v)}" r="5.1" fill="${colors[i]}" stroke="white" stroke-width="1.7"><title>${desc}</title></circle>`
 }));
 return svg+'</svg><div class="legend row wrap">'+arr.map((z,i)=>`<span style="color:${colors[i]}">● ${esc(z.label)}${exact&&!years.some((_,j)=>shown(z,j))?'（无精确日）':''}</span>`).join('')+'</div><output>点选图上的数据查看财年、截止日和数值</output></div>'
}
for(const t of ['focusin','pointerover','click'])doc.addEventListener(t,e=>{
 const circ=e.target.closest('.timechart circle[aria-label]');
 if(circ)circ.closest('.graph').querySelector('output').textContent=circ.getAttribute('aria-label')
});
function endCell(z,j){return `<small class="endday">${esc(fiscalLabel(z,j))}${fiscalLabel(z,j)?'<br>':''}${esc(endLabel(z,j))}</small>`}

function numTable(arr,k='',raw=false){
 const single=arr[0],list=k?arr:raw?Object.keys(financeValueKeys):[...Object.keys(metrics),'ebit','grossProfit'];
 const rows=list.filter(a=>k||a==='rev'||a==='net'||years.some((_,j)=>num(val(single,a,j))));
 return `<div class="scroll" tabindex="0" role="region" aria-label="五年数据，可横向滚动"><table class="fytable"><thead><tr><th scope="col">${k?'披露主体':raw?'百万 '+esc(single.ccy):'人民币'}<small>原表年度 →</small></th>${years.map((v,j)=>`<th scope="col">${v}${k?'':endCell(single,j)}</th>`).join('')}</tr></thead><tbody>${rows.map(a=>{
  let z=k?a:single,m=k||a;
  return `<tr><td>${k?btn(esc(z.label),'statement',z.id,'text'):metrics[m]||financeValueKeys[m]}</td>${years.map((_,j)=>{
   const v=val(z,m,j);
   return `<td class="${['net','margin','yoy','ebit'].includes(m)?cls(v):''}">${z.estimateYears?.includes(j)&&num(v)?'约 ':''}${raw?finNative(z,m,j):fmt(v,m)}${k?endCell(z,j):''}</td>`
  }).join('')}</tr>`
 }).join('')}</tbody></table></div>`
}
function fbutton(z){return btn(L.cmp.includes(z.id)?'移出对比':'＋ 加入对比','fin',z.id,L.cmp.includes(z.id)?'chip':'soft')}
function financePanel(z){
 return `<section class="section finReport"><div class="row wrap"><h2>${esc(z.label)}</h2><span class="badge">${esc(z.scope)}</span><span class="sp"></span>${fbutton(z)}<a class="soft" href="#compare">去对比 →</a></div>
 <p class="finEntity">${esc(z.entity)} · 最近收录年报（人民币）</p>${latestStatements([z],true)}${fxInfo([z])}
 <p>${esc(z.sco)}</p>${z.qual?'<p class="finScope">'+esc(z.qual)+'</p>':''}
 ${D.notices[z.id]?'<div class="notice"><b>对比期之后的披露</b><p>'+esc(D.notices[z.id][0])+' '+ext(D.notices[z.id][1],'查看出处')+'</p></div>':''}
 <h3 class="annualCaption">历史对比期 · 原表 2021–2025</h3>${chartSeries([z],z.rev.some(num)?'rev':'net')}${finHistory([z])}
 <p class="finScope">${esc(z.endNote||'实际年结日未核实。')} ${z.skip?.length?'不连续期间不计算同比。':''} ${z.estimateYears?.length?'按约数列示的财年　'+esc(z.estimateYears.map(i=>years[i]).join('、')):''}</p>
 ${z.endRefs.length?'<details><summary>核对财年与截止日</summary>'+z.endRefs.map((u,i)=>'<p>'+ext(u,(i+1)+'　'+new URL(u).hostname)+'</p>').join('')+'</details>':''}
 <details><summary>原始资料 · ${z.refs.length} 条</summary>${z.refs.map((u,i)=>'<p>'+ext(u,(i+1)+'　'+new URL(u).hostname)+'</p>').join('')}</details></section>`
}
function compare(){
 const arr=L.cmp.map(k=>F[k]).filter(Boolean);
 const choosePeriod=endingPicker(arr);
 const h=heading('财务对比','最多选 4 家。按原币算增速，金额折为人民币。',`<a class="soft" href="./europeandata/index.html">欧洲财务地图 ${icon('out')}</a>`+(arr.length?btn(icon('download')+' 导出全部年度','exportFin'):''));
 const panel=`<section class="panel pick"><div class="sec"><h2>选报表 · ${Object.keys(F).length}</h2><input class="in" type="search" placeholder="搜品牌或公司" aria-label="查找财务主体" id="finQ"></div><div id="picker">${picker('')}</div></section>`;
 const empty=none('选择报表，查看五年变化','搜品牌或公司，也可以直接看一个例子。',btn('对比 SCARPA、CRISPI 和 La Sportiva','example','','solid'));
 const selected=!arr.length?empty:`<div class="sec row wrap"><h2>${selectedEnd?selectedEnd+' 年报':'最新收录年报'} <small>人民币</small></h2><span class="sp"></span><button class="finOpen soft" type="button" data-choose-fin>${arr.length===4?'换公司':'＋ 选公司'}</button>${btn('清空','clearcmp','','text')}</div>
 ${choosePeriod}${latestStatements(arr)}${fxInfo(arr)}
 ${arr.some(z=>D.notices[z.id])?'<div class="notice"><b>对比期之后的披露</b>'+arr.filter(z=>D.notices[z.id]).map(z=>'<p>'+esc(z.label)+' · '+esc(D.notices[z.id][0])+' '+ext(D.notices[z.id][1],'核对原文')+'</p>').join('')+'</div>':''}
 <div class="finTrend"><h3>历史对比期 · 原表 2021–2025</h3>${tabs('metric',Object.entries(metrics),metric)}</div>
 ${chartSeries(arr,metric)}${finHistory(arr,metric)}
 <details class="finHistory finLimits"><summary>核对各家报表范围</summary>${arr.map(z=>`<p>${btn(esc(z.label),'statement',z.id,'text')}　${esc(z.sco)}</p>`).join('')}</details>
 <div class="hint">集团和子公司可能重复，不可相加。破折号表示未披露、未收录或不可比。</div>`;
 return h+`<div class="cmpgrid${arr.length?' comparing':''}">${panel}<section class="panel showFin">${selected}</section></div>`
}
// Reuse the same searchable list in the mobile sheet and the desktop sidebar.
doc.addEventListener('click',e=>{
 if(cur!=='compare')return;
 if(e.target.closest('[data-choose-fin]')){
  const host=doc.querySelector('.cmpgrid'),panel=host.querySelector('.pick');
  const sheet=doc.createElement('dialog');
  sheet.className='finSheet';
  sheet.innerHTML=`<div class="dlgHead"><h2>已选 ${L.cmp.length} / 4</h2><button class="text" type="button" data-fin-dismiss>完成</button></div>`;
  sheet.append(panel);host.append(sheet);
  const restore=()=>{if(sheet.isConnected){host.prepend(panel);sheet.remove()}};
  sheet.addEventListener('close',restore,{once:true});
  sheet.addEventListener('click',t=>{
   if(t.target===sheet||t.target.closest('[data-fin-dismiss]'))sheet.close();
   if(t.target.closest('[data-act="fin"],a')){
    sheet.close();restore()
   }
  });
  sheet.showModal();$('finQ').focus();$('finQ').select();
 }
 if(finCompact()&&e.target.closest('.cmpgrid [data-act="fin"],.cmpgrid [data-act="example"]')){
  requestAnimationFrame(()=>scrollTo(0,0))
 }
});
function picker(word){
 const q=norm(word);
 // Only an issuer or one of its linked brands can match a statement. Mentions in news don't establish ownership.
 const exact=q?B.filter(b=>[b.name,b.id].some(s=>norm(s)===q)):[];
 const match=exact.length?exact:q?B.filter(b=>[b.name,b.id,b.alias,b.company].filter(Boolean).some(s=>norm(s).includes(q))):[];
 const paired=exact.length?B.filter(g=>g.monitorAs&&exact.some(b=>b.id===g.monitorAs)):[];
 const hits=match.concat(paired).flatMap(b=>b.finance);
 if(exact.length&&!hits.length&&!match.some(b=>brandSale(b.id))){
  return none('未关联可比年报','不能用名称相近的公司代替该品牌。')+exact.map(b=>'<a class="optrow" href="#brand/'+b.id+(financeCount(b.id)?'/finance':'')+'">'+esc(b.name)+' · 查看档案 →</a>').join('');
 }
 const refs=match.filter(b=>brandSale(b.id)).map(b=>'<a class="optrow" href="#brand/'+b.id+'/finance"><div><b>'+esc(b.name)+' · 品牌销售额</b><small>查看单年披露，未列入集团对比</small></div> →</a>').join('');
 return refs+Object.values(F).filter(z=>!q||hits.includes(z.id)||!exact.length&&[z.label,z.entity].some(s=>norm(s).includes(q))).sort((a,b)=>a.label.localeCompare(b.label,'en')).map(z=>`<button data-act="fin" data-v="${z.id}" class="optrow ${L.cmp.includes(z.id)?'picked':''}" aria-pressed="${L.cmp.includes(z.id)}"><div><b>${esc(z.label)}</b><small>${esc(z.scope)} · ${esc(B.filter(b=>b.finance.includes(z.id)).map(b=>b.name).join(' / '))}</small></div><span>${L.cmp.includes(z.id)?'✓':'＋'}</span></button>`).join('')||none('暂无相应报表','试试别名，或查欧洲财务地图。')}


function favorites(){return `<div class="favHead"><h1>我的关注</h1><details><summary>管理偏好</summary><div>仅保存在当前浏览器。${btn('导出偏好','exportFav')}${btn('导入偏好','importFav')}<input type="file" accept="application/json" id="file" hidden></div></details></div>`+`<div class="homeGrid"><section class="panel favMain">${attentionRows(5)}${researchUpdates()}${followedChecks(true)}<div class="sec row"><h2>关注动态</h2><small>${E.filter(hit).length} 条记录</small></div>${E.filter(hit).map(e=>eventCard(e)).join('')||none('暂无匹配动态','点击品牌旁的收藏图标，或在新闻下追踪后续。','<a class="solid" href="#find">选择品牌 →</a>')}</section><aside>
<section class="side panel"><h2>关注品牌与集团 · ${L.stars.length}</h2>${L.stars.map(i=>'<div class="row watchRow">'+linkB(i)+'<span class="sp"></span>'+star(i)+'</div>').join('')||'<p>当前没有关注。</p>'}<a class="text" href="#find">＋ 添加关注</a></section>
<section class="side panel"><h2>跟踪问题</h2>${L.questions.map(t=>{let a=E.filter(e=>track(e)===t);return `<div class="row watchRow">${btn(esc(t)+' · '+a.length,'event',a[0]?.id,'text')}<span class="sp"></span>${btn('取消','unwatch',t,'text')}</div>`}).join('')||'<p>追踪同一事件的后续。没有专门事件名时，按首个品牌和消息类别跟踪。</p>'}</section><section class="side panel"><h2>保存的筛选</h2>
${L.saved.map((z,i)=>`<div class="row watchRow">${btn(esc(z.label),'restore',i,'text')}<span class="sp"></span>${btn('删除','delete',i,'text')}</div>`).join('')||'<p>在“找品牌”中设置条件后保存。</p>'}</section></aside></div>`}
const localPdfs=[];
function archiveRows(query=''){let r=localPdfs.filter(d=>norm(d.text+d.date+d.file+d.ids.join(' ')).includes(norm(query)));return `<p class="sub">匹配 ${r.length} 份。按关键词定位原文件，候选提及不计入已核实事件。</p>`+r.map(d=>`<div class="point"><time>${esc(d.date)}</time><div>${d.where?ext(d.where,d.file):esc(d.file)}<p>${esc(d.text)}</p></div></div>`).join('')}
function status(){
let b=D.brief,labels={news:'新闻订阅源',industry:'行业数据来源',finance:'财报入口',market:'渠道页面',product:'产品页面',history:'品牌资料',direct:'公告与渠道直查',column:'品牌与母公司网站 · 文章链接'};
dialog('数据来源与更新',`<h3>已收录 ${B.filter(b=>b.type==='品牌').length} 个品牌及渠道、${B.filter(isBrandGroup).length} 家多品牌集团、${E.length} 条事件</h3>${scopeText()}<p>网页整理于 ${esc(D.time.replace('T',' '))} 北京时间。简报按原记录归档，网上原文单独保留。重点信息按影响排序，不按转载量计分。</p>
${searchReadout()}${LIB?'<h3>本地简报</h3>'+runSummary():''}${b?.offline?'历史目录暂不可用，沿用上次索引。':''}
${localPdfs.length?btn('查历史简报','archive'):''}
<h3>主类和使用场景</h3><p>每个品牌按主要业务归入一个主类，产品线可跨品类。场景可多选，同一品牌只计一次。主类依据公开产品线和经营方式整理，不代表各业务的收入占比。</p><h3>外部来源自动检查</h3>
<p>下列数字是脚本成功读到的页面或订阅请求数，并非品牌覆盖率。访问失败时会保留原资料。官网栏目按识别到站内文章链接的页面数计算，不代表新增新闻数。订阅、原文核对与既有简报分别记录。</p>
${Object.entries(D.checks).filter(([k])=>k!=='news'||!D.checks.news.engines).map(([k,c])=>`<details><summary>${labels[k]||k}　${c.passed} / ${c.requests}　·　${c.at.slice(0,16).replace('T',' ')}</summary><p>${c.miss?.length?'本轮未读到相关页面　'+esc(c.miss.map(i=>brand(i)||F[i]?.label||i).join('、')):c.passed===c.requests?'本轮入口均可读取。':'部分入口未能自动读取，保留上次核对的资料。'} </p></details>`).join('')}
<h3>更新节奏</h3><p>新闻每日更新。每天回看 72 小时，周一延长至 14 天。月初工作日检查财务目录及产品，季度核渠道，半年核起源与沿革。财报与股权变动需要先核对主体、日期及口径。</p>
<h3>财务直读补查</h3><p>上次逐页补查于 ${D.follow.at}，以下页面通过公开网页另行读取。这只表示页面可查看，不代表数字已更新或找到新年报。</p><div class="row wrap">${Object.entries(D.follow.sources||{}).map(([k,u])=>ext(u,F[k]?.label||k)).join(" ")}</div><h3>财务与地理口径</h3><p>主站对照期为 2021–2025。金额折人民币，超过一亿元显示亿元。品牌、公司、集团和分部注明范围。LOWA 的 2025 年数字已按公司公告归入集团，原版仍保留历史分类。地图的起源地和营业证据分别统计，不代表独家代理。</p>
<p>${ext('https://www.naturalearthdata.com/','Natural Earth')}　${ext('https://threejs.org/','Three.js')}　${ext(D.financeFx?.source||D.fx,'欧洲央行 · 财务折算')+'　'+ext(D.fx,'商品历史折算')}</p>`)}
function csv(title,rows){download(title+'.csv','\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/^[=+@]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')}
function download(name,v,mime){let a=doc.createElement('a'),u=URL.createObjectURL(new Blob([v],{type:mime}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
let previous='news',lastY=0;
function act(a,v=''){
 if(window.odFinancial&&(a==='fin'||a==='example')){
  const ids=a==='fin'?[v]:['107','108','103'];
  if(!window.odFinancial(ids,()=>act(a,v)))return
 }
if(['geo','country','result','clearword','reset','restore','jump'].includes(a))maxVisible=8;
switch(a){
case 'editionChanges':return editionChanges();
case 'goEvent':return jumpToEvent(v);
case 'watchResearch':return watchResearch(v);
case 'entity':return entityPanel(v);
case 'followLens':return trackLensAction(v);
case 'copyNote':return copyResearch(v);
case 'expand':maxVisible=innerWidth<=820?maxVisible+24:99999;break;
case 'papers':return showPapers();
case 'paper':return onePaper(v);
case 'page':return readPage(...v.split(','));
case 'docback':return v==='file'?onePaper(openDoc):showPapers();
case 'progress':applyNewsRoute('updates');syncNewsRoute();break;
case 'close':M.close();return;
case 'productMarket':productMarket=v;break;
case 'status':return status();
case 'event':return eventPanel(v);
case 'copyStory':{
 const u=location.href.split('#')[0]+'#story/'+encodeURIComponent(v);
 const h=M.querySelector('[data-act=copyStory]');
 const show=()=>{if(h&&h.isConnected){const n=doc.createElement('input');n.value=u;n.readOnly=true;n.className='in';n.setAttribute('aria-label','消息链接');h.replaceWith(n);n.select()}};
 if(!navigator.clipboard)return show();
 navigator.clipboard.writeText(u).then(()=>{if(h)h.textContent='链接已复制'}).catch(show);return
}
case 'peek':return peek(v);
case 'statement':return dialog('披露口径与五年财务',financePanel(F[v]));
case 'archive':return dialog('历史舆情简报 · '+localPdfs.length+' 份','<input class="in" id="pdfQ" type="search" placeholder="搜品牌、主题或日期，如 2026-12" aria-label="查简报"><div id="arc">'+archiveRows()+'</div>');
case 'photo':{let [i,j]=v.split(','),p=byId[i].products[j];return dialog(p[0],`<img class="photo" src="${esc(D.photos[p[2]])}" referrerpolicy="no-referrer" alt="如品牌网站无法加载，请打开下方商品原页"><p>${ext(p[2],'查看商品原页')}　图片由品牌原站提供</p>`)}
case 'read':L.read=toggle(L.read,v);break;
case 'readall':L.seen=effectiveTime();L.snapshot=E.map(e=>e.id);if(range==='since')range='7';syncNewsRoute();notice('已保存阅读起点，下次可直接查看新增');break;
case 'watch':{let t=track(E.find(q=>q.id===v));L.questions=toggle(L.questions,t);persist();if(M.open)M.close();notice(L.questions.includes(t)?'正在跟踪 '+t:'已取消跟踪');break}
case 'unwatch':L.questions=toggle(L.questions,v);break;
case 'star':L.stars=toggle(L.stars,v);if(M.open){persist();peek(v)}break;
case 'compact':compact=v==='grid';break;
case 'more':nextN+=15;break;
case 'newsFilters':{
 newsFiltersOpen=!newsFiltersOpen;
 const t=doc.querySelector('.filterNews');
 t.setAttribute('aria-expanded',String(newsFiltersOpen));
 t.lastElementChild.textContent=newsFiltersOpen?'⌃':'⌄';
 $('newsFilterBox').hidden=!newsFiltersOpen;return
}
case 'newsMode':
 if(v!=='signals'&&kind.startsWith('signal:'))kind='';
 if(v==='faces'){range='all';newsState='';newsFiltersOpen=false}
 else if(newsMode==='faces')range='7';
 newsMode=v;nextN=15;syncNewsRoute();break;
case 'clearNews':
case 'resetNews':
 dateMode='all';range=a==='resetNews'||newsMode==='faces'?'all':'7';newsState=area=kind=kw='';nextN=15;syncNewsRoute();break;
case 'save':{let label=[flt.word,flt.omit&&('不含 '+brand(flt.omit)),flt.collection==='all'?'全库':flt.collection==='cohort'?'欧洲可比样本':flt.collection==='study'?'研究':flt.collection==='events'?'有动态':'专题',flt.channel,flt.geo==='origin'?'起源地':flt.geo==='filing'?'报表所在地':'渠道',flt.country,flt.cat,flt.legacy,scenes().map(sceneLabel).join(flt.join==='all'?' 且 ':' 或 '),flt.fin&&doc.querySelector('[data-k="fin"]').selectedOptions[0].text,flt.type,flt.only&&doc.querySelector('[data-k="only"]').selectedOptions[0].text].filter(Boolean).join(' · ');L.saved=[{label,f:{...flt}},...L.saved.filter(z=>JSON.stringify(z.f)!==JSON.stringify(flt))];notice('条件已保存到我的关注');break}
case 'restore':flt=restoreSelection(L.saved[+v].f);wide=false;if(flt.country)AtlasMap.center(flt.country);location.hash='find';return;
case 'delete':L.saved.splice(+v,1);break;
case 'geo':flt.geo=v;break;
case 'join':flt.join=v;maxVisible=8;break;
case 'clearLegacy':flt.legacy='';break;
case 'clearScenes':flt.sport='';flt.join='any';maxVisible=8;break;
case 'removeScene':flt.sport=scenes().filter(s=>s!==v).join('|');if(scenes().length<2)flt.join='any';maxVisible=8;break;
case 'jump':flt={...defaults(),country:v};wide=false;AtlasMap.center(v);location.hash='find';return;
case 'orb':flt=defaults();mode='globe';mapMobile=true;wide=false;AtlasMap.center();location.hash='find';return;
case 'country':flt.country=flt.country===v?'':v;break;
case 'mapmode':mode=v;if(v==='globe')AtlasMap.center(flt.country);break;
case 'togglemap':if(innerWidth<=820)mapMobile=!mapMobile;else wide=!wide;break;
case 'reset':keepExtra=false;if($('advanceFind'))$('advanceFind').open=false;flt=defaults();wide=false;AtlasMap.center();break;
case 'result':flt={...defaults(),word:$('q').value.trim()};$('suggest').hidden=true;$('q').blur();if(cur!=='find'){location.hash='find';return}break;
case 'peers':return choosePeer(v);
case 'clearOmit':flt.omit='';break;
case 'clearword':flt.word='';$('q').value='';break;
case 'detail':detail=profilePane(byId[loc],v);studyFilter=studyText='';if(cur==='brand')history.replaceState(history.state,'','#brand/'+loc+(detail==='overview'?'':'/'+detail));break;
case 'calYear':monthYear=v;monthPick='';break;
case 'calMonth':monthYear=v.slice(0,4);monthPick=monthPick===v?'':v;break;
case 'pricePlace':priceGeoType=v;priceGeo='';break;
case 'priceHit':return priceDetails(v);
case 'scope':return dialog('动态收录说明',scopeText());
case 'groupAll':period='all';subkind=v;break;
case 'period':period=v;break;
case 'historyAll':period='all';subkind='';break;
case 'financialNews':period='all';subkind='财务';detail='events';break;
case 'back':if(history.state?.local)history.back();else location.hash=previous;return;
case 'fin':if(L.cmp.length>=4&&!L.cmp.includes(v)){if(M.open)M.close();notice('最多比较四个主体，请先取消一个');return}L.cmp=toggle(L.cmp,v);persist();if(M.open&&M.querySelector('.section'))dialog('披露口径与五年财务',financePanel(F[v]));break;
case 'metric':metric=v;break;
case 'example':L.cmp=['107','108','103'];metric='rev';break;
case 'clearcmp':L.cmp=[];break;
case 'exportFin':if(!L.cmp.length)return notice('请先选择对比主体');return exportStatements();
case 'exportNews':if(newsMode==='faces')return exportFaces();return csv('品牌动态_'+date,[['时间','日期依据','来源类型','品牌','类型','新闻内容简介','说明','页面相关链接','简报'],...feed().map(e=>[e.date,e.basis,evidenceLabel[e.confidence]||e.by,e.ids.map(brand).join(' / '),e.kind,e.title,e.summary,e.links.join(' '),(e.refs||[]).map(r=>r.file).join(' ')])]);
case 'exportList':return csv('品牌名单',[['品牌或集团','财务筛选依据','起源','地区渠道证据','主营品类','适用场景','简介','关联主体','原文'],...B.filter(b=>matches(b)).map(b=>[b.name,hitReports(b),b.origin,all(b.market.map(r=>r[0])).join(' '),b.category,b.sport.map(sceneLabel).join('、'),b.intro,b.company,b.sources[0]?.[1]||''])]);
case 'exportFav':return download('OutdoorData收藏.json',JSON.stringify(L),'application/json');
case 'importFav':$('file').click();return
}
persist();render(true)
}
doc.addEventListener('toggle',e=>{if(e.target.id==='advanceFind'&&e.target.isConnected)keepExtra=e.target.open},true);
function render(keep=false){
 if(keep&&cur==='find'&&$('advanceFind'))keepExtra=$('advanceFind').open;
 let y=keep?scrollY:0,box=$('finQ'),s=box?.value||'',yy=$('picker')?.scrollTop||0,bb=doc.querySelector('.brands')?.scrollTop||0;
 const top=keep&&cur==='news'&&newsFiltersOpen?doc.querySelector('.newsControls')?.getBoundingClientRect().top:null;
 const openLeads=keep&&cur==='news'?new Map([...doc.querySelectorAll('.leadRow')].map(r=>[r.dataset.idea,[r.open,r.querySelector('.leadProof').open]])):null;
 AtlasMap.destroy();$('nav').innerHTML=primaryNav(cur);
 $('app').innerHTML=innerNav(cur)+(cur==='research'?researchPage():cur==='news'?news():cur==='find'?finder():cur==='channels'?channelsPage():cur==='industry'?industryPage():cur==='fav'?favorites():cur==='compare'?compare():profile(byId[loc]));
 if(cur==='news'){
  if(openLeads)for(const row of doc.querySelectorAll('.leadRow')){
   const states=openLeads.get(row.dataset.idea);
   if(states){row.open=states[0];row.querySelector('.leadProof').open=states[1]}
  }
  placeHome();
  if(num(top)){y=scrollY+doc.querySelector('.newsControls').getBoundingClientRect().top-top}
 }
 if(cur==='find'){plot('regionMap');if(keep&&(!localAct||['star','save'].includes(localAct)))doc.querySelector('.brands').scrollTop=bb}
 if(cur==='compare'&&keep&&$('finQ')&&$('picker')){$('finQ').value=s;$('picker').innerHTML=picker(s);$('picker').scrollTop=yy}
 scrollTo(0,y)
}
let localAct='';
M.addEventListener('close',()=>{if(!M.open&&location.hash.startsWith('#story/'))history.replaceState(history.state,'','#news')});
doc.addEventListener('click',e=>{
 if(e.target===M){let r=M.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)M.close()}
 if(e.target.closest('[data-search-retry]')){$('q').focus();requestSearch();return}
 if(!e.target.closest('#search')||e.target.closest('a'))dismissSearch();
 if(e.target.closest('#suggest a'))$('q').blur();
 let b=e.target.closest('[data-act]');
 if(b?.dataset.act==='goEvent'||b?.matches('a.signalSource')){
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault()
 }
 if(b?.dataset.act==='timeAxis'){
  const box=b.closest('.timechart');
  box.outerHTML=chartSeries(box.dataset.ids.split(',').map(k=>F[k]),box.dataset.measure,b.dataset.v);return
 }
 if(b){localAct=b.dataset.act;act(localAct,b.dataset.v);localAct='';return}
 let a=e.target.closest('a[href^="#"]');if(a){if(M.open)M.close();$('q').value='';if(a.hash===location.hash){scrollTo(0,0);route()}else if(a.hash.startsWith('#brand/')){pageScroll[location.hash||'#news']=[scrollY,doc.querySelector('.brands')?.scrollTop||0,cur==='channels'?{limit:chLimit,more:!!doc.querySelector('.od-ch-more[open]')}:null]}}
});
// Chinese input methods can emit both compositionend and a final input.
// Ignore intermediate spelling, including Enter used to pick a character.
let composingSearch=false,commitSearch;
$('q').addEventListener('compositionstart',()=>{
 composingSearch=true;clearTimeout(commitSearch);dismissSearch()
});
$('q').addEventListener('compositionend',()=>{
 composingSearch=false;clearTimeout(commitSearch);
 commitSearch=setTimeout(()=>{if(doc.activeElement===$('q'))requestSearch()},0)
});
doc.addEventListener('input',e=>{let v=e.target.value;switch(e.target.id){case 'q':
 if(!e.isComposing&&!composingSearch){clearTimeout(commitSearch);requestSearch()}
 break;
case 'papersQ':docTerm=v;$('paperList').innerHTML=paperList();break;
case 'researchQ':{studyText=v;let tmp=doc.createElement('div');tmp.innerHTML=researchBox(loc,'study',999);$('researchRows').innerHTML=tmp.querySelector('#researchRows').innerHTML;doc.querySelector('.research h2').textContent=tmp.querySelector('h2').textContent;break}
case 'kw':{
 const oldTop=e.target.getBoundingClientRect().top;
 kw=v;nextN=15;$('feed').innerHTML=cards();$('newsIntro').innerHTML=newsIntro();
 scrollBy(0,e.target.getBoundingClientRect().top-oldTop);
 const count=[kind,area,kw,newsState,dateMode!=='all'].filter(Boolean).length;
 $('activeNewsFilters').textContent=count?' · '+count:'';break
}case 'finQ':$('picker').innerHTML=picker(v);break;case 'pdfQ':$('arc').innerHTML=archiveRows(v);break}});
doc.addEventListener('change',async e=>{
 let k=e.target.dataset.k,v=e.target.value;
 if(e.target.id==='file'){try{let t=JSON.parse(await e.target.files[0].text());if(!['stars','cmp','read','questions','saved'].every(k=>Array.isArray(t[k])))throw Error();
 let saved=t.saved.filter(o=>o&&o.f&&typeof o.label==='string'&&Object.keys(o.f).every(k=>Object.hasOwn(defaults(),k)&&typeof o.f[k]==='string')&&(!o.f.fin||['any','clues','brand','net','company','down','loss','turn','up','profit'].includes(o.f.fin)));
 L={...L,researchReads:{...Object.fromEntries(readerNotes().filter(x=>typeof t.researchReads?.[x.key]==='string').map(x=>[x.key,t.researchReads[x.key]])),...L.researchReads},lenses:all(L.lenses.concat(Array.isArray(t.lenses)?t.lenses.filter(i=>lensByKey(i)):[])),stars:all(L.stars.concat(t.stars.filter(i=>Object.hasOwn(byId,i)))),read:all([...L.read,...t.read.filter(i=>E.some(e=>e.id===i))]),questions:all([...L.questions,...t.questions.filter(q=>E.some(e=>track(e)===q))]),saved:[...L.saved,...saved],cmp:all([...L.cmp,...t.cmp.filter(i=>Object.hasOwn(F,i))]).slice(0,4)};persist();render();notice('已合并收藏')}catch{notice('文件格式不正确')}return}
 if(!k)return;
 if(k==='collection'&&v!=='goout')for(const key of ['magCat','magPartner','magYear','magMin','magMax'])flt[key]='';
 maxVisible=8;if(k==='studyFilter')studyFilter=v;else if(k==='range')range=v;else if(k==='newsState')newsState=v;else if(k==='dateMode')dateMode=v;else if(k==='kind')kind=v;else if(k==='area')area=v;else if(k==='subkind')subkind=v;else if(k==='sport'&&sports.includes(v))flt.sport=all(scenes().concat(v)).join('|');else flt[k]=v;
 if(cur==='news'&&['range','newsState','area','kind','dateMode'].includes(k)){nextN=15;syncNewsRoute()}
 if(k==='country'&&v)AtlasMap.center(v);localAct='filter';render(true);localAct=''
});
doc.addEventListener('keydown',e=>{
 if(e.isComposing||e.keyCode===229||e.target===$('q')&&composingSearch)return;
 if(e.key==='Escape'){clearTimeout(commitSearch);dismissSearch()}if(M.open)return;
 if(e.key==='/'&&!e.target.matches('input,select,textarea')){e.preventDefault();$('q').focus()}
 if(e.target===$('q')&&e.key==='ArrowDown'&&!$('suggest').hidden){e.preventDefault();$('suggest').querySelector('a')?.focus();return}
 if(e.target.closest('#suggest')&&['ArrowDown','ArrowUp','Escape'].includes(e.key)){
  e.preventDefault();const rows=[...$('suggest').querySelectorAll('a')].filter(n=>n.getClientRects().length);
  (e.key==='Escape'?null:rows[rows.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)])?.focus();
  if(e.key==='Escape'||(e.key==='ArrowUp'&&e.target===rows[0]))$('q').focus();
  return
 }
 if(e.target===$('q')&&e.key==='Enter'){e.preventDefault();clearTimeout(commitSearch);requestSearch(true)}
});
function openSearchResult(value){
 const a=search(value),hits=deskResults(value),rank=rankedResults(value);
 if(answersFirst(rank.sorted,hits)){suggest();$('suggest').querySelector('a')?.click();$('q').blur();return}
 if(a.length>1&&a.some(b=>b.monitorAs===norm(value))){suggest();$('suggest').querySelector('a')?.focus();return}
 if(a.length===1||rank.sorted[0]?.score===0){
  const dest=targetFor(a[0],rank.hits.get(a[0].id)?.record);
  dismissSearch();$('q').value='';if(location.hash===dest)route();else location.hash=dest
 }else if(a.length)act('result');else suggest()
}
let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(cur==='news')placeHome();if(cur==='find'&&mode!=='globe')plot('regionMap');if(cur==='compare')render(true)},130)});
M.addEventListener('close',()=>{if(!M.open&&location.hash.startsWith('#story/'))history.replaceState(history.state,'','#news')});
function route(){
 if(window.odRoute&&!window.odRoute(route,flt.word,L.cmp))return;
 if(window.odKeepPosition&&document.body.classList.contains('od-start'))window.odKeepPosition();
 clearTimeout(toastId);$('toast').hidden=true;
 if(M.open)M.close();let [tab,id,pane,zoneName]=location.hash.slice(1).split('/'),last=cur;
 cur=Object.hasOwn(types,tab)?tab:tab==='brand'&&Object.hasOwn(byId,id)?'brand':'news';
 if(cur==='brand'&&pane==='market'&&!isProductBrand(byId[id])){
  pane='overview';history.replaceState(history.state,'','#brand/'+id)
 }
 if(cur==='brand'){if(last!=='brand')previous=last;loc=id;studyFilter=studyText=productMarket='';detail=(pane==='market'||(pane==='products'&&(byId[id].products.length||showMagazineBrand(id)||outerwearFor(id).length||studyRows(id).some(p=>p.cat==='products')))||(pane==='history'&&(byId[id].history.length||studyRows(id).some(p=>p.cat==='history'))))?pane:pane==='finance'?'finance':pane==='study'&&studyRows(id).length?'study':pane==='events'?'events':'overview';period='30';subkind='';if(last!=='brand'&&Object.keys(pageScroll).length)history.replaceState({local:true},'')}
 if(cur==='find'&&last!=='brand'&&last!=='find')keepExtra=false;
 if(cur==='compare')restoreCompare(id);if(cur==='industry')readStatsHash(id);if(cur==='channels'){
  routeChannel(id,last==='brand'?pageScroll[location.hash]?.[2]:null);
  // Keep former company/retail bookmarks useful, including saved filter URLs.
  if(chFilter.only&&byId[chFilter.only]&&!isProductBrand(byId[chFilter.only])){
   history.replaceState(history.state,'','#brand/'+chFilter.only);return route()
  }
  if(['多品渠道店','多品牌集团'].includes(chFilter.cat)){
   flt={...defaults(),cat:chFilter.cat,country:chFilter.geo,word:chFilter.q};history.replaceState(history.state,'','#find');return route()
  }
 }
 monthYear=monthPick='';
 if(tab==='news')applyNewsRoute(id)
 render();
 if(window.odPaint&&document.body.classList.contains('od-start')){
  window.odPaint();
  if(cur==='news')placeHome();
  if(cur==='find')plot('regionMap');
 }
 if(cur==='brand'&&detail==='market'&&zoneName){
 let target=mainMarkets.find(x=>encodeURIComponent(x)===zoneName||x===zoneName);
 if(target)doc.querySelector('[data-zone="'+target+'"]')?.scrollIntoView({block:'center'})
 }
 if(tab==='story'){const story=E.find(z=>z.id===id);if(story)openStory(story);else notice('未找到这条动态，可按品牌查找。')}
 if(last==='brand'&&cur!=='brand'){let [s,t]=pageScroll[location.hash||'#news']||[0,0];scrollTo(0,s);if(cur==='find')doc.querySelector('.brands').scrollTop=t}
}
$('stamp').textContent='本次数据 '+activeStamp()+'　·　北京';$('lens').innerHTML=icon('search',18);$('statusIcon').innerHTML=icon('status',21);window.addEventListener('hashchange',route);route();


