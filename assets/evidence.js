'use strict';
// Scope is explicit. The annual chart reads only verified series from D.fin.
let evidenceCache;
function evidenceFor(id){
 if(!evidenceCache){
  const pub=D.evidence||{}, local=LIB?.evidence||{}, ann=local.annotations||{};
  evidenceCache=new Map(B.map(b=>[b.id,{facts:[],mentions:[],issues:[],routes:[]}]));
  const push=(ids,k,row)=>ids.forEach(i=>evidenceCache.get(i)?.[k].push(row));
  for(const k of ['facts','issues','routes'])for(const x of [...(pub[k]||[]),...(local[k]||[])])push(x.ids,k,x);
  for(const e of E){
   if(e.kind!=='财务'&&!ann[e.id])continue;
   for(const i of new Set([...e.ids,...(e.related||[])])){
    const target=evidenceCache.get(i);
    if(!target || target.facts.some(f=>e.links.some(s=>s.split('#')[0]===f.url.split('#')[0])))continue;
    target.mentions.push({e,meta:ann[e.id],related:!e.ids.includes(i)});
   }
  }
 }
 return evidenceCache.get(id)||{facts:[],mentions:[],issues:[],routes:[]};
}
function financeCount(id){const z=evidenceFor(id);return z.facts.length+z.mentions.length}
function financeLabel(b){
 let n=financeCount(b.id);
 const a=[b.finance.length?b.finance.length+' 份相关报表':'',n?n+' 条补充资料':''].filter(Boolean);
 return btn('财务　'+(a.join(' · ')||'查来源'),'detail','finance','text')
}

function financeFactNote(f){
 const split=f.note.indexOf('按欧洲央行 ');
 if(split<0||!D.financeFx)return `<p>${esc(f.note)}</p>`;
 return `<p>${esc(f.note.slice(0,split).trim())}</p><details class="factFx"><summary>核对人民币汇率</summary><p>${esc(f.note.slice(split))} ${ext(D.financeFx.source,'欧洲央行原始报价')}</p></details>`
}
function evidenceRows(b){
 const z=evidenceFor(b.id),present=z.facts.length+z.mentions.length;
 const issues=z.issues.map(issue=>`<div class="whyDiff"><h3>${esc(issue.title)}</h3><p>${esc(issue.note)}</p><div class="row wrap">${issue.items.map(i=>i.url?ext(i.url,i.label):btn(esc(i.label),'page',i.doc+','+i.p,'text')).join('')}</div></div>`).join('');
 const fact=f=>`<article class="fstory">
 <div><div class="ftype ${/估计|预测/.test(f.kind)?'tentative':''}">${esc(f.kind)}</div>
 <div class="fwhen">${esc(f.period)}</div><div class="fsmall">${esc(f.scope)} · ${esc(f.entity)}</div></div>
 <div><strong>${esc(f.metric)}　${esc(f.value)}</strong>${financeFactNote(f)}
 <div class="row wrap">${ext(f.url,f.source)}<small>${f.date?'发布 '+esc(f.date):'未标发布日期'}　核对 ${esc(f.checked)}</small></div></div></article>`;
 const mention=({e,meta:m,related})=>{
  const host=e.links[0]?new URL(e.links[0]).hostname.replace(/^www\./,''):'';
  const lead=m?esc(m.metric)+(m.value?'　'+esc(m.value):''):esc(excerpt(e)[0]);
  return `<article class="fstory"><div><div class="ftype">${related?'关联主体 · ':''}${esc(e.refs?.length?'简报线索':e.by)}</div>
  <div class="fwhen">${esc(m?.period||e.region||'')}</div><div class="fsmall">${esc(m?.entity||e.ids.map(brand).join(' / '))}</div></div>
  <div><strong>${lead}</strong><p>${esc(m?.note||excerpt(e)[1])}</p>
  <div class="row wrap">${host?ext(e.links[0],host):''}${btn('详情与出处','event',e.id,'text')}<small>${dateHint(e)} ${esc(e.date)}</small></div></div></article>`
 }
 let list=z.facts.map(fact).concat(z.mentions.map(mention));
 const rows=list.slice(0,4).join('')+(list.length>4?'<details><summary>其余 '+(list.length-4)+' 条资料</summary>'+list.slice(4).join('')+'</details>':'');
 let routes=z.routes.map(r=>`<div class="froute"><b>${esc(r.name)} · ${esc(r.channel)}</b><p>${esc(r.scope)}</p><div class="row wrap">${r.links.map(([l,u])=>ext(u,l)).join('')}</div></div>`).join('');
 if(!present&&!routes&&!issues)return '';
 return `<section class="evidences">${issues}
 ${present?'<h2>财务与经营补充资料 <small>'+present+' 条</small></h2><p class="fsmall">季度与年度分开看。集团和分部不能相加。</p>'+rows:''}
 ${routes?'<details '+(!present&&!b.finance.length?'open':'')+'><summary>可查的报表与来源</summary>'+routes+'</details>':''}</section>`
}
function eventBreakdown(events){
 let kinds=new Map();
 for(const e of events)kinds.set(e.kind,(kinds.get(e.kind)||0)+1);
 return events.length?'<div class="eventmix">当前结果　'+[...kinds].sort((a,b)=>b[1]-a[1]).map(([k,n])=>esc(k)+' '+n).join('　')+'</div>':''
}
function brandSale(id){
 return id&&evidenceFor(id).facts.find(x=>x.scope==='单品牌'&&x.metric==='销售额'&&x.kind==='官方披露')
}
function hitReports(b){
 const k=flt.fin;
 if(!k)return '';
 if(k==='brand'&&brandSale(b.id))return brandSale(b.id).period+' · '+brandSale(b.id).value;
 if(k==='clues')return '财务与经营补充资料 '+financeCount(b.id)+' 条';
 return subjectIDs(b).filter(i=>predicate(k,{finance:[i]})).map(i=>{
  const z=F[i],value=['up','down'].includes(k)?'收入同比 '+pct(yoy(z,4)):['profit','loss','turn'].includes(k)?'净利润 '+money(z.net[4]):'收入 '+money(z.rev[4]);
  return z.label+'（'+z.scope+'） · '+fiscalStamp(z,4)+' · '+value
 }).join(' / ')
}


