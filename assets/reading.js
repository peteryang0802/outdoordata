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

