'use strict';
// Search within a single source, or within that source and the brand's own name.
// Joining the raw strings would allow matches crossing unrelated fields.
let discoveryRows, resultCache;
const tokens=s=>String(s||'').normalize('NFKC').split(/[\s、，,；;|]+/).map(norm).filter(Boolean);
const splitQuery=s=>String(s).split(/[、，,;；\n]/).map(x=>x.trim()).filter(x=>norm(x));
const locMatch=(text,t)=>t.length>1&&t.endsWith('系')?text.replaceAll('系列','').includes(t):text.includes(t);
function searchRecords(){
 if(discoveryRows)return discoveryRows;
 return discoveryRows=B.map(b=>{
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
