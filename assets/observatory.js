'use strict';
const signalOrder=['代理权','退出','开店','调价'];
function signals(e){return e.signals||[]}
function signalRank(e){return signalOrder.findIndex(k=>signals(e).includes(k))}
function signalList(rows){
 const a=rows.filter(e=>signalRank(e)>=0).sort((x,y)=>signalRank(x)-signalRank(y)||y.date.localeCompare(x.date));
 return '<div class="dailyhint">当前筛选 · 已公布的计划与实际发生的变化一并列出。按代理权、退出、开店、调价排序。</div>'+ (a.length?signalOrder.map((q,i)=>{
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
 return '<div class="chquick">'+[['industry','行业统计'],['actions','品牌动作'],['prices','价格带']].map(([id,t])=>`<a class="${tab===id?'solid':'soft'}" href="#industry/${id==='industry'?'all':id}">${t}</a>`).join('')+'</div>'
}
function actionsPage(){
 return heading('品牌动作','按材料、联名对象、渠道或推广方式反查原始事件。未披露的字段留空。')+sectionTabs('actions')+
 `<div class="row wrap sectorcontrols"><input class="in" id="actionQ" type="search" placeholder="搜品牌、联名对象、材料或动作" aria-label="搜索品牌动作"><select id="actionK" aria-label="限定字段"><option value="">全部字段</option>${Object.entries(fieldsOfAction).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div><div id="actionList">${actionResults('','')}</div>`
}
function actionResults(q,key){
 const a=E.filter(e=>e.action&&(key?e.action[key]&&norm(e.action[key]).includes(norm(q)):norm([e.title,e.ids.map(brand).join(' '),...Object.values(e.action)].join(' ')).includes(norm(q))));
 return `<div class="sectorline"><b>匹配 ${a.length} 条</b>仅列已逐项整理的公开资料</div><div class="actgrid">${a.map(e=>`<article class="panel statcard"><small>${e.date} · ${esc(e.region)} · ${esc(e.kind)}</small><h2>${btn(esc(e.title),'event',e.id,'titlelink')}</h2>${actionNotes(e)}<div class="row wrap">${e.ids.map(i=>linkB(i)).join('')}<span class="sp"></span>${ext(e.links[0],e.by)}</div></article>`).join('')}</div>`
}
const cutoffs=[0,500,1000,1500,2000,3000,5000,Infinity];
let priceCat='',priceGeo='',priceMarket='',priceGeoType='market',priceHit=[];
function priceSamples(){
 return B.flatMap(b=>b.prices.filter(p=>num(p.rmb)).map(p=>({p,b,place:priceGeoType==='market'?p.market:b.origin||'起源待核',name:b.products.find(x=>x[2]===p.url)?.[0]||b.name})))
}
function pricePage(){
 let list=priceSamples(),places=all(list.map(x=>x.place)).sort(),sample=list.filter(x=>(!priceCat||x.b.category===priceCat)&&(!priceGeo||priceGeo===x.place));
 const options=(key,label,ls,v)=>opt(key,label,[['',label],...ls],v).replace('data-k','data-price');
 const data=new Map();priceHit=[];
 for(let row of sample){
  const k=row.place,i=cutoffs.findIndex(n=>n>row.p.rmb)-1;
  if(!data.has(k))data.set(k,Array.from({length:cutoffs.length-1},()=>[]));data.get(k)[i].push(row)
 }
 const band=i=>i===0?'低于 500':i===cutoffs.length-2?'≥ 5,000':cutoffs[i]+'–'+(cutoffs[i+1]-1);
 return heading('价格带','只统计有原始标价的商品。每格为样本数，点数字可查产品、市场、原币价格和链接。')+sectionTabs('prices')+
 `<div class="row wrap sectorcontrols">${tabs('pricePlace',[['market','标价市场'],['origin','品牌起源地']],priceGeoType)}${options('cat','所有主类',productCategories,priceCat)}${options('geo','全部地区',places,priceGeo)}</div>
 <div class="statnote">横轴为人民币元，按 ${ext(D.fx,'2025 年末汇率')}折算后取整。优先用原标价，起售价和税费见明细。空格仅表示暂无样本，不能据此判断当地没有竞争。</div>
 <div class="sectorline"><b>${sample.length} 条样本 · ${all(sample.map(x=>x.b.id)).length} 个品牌或主体</b></div>
 <div class="scroll panel"><table class="pricing"><thead><tr><th>${priceGeoType==='market'?'标价市场':'起源地'}</th>${cutoffs.slice(0,-1).map((_,i)=>'<th>'+band(i)+'</th>').join('')}</tr></thead>
 <tbody>${[...data].sort((a,b)=>b[1].flat().length-a[1].flat().length).map(([k,groups])=>`<tr><td>${esc(k)}</td>${groups.map((a,i)=>`<td>${a.length?btn(a.length,'priceHit',priceHit.push({title:k+' · '+band(i)+' 元',a})-1,'chip'):'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${!sample.length?none('本组合暂无价格样本','请选择其他市场或品类。'):''}`
}
function priceDetails(i){
 const {title,a}=priceHit[i];
 dialog(title,a.slice().sort((a,b)=>a.p.rmb-b.p.rmb).map(({p,b,name})=>`<div class="sample"><h3>${linkB(b.id)}　${esc(name)}</h3><p>约 ${p.rmb.toLocaleString('zh-CN')} 元　·　${esc(p.market)}　·　${esc(p.price)}</p><small>${esc(p.date)}　${esc(p.note)}</small>　${ext(p.url,'商品原页')}</div>`).join(''))
}
document.addEventListener('input',e=>{if(e.target.id==='actionQ')$('actionList').innerHTML=actionResults(e.target.value,$('actionK').value)});
document.addEventListener('change',e=>{if(e.target.id==='actionK')$('actionList').innerHTML=actionResults($('actionQ').value,e.target.value);if(e.target.dataset.price){if(e.target.dataset.price==='cat')priceCat=e.target.value;else priceGeo=e.target.value;render(true)}});

