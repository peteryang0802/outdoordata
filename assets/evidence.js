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
function evidenceRows(b){
 const z=evidenceFor(b.id),present=z.facts.length+z.mentions.length;
 const issues=z.issues.map(issue=>`<div class="whyDiff"><h3>${esc(issue.title)}</h3><p>${esc(issue.note)}</p><div class="row wrap">${issue.items.map(i=>i.url?ext(i.url,i.label):btn(esc(i.label),'page',i.doc+','+i.p,'text')).join('')}</div></div>`).join('');
 const fact=f=>`<article class="fstory">
 <div><div class="ftype ${/估计|预测/.test(f.kind)?'tentative':''}">${esc(f.kind)}</div>
 <div class="fwhen">${esc(f.period)}</div><div class="fsmall">${esc(f.scope)} · ${esc(f.entity)}</div></div>
 <div><strong>${esc(f.metric)}　${esc(f.value)}</strong><p>${esc(f.note)}</p>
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
 ${present?'<h2>财务与经营补充资料 <small>'+present+' 条</small></h2><p class="fsmall">按原文保留币种、期间与主体。公告、访谈和报道单独列示，均不计入年度对比。</p>'+rows:''}
 ${routes?'<details '+(!present&&!b.finance.length?'open':'')+'><summary>可查的报表与来源</summary>'+routes+'</details>':''}</section>`
}
function eventBreakdown(events){
 let kinds=new Map();
 for(const e of events)kinds.set(e.kind,(kinds.get(e.kind)||0)+1);
 return events.length?'<div class="eventmix">当前结果　'+[...kinds].sort((a,b)=>b[1]-a[1]).map(([k,n])=>esc(k)+' '+n).join('　')+'</div>':''
}
function hitReports(b){
 const k=flt.fin;
 if(!k)return '';
 if(k==='clues')return '财务与经营补充资料 '+financeCount(b.id)+' 条';
 return subjectIDs(b).filter(i=>predicate(k,{finance:[i]})).map(i=>{
  const z=F[i],value=['up','down'].includes(k)?'收入同比 '+pct(yoy(z,4)):['profit','loss','turn'].includes(k)?'净利润 '+money(z.net[4]):'收入 '+money(z.rev[4]);
  return z.label+'（'+z.scope+'） · '+fiscalStamp(z,4)+' · '+value
 }).join(' / ')
}

