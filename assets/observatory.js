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