// One reviewed argument, with independent views for industry, entity and event.
function researchStamp(t){
 const x=[...(t.prior||[]),t].reverse().find(v=>!v.internal&&v.change!=='复核不变')||t;
 const update=(D.tracks||[]).find(v=>v.key===t.key)?.milestones.filter(r=>r.result).map(m=>m.id+'@'+m.checked).join(',');
 return (x.reviewedAt||x.checked)+(update?'|'+update:'')
}
function readerNotes(){return (D.research?.items||[]).filter(t=>t.state==='定稿')}
function noteCheckDate(t){const c=opChecks(t);if(c.length)return c.map(v=>v.checked).sort()[0];return t.key==='jp-outerwear-prices'&&D.outerwear?D.outerwear.checked:(D.tracks||[]).find(x=>x.key===t.key)?.checked||t.checked}
function noteStatus(t){
 if(t.change==='推翻')return '已撤回';
 if(opChecks(t).some(x=>x.blocked||x.due<=date))return '待复核';
 const track=D.tracks?.find(x=>x.key===t.key);
 if(track&&(track.blocked||track.due<=date||track.milestones.some(m=>!m.result&&m.due<=date)))return '待复核';
 if(t.pending?.length||days(noteCheckDate(t))>30)return '待复核';
 return '';
}
function proofList(t){
 return '<ol>'+t.proof.map(bit=>{
  const v=D.research.sources[bit.ref];
  return `<li>${proofMoney(bit.text)}<div>${ext(v.url,v.by)} <time>${esc(v.date.length===4?v.date+' 年 · 日期未详':v.date)}</time></div><small>${esc(v.locator)}</small></li>`
 }).join('')+'</ol>'
}
function noteDetail(t){
 const issuers=all(t.proof.map(p=>D.research.sources[p.ref].issuer));
 const seriesLink=t.series?.length?industryUrl({topic:D.industry.find(s=>t.series.includes(s.series))?.topic}):'';
 return `<div class="argument">
 ${t.pending?.length?'<div class="pending">'+esc(t.pending.join(' · '))+'，先参考上次判断。</div>':''}
 ${t.delta?'<p><b>'+(t.prior?.at(-1)?.internal?'发布前复核　':'这次改了什么　')+'</b>'+esc(t.delta)+'</p>':''}
 ${t.why?'<p class="whyNote">'+esc(t.why)+'</p>':''}<h4>依据</h4>${proofList(t)}
 <h4>可信程度 · ${esc(({A:'高',B:'中',C:'待验证'})[t.level])}</h4>
 <p>${esc(t.reason)}</p><small>资料来自${esc(issuers.join('、'))}。同一机构的多篇材料合计一个来源。</small>
 <h4>还不能说明什么</h4><p>${esc(t.limit)}</p>
 <h4>下一步看什么</h4><p>${esc(t.revisit)}</p>
 <div class="argRefs">${cur!=='research'?`<a class="soft" href="${perm(t)}">查看完整研究 →</a>`:''}${t.ids.filter(i=>cur!=='brand'||loc!==i).map(i=>linkB(i,'soft')).join('')}
 ${seriesLink&&cur!=='industry'?'<a class="soft" href="'+esc(seriesLink)+'">查看行业数据 →</a>':''}</div>
 <div class="od-next">${lensItems().filter(x=>x.research.includes(t.key)).map(x=>`<div><a class="text" href="${caseHref(x)}">${esc(x.due?checkpointText(x):'看验证办法')} →</a>${followLens(x)}</div>`).join('')}</div>
 ${t.prior?.length?'<details class="oldIdea"><summary>历次判断 · '+t.prior.length+'</summary>'+[...t.prior].reverse().map(q=>'<h4>'+esc((q.internal?'发布前初读 · ':'')+(q.reviewedAt||q.checked).replace('T',' ')+'　'+q.title)+'</h4><p>'+esc(q.why||q.reason)+'</p>'+(q.delta?'<p>'+esc(q.delta)+'</p>':'')+proofList(q)+'<p>改判条件　'+esc(q.revisit)+'</p>').join('')+'</details>':''}
 <details class="rankRule"><summary>怎样评可信程度</summary><p>高，原文直接支持、能复算，或经独立来源交叉验证。中，证据支持方向，样本、市场或时段有限。待验证，证据间接或存在冲突。转载同一消息只算一个来源。等级只适用于本条判断。</p></details>
 <small>${esc(t.author)} · ${esc(t.checked)}${t.state==='试读'?' · 试读稿，未经人工审定':''}</small>
 </div>`
}
function ideaCard(t,brief=''){
 const status=noteStatus(t);
 const line=brief||t.title;
 return `<details class="idea ${brief?'impact':''}" data-idea="${esc(t.key)}">
 <summary><span class="ideaTitle">${brief?'<em>AI 解读</em>':''}${esc(line)}</span>
 <span class="ideaFoot"><b>可信度${trust(t)} · ${brief?'':esc(t.source)+' ' }${t.origins===1?'单源':t.origins+' 源'}</b>
 ${brief?'':'<span>'+esc(t.basis)+'</span>'}<time>${esc(t.checked.slice(0,4)===date.slice(0,4)?t.checked.slice(5):t.checked)}</time><i>依据 ${t.proof.length} 条</i></span></summary>
 ${brief?'<div class="impactFull">'+esc(t.title)+'</div>':''}${noteDetail(t)}</details>`
}
function eventReading(id,inPanel=false){
 const t=readerNotes().find(r=>r.impact[id]);
 if(!t||noteStatus(t)==='已撤回'||(cur==='brand'&&detail==='overview'&&t.scope==='主体'&&t.ids.includes(loc)&&!inPanel))return '';
 return ideaCard(t,t.impact[id])
}
function noteList(rows,head){
 return rows.length?'<section class="researchDesk"><div class="noteHead"><strong>'+esc(head)+'</strong><small>'+(rows[0].state==='试读'?'AI 试读 · ':'')+esc(rows[0].tag)+'</small></div>'+rows.map(t=>ideaCard(t)).join('')+'</section>':''
}
function researchProfile(id){
 const own=readerNotes().filter(t=>t.scope==='主体'&&t.ids.includes(id));
 const related=readerNotes().filter(t=>t.scope==='跨品牌'&&t.ids.includes(id));
 return noteList(own,'当前判断')+(related.length?'<details class="otherNotes"><summary>跨品牌对照 · '+related.length+'</summary>'+related.map(t=>ideaCard(t)).join('')+'</details>':'')
}
function researchSeries(d,list){
 if(list.length<2||sectorFilters.year)return '';
 return noteList(readerNotes().filter(x=>x.scope==='行业'&&x.series[0]===d.series),'研究判断')
}
