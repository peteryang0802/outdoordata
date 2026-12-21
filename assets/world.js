/* Map geography: Natural Earth, 1:110m, admin 0. Longitudes and latitudes in hundredths of a degree. */
(function(){
'use strict';
const countries=window.COORD;
let currentCounts={};const names=Object.fromEntries(countries.map(d=>[d[0],d[1]])),R=Math.PI/180,{sin,cos,min,max,sqrt,atan2,asin}=Math;
const clamp=(v,l,h)=>min(h,max(l,v)),initial=()=>({lon:17,lat:45,zoom:1}),source=window.ATLAS_GEO;
const cand=source.filter(p=>names[p[0]]);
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
window.AtlasMap={mount,mini,destroy,center(name){const q=countries.find(p=>p[1]===name);view=q?{lon:q[2],lat:q[3],zoom:1}:initial()}};
})();
