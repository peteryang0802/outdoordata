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
 const links=topRoute(k)==='research'?[['research','研究判断'],['industry','行业数据'],['compare','财务对比']]:
 ['find','channels'].includes(k)?[['find','品牌与地图'],['channels','渠道关系']]:[];
 return !links.length?'':`<nav class="shelves" aria-label="栏目">${links.map(([id,title])=>`<a href="#${id}" ${k===id?'aria-current="page"':''}>${title}</a>`).join('')}</nav>`
}
function trust(t){return noteStatus(t)||({A:'高',B:'中',C:'待验证'})[t.level]}
function perm(t){return '#research/'+encodeURIComponent(t.key)}
function issueItems(){
 return (D.reading?.picks||[]).map(p=>({t:readerNotes().find(r=>r.key===p.key),event:E.find(e=>e.id===p.event)})).filter(i=>i.t&&i.t.state==='定稿'&&i.t.change!=='推翻')
}
function weeklyList(){
 return (D.reading?.weekly||[]).map(w=>({...w,t:readerNotes().find(r=>r.key===w.key)})).filter(i=>i.t)
}
function todayPanel(){
 const stamp=D.reading?.date||D.time.slice(0,10),today=stamp===date;
 const items=issueItems(),w=weeklyList()[0],clock=D.time.slice(11,16);
 const entry=({t,event},i)=>{
  const label=event?(event.date===stamp&&today?'今日发布':event.date.slice(5))+' · '+t.tag:(t.checked===stamp?(t.tag.includes('季度')?t.tag:'专题解读'):'持续跟踪');
  return `<details class="leadRow" data-idea="${esc(t.key)}"><summary>
    <span class="leadIndex">0${i+1}</span><span><span class="leadMeta">${esc(label)} <span>可信度${trust(t)}</span></span>
    <strong>${esc(t.title)}</strong></span><span class="turn" aria-hidden="true">⌄</span>
   </summary>${noteDetail(t)}</details>`
 };
 const prev=items.length&&items.every(i=>i.t.checked!==stamp&&i.event?.date!==stamp);
 return `<section class="morning" aria-label="本期重点">
 <div class="briefHead"><h1>${today?'今日重点':'最近一期'}</h1><time datetime="${esc(stamp)}">${esc(stamp)} · ${esc(clock)} 北京时间</time></div>
 
 ${prev||!items.length?'<p class="oldBrief">本期暂无足以改变判断的新证据。'+(items.length?'以下事项仍在跟踪。':'')+'</p>':''}
 ${items.map(entry).join('')}
 <div class="briefBottom">${w?`<a href="${perm(w.t)}"><span>${days(w.published)<7?'本周研究':'往期研究'}</span>${esc(w.t.title)} →</a>`:''}<a href="#research">全部研究 →</a></div>
 </section>`
}
function latestShortcut(b){
 const e=recent(b.id)[0],prod=isProductBrand(b);
 return `<section class="fastInfo">${e?`<button class="lastChange" data-act="event" data-v="${esc(e.id)}"><span>最近动态 · ${esc(e.date)}</span><strong>${esc(e.title)} →</strong></button>`:`<span>${E.some(q=>q.impactIds?.includes(b.id))?'暂无品牌单独动态':'本版暂未收录相关动态'}</span>`}
 ${prod?`<div><a href="#brand/${esc(b.id)}/market/中国">中国市场 →</a></div>`:''}</section>`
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
 if(slug.split('?')[0]==='cases')return caseShelf();
 if(slug==='case')return casePage(lensByKey(location.hash.split('/')[2]));
 if(slug){
  const t=list.find(x=>encodeURIComponent(x.key)===slug),sw=weeks.find(q=>q.key===t?.key);
  if(!t)return '<p class="section">本版未收录这条研究。<a href="#research">查看全部研究 →</a></p>';
  if(Object.hasOwn(L.researchReads,t.key)&&L.researchReads[t.key]!==t.checked){L.researchReads[t.key]=t.checked;persist()}
  return `<article class="deepRead"><div class="deepBar"><a href="#research">← 全部研究</a><div class="od-share">${researchButton(t)}${btn('复制链接','copyNote',t.key,'text')}</div></div>
  <div class="byline">${esc(researchTopic(t))}　·　<span class="trustLevel">可信度${trust(t)}</span></div>
  <h1>${esc(t.title)}</h1><p class="research-period"><span>证据期　${esc(t.period||t.basis)}</span><span>最近核查　${esc(t.checked)}</span></p>
  ${sw?weeklyFigure(sw):''}${noteDetail(t)}${researchCases(t)}</article>`
 }
 const articles=list.filter(t=>t.change!=='推翻').sort((a,b)=>b.checked.localeCompare(a.checked));
 const highlights=(D.reading?.highlights||[]).map(key=>articles.find(t=>t.key===key)).filter(t=>t&&t.key!==w?.key);
 const groups=researchTopics.map(topic=>{
  const entries=articles.filter(t=>researchTopic(t)===topic);
  return entries.length?`<details class="research-topic"><summary><strong>${esc(topic)}</strong><small>${entries.length} 篇</small></summary>
   <div>${entries.map(researchLink).join('')}</div></details>`:'';
 }).join('');
 return `<div class="researchShelf">
 ${w?`<a class="weekly" href="${perm(w.t)}"><div class="byline">每周一题　·　${esc(w.t.period||w.t.basis)}</div><h1>${esc(w.t.title)}</h1><p>${esc(w.t.why||w.t.reason)}</p><b>查看证据与图表　→</b></a>`:''}
 ${highlights.length?`<section class="readGroup research-highlights"><h2>近期专题</h2>${highlights.map(researchLink).join('')}</section>`:''}
 <section class="research-catalog" aria-label="研究目录"><h2>按议题查研究</h2><div class="readColumns">${groups}</div></section>
 ${workbench()}
 ${magazineEnabled()?' <p class="research-backup"><a href="'+magazineURL({mode:'studies'})+'">《GO OUT》历史选品案例 →</a></p>':''}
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
