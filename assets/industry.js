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

