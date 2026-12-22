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
