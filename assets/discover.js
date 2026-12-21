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
   for(const [name,txt,u] of b.products){
    const z=b.prices.find(p=>p.url===u);
    add('products',name,txt,...(b.features[u]||[]),z?.market,z?.price)
   }
   for(const e of recent(b.id)){
     add('event',e.title,e.summary,e.region,e.by,e.kind,e.date)
     rows.at(-1).event=e.id;rows.at(-1).when=e.date
   }
   for(const [place,desc,u] of b.market)add('market',place,desc,b.channels.find(v=>v.url===u)?.channel)
   for(const [date,txt] of b.history)add('history',date,txt);
   for(const k of b.finance){const f=F[k];add('finance',f.entity,f.headline||f.sco,f.label,f.readout,f.scope)}
   for(const f of evidenceFor(b.id).facts)add('finance',f.entity,f.metric+' '+f.value,f.note,f.period);
   const topics=[b.category,...b.sport,...b.sport.map(sceneLabel)].filter(Boolean);
   add('overview',b.name,b.intro,b.company,b.relation,b.place,b.origin,b.year,...topics);
   const identity=[b.name,b.id,b.alias,b.company,b.origin].filter(Boolean);
   return {b,names,shortTokens,identity:identity.map(norm),rows}
 })
}
function rankedResults(s){
 if(resultCache?.input===s)return resultCache;
 const groups=splitQuery(s).map(g=>({raw:norm(g),parts:tokens(g)}));
 const hits=new Map(),tiny=t=>/^[a-z0-9]{1,3}$/.test(t);
 for(const {b,names,shortTokens,identity,rows} of searchRecords()){
  let best=Infinity,record=null;
  for(const {raw,parts} of groups){
   const rank=names[0]===raw||names[1]===raw?0:shortTokens.has(raw)?1:names[0].startsWith(raw)&&raw.length>=3?2:!tiny(raw)&&identity.some(t=>t.includes(raw))?3:Infinity;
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
 return '#brand/'+b.id+(r&&r.pane!=='overview'?'/'+r.pane:'')
}
function resultLine(r){
 if(!r)return '';
 const desc=r.pane==='overview'?r.info:r.pane==='market'||r.pane==='history'?r.title+' · '+r.info:r.title;
 return paneName[r.pane]+' · '+desc
}
function suggest(){
 const s=$('q').value.trim(),el=$('suggest');el.hidden=!s;if(!s)return;
 const {sorted:res}=rankedResults(s);
 el.innerHTML='<div class="eyebrow">匹配 '+res.length+' 份档案</div>'+
 res.slice(0,7).map(({b,record:r})=>`<a href="${targetFor(b,r)}"><b>${esc(b.name)}</b><small>${esc(resultLine(r)||[b.origin,b.category||b.type].filter(Boolean).join(' · '))}</small></a>`).join('')+
 (res.length?btn('全部结果与筛选 '+icon('arrow'),'result','','text'):'<p>没有匹配的资料。试试品牌别名、型号或更短的词。</p>')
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
 return `<section class="panel side peerpanel"><h2>同类${esc(b.category)}</h2><p>按使用场景找其他品牌</p><div class="row wrap">${options.map(s=>btn(sceneLabel(s)+' '+icon('arrow',13),'peers',s,'soft')).join('')}</div></section>`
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
 const watching=D.watch?.includes(b.id),intro=watching?'每日检索':'专题收录';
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

