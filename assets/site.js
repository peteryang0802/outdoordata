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


 const n=top.length||!rest.length?0:1;
 return lead+`<div class="sec row"><h2>${top.length?(range==='7'&&top.some(e=>e.date===date)?'今日与近期重点':'重点变化'):'最新收录'}</h2><small>${top.length?'召回优先':'按日期排列'}</small><span class="sp"></span><small>共 ${a.length} 条</small></div>`+
 (!a.length?none(no,range==='today'?'这里按原文发布时间筛选。今天补录的早期消息可在「今日收录」查看。':'可放宽时间和类别，或查看检索缺口。',['today','since'].includes(range)?'<a href="#news/all?period=fresh" class="soft">今日收录</a> <a href="#news/all?period=7" class="soft">近 7 天</a>':btn('清除筛选并看全部时间','resetNews')):'')+
 top.map(e=>eventCard(e,true)).join('')+(n?eventCard(rest[0]):'')+(rest.length&&top.length?'<div class="sec row more"><h2>更多动态</h2><small>按标注日期排列</small></div>':'')+rest.slice(n,nextN).map(e=>eventCard(e)).join('')+(rest.length>nextN?btn('再看 '+Math.min(15,rest.length-nextN)+' 条','more','','soft block'):'')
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
  else {nextN=Math.max(nextN,at+1);box.innerHTML=cards()}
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
 const places=all(['欧洲',...countries,...D.relations.map(r=>r.market),...Object.values(F).map(f=>f.country),...B.map(b=>b.origin)].filter(Boolean));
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
 ${flt.geo==='market'?opt('channel','渠道依据',[['','所有当地资料'],...all(D.relations.map(r=>r.channel))],flt.channel):''}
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
 <div class="brands">${!res.length?none('没有符合条件的品牌','可减少一个条件，或通过顶栏跨地区搜索。',btn('清空筛选','reset')):''}${results.slice(0,maxVisible).map(b=>brandRow(b)).join('')}${res.length>maxVisible?btn('查看全部 '+res.length+' 个结果','expand','','soft block'):''}</div>
 </section></div>`
}
function brandRow(b){
 let last=recent(b.id)[0],k=b.id,m=flt.country&&flt.geo==='market'?uniqueChannels(b).find(r=>marketTest(r.country,flt.country)):null;
 return `<article class="br"><div class="row"><button class="brandname" data-act="peek" data-v="${k}">${esc(b.name)}</button><span class="tiny">${esc(b.origin||b.type)}　/　${esc(b.category||b.tier||b.type)}</span><span class="sp"></span>${star(k)}</div>
 ${resultSource(b)}${flt.fin?'<a class="matched" href="#brand/'+k+'/finance">'+esc(hitReports(b))+'</a>':''}${b.sport.length?'<div class="scopeline">'+b.sport.map(s=>scenes().includes(s)?'<b>'+sceneLabel(s)+'</b>':sceneLabel(s)).join(' · ')+'</div>':''}<button class="readB" data-act="peek"  data-v="${k}">${esc(m?m.country+' · '+m.note:b.intro)}</button><div class="row"><span class="clip">${last?esc(last.date.slice(5)+'　'+excerpt(last)[0]):''}</span><span class="sp"></span>${linkB(k,'detailGo').replace('>'+esc(brand(k))+'<','>查看档案 ↗<')}</div></article>`}
function plot(id,mini=false,attempted=false){
 let el=$(id);if(!el||!el.clientWidth)return;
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
if(['geo','country','result','clearword','reset','restore','jump'].includes(a))maxVisible=8;
switch(a){
case 'editionChanges':return editionChanges();
case 'goEvent':return jumpToEvent(v);
case 'watchResearch':return watchResearch(v);
case 'entity':return entityPanel(v);
case 'followLens':return trackLensAction(v);
case 'copyNote':return copyResearch(v);
case 'expand':maxVisible=99999;break;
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
 if(!e.target.closest('#search')||e.target.closest('a'))$('suggest').hidden=true;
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
doc.addEventListener('input',e=>{let v=e.target.value;switch(e.target.id){case 'q':suggest();break;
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
doc.addEventListener('keydown',e=>{if(e.key==='Escape')$('suggest').hidden=true;if(M.open)return;
 if(e.key==='/'&&!e.target.matches('input,select,textarea')){e.preventDefault();$('q').focus()}
 if(e.target===$('q')&&e.key==='ArrowDown'&&!$('suggest').hidden){e.preventDefault();$('suggest').querySelector('a')?.focus();return}
 if(e.target.closest('#suggest')&&['ArrowDown','ArrowUp','Escape'].includes(e.key)){
  e.preventDefault();const rows=[...$('suggest').querySelectorAll('a')].filter(n=>n.getClientRects().length);
  (e.key==='Escape'?null:rows[rows.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)])?.focus();
  if(e.key==='Escape'||(e.key==='ArrowUp'&&e.target===rows[0]))$('q').focus();
  return
 }
 if(e.target===$('q')&&e.key==='Enter'&&!e.isComposing){e.preventDefault();let a=search(e.target.value);const hits=deskResults(e.target.value);
 if(answersFirst(rankedResults(e.target.value).sorted,hits)){suggest();$('suggest').querySelector('a')?.click();$('q').blur();return}
 if(a.length>1&&a.some(b=>b.monitorAs===norm(e.target.value))){suggest();$('suggest').querySelector('a')?.focus();return}if(a.length===1||rankedResults(e.target.value).sorted[0]?.score===0){
 const dest=targetFor(a[0],rankedResults(e.target.value).hits.get(a[0].id)?.record);$('suggest').hidden=true;$('q').value='';if(location.hash===dest)route();else location.hash=dest
 }else if(a.length)act('result')}
});
let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(cur==='news')placeHome();if(cur==='find'&&mode!=='globe')plot('regionMap');if(cur==='compare')render(true)},130)});
M.addEventListener('close',()=>{if(!M.open&&location.hash.startsWith('#story/'))history.replaceState(history.state,'','#news')});
function route(){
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
 render();if(cur==='brand'&&detail==='market'&&zoneName){
 let target=mainMarkets.find(x=>encodeURIComponent(x)===zoneName||x===zoneName);
 if(target)doc.querySelector('[data-zone="'+target+'"]')?.scrollIntoView({block:'center'})
 }
 if(tab==='story'){const story=E.find(z=>z.id===id);if(story)openStory(story);else notice('未找到这条动态，可按品牌查找。')}
 if(last==='brand'&&cur!=='brand'){let [s,t]=pageScroll[location.hash||'#news']||[0,0];scrollTo(0,s);if(cur==='find')doc.querySelector('.brands').scrollTop=t}
}
$('stamp').textContent='本次数据 '+activeStamp()+'　·　北京';$('lens').innerHTML=icon('search',18);$('statusIcon').innerHTML=icon('status',21);window.addEventListener('hashchange',route);route();

